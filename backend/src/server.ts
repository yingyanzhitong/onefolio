import Fastify, {LogController, type FastifyRequest} from "fastify";
import {setDefaultAutoSelectFamilyAttemptTimeout} from "node:net";
import {randomBytes} from "node:crypto";
import {pathToFileURL} from "node:url";
import type {DestinationStream} from "pino";
import app, {cleanup} from "./index";
import {cleanupFeedbackImages, nextFeedbackCleanupAt} from "./feedback-images";
import {HttpDatabase} from "./d1-http";
import {signMediaResponse} from "./node-media";
import {createLogger} from "./logger";
import {routeName, type Observation} from "./observation";
import type {Env} from "./types";

// 跨境D1网关连接常超过Node默认250ms的单地址尝试时间；保留总体15秒超时且不重放写入。
setDefaultAutoSelectFamilyAttemptTimeout(2000);

export function createApiServer(env: Env, options: {instanceId: string; cdnConfigured: boolean; trustProxy?: boolean; secrets?: string[]; logDestination?: DestinationStream}) {
  const version = env.API_VERSION || "0.4.8";
  const logger = createLogger({instanceId: options.instanceId, version,
    secrets: [...(options.secrets || []), env.COS_SECRET_ID || "", env.COS_SECRET_KEY || "", env.WECHAT_APP_SECRET || ""], destination: options.logDestination});
  const contexts = new WeakMap<FastifyRequest, Observation>();
  const server = Fastify({
    loggerInstance: logger, logController: new LogController({disableRequestLogging: true, requestIdLogLabel: "requestId"}),
    requestIdHeader: false, bodyLimit: 262144,
    requestTimeout: 30000, connectionTimeout: 10000, keepAliveTimeout: 5000,
    genReqId: request => {
      const incoming = request.headers["x-request-id"];
      return options.trustProxy && typeof incoming === "string" && /^[a-f0-9]{32}$/.test(incoming) ? incoming : randomBytes(16).toString("hex");
    },
  });
  server.removeAllContentTypeParsers();
  server.addContentTypeParser("*", {parseAs: "buffer"}, (_request, body, done) => done(null, body));
  server.addHook("onRequest", async (request, reply) => {
    const context: Observation = {
      requestId: request.id, instanceId: options.instanceId, version,
      emit: (level, event, fields = {}) => request.log[level]({...fields, event,
        ...(context.uploadId ? {uploadId: context.uploadId} : {})}),
    };
    contexts.set(request, context);
    reply.header("x-request-id", request.id).header("x-onefolio-instance", options.instanceId).header("x-onefolio-version", version);
  });
  server.addHook("onResponse", async (request, reply) => {
    if (request.url.split("?")[0] === "/live" && reply.statusCode < 400) return;
    contexts.get(request)!.emit(reply.statusCode >= 500 ? "error" : reply.statusCode >= 400 ? "warn" : "info", "http.request.completed", {
      method: request.method, route: routeName(request.url), statusCode: reply.statusCode, durationMs: Math.round(reply.elapsedTime),
    });
  });
  server.setErrorHandler((error, request, reply) => {
    const failure = error as Error & {statusCode?: number; code?: string};
    const status = failure.statusCode && failure.statusCode >= 400 && failure.statusCode < 500 ? failure.statusCode : 500;
    contexts.get(request)?.emit(status >= 500 ? "error" : "warn", "http.request.failed", {errorCode: failure.code || "INTERNAL_ERROR", err: failure});
    reply.code(status).header("cache-control", "no-store").send({error: {code: status === 413 ? "BODY_TOO_LARGE" : status >= 500 ? "INTERNAL_ERROR" : "INVALID_REQUEST",
      message: status === 413 ? "请求内容过大" : status >= 500 ? "服务暂时不可用，请稍后重试" : "请求格式不正确"}, requestId: request.id});
  });
  server.get("/live", async () => ({ok: true, instanceId: options.instanceId, version, framework: "fastify"}));
  server.all("/*", async (request, reply) => {
    const observation = contexts.get(request)!;
    const requestEnv = {...env, OBS: observation, DB: env.DB.withObservation?.(observation) || env.DB};
    const headers = new Headers();
    for (const name of ["authorization", "content-type", "accept", "user-agent", "origin", "access-control-request-method", "access-control-request-headers"])
      if (typeof request.headers[name] === "string") headers.set(name, request.headers[name]);
    const realIp = options.trustProxy && typeof request.headers["x-real-ip"] === "string" ? request.headers["x-real-ip"] : request.ip;
    headers.set("cf-connecting-ip", realIp);
    const response = await app.fetch(new Request(new URL(request.url, "https://api.one-folio.cloud"), {
      method: request.method, headers, ...(!["GET", "HEAD"].includes(request.method) ? {body: request.body as Buffer || Buffer.alloc(0)} : {}),
    }), requestEnv);
    if (response.body === null) return reply.code(response.status).headers(Object.fromEntries(response.headers)).send();
    let data = await response.json();
    if (request.url.split("?")[0] === "/health" && response.ok) {
      const health = data as {media: Record<string, unknown>};
      Object.assign(health, {runtime: "node", framework: "fastify", logger: "pino", instanceId: options.instanceId, database: "cloudflare-d1",
        media: {...health.media, delivery: options.cdnConfigured ? "tencent-cdn" : "cos-signed"}});
    }
    data = await signMediaResponse(data, request.url, headers.get("authorization") || "", requestEnv, options.cdnConfigured);
    if (data && typeof data === "object" && "error" in data) data = {...data, requestId: request.id};
    reply.code(response.status).headers(Object.fromEntries(response.headers)).send(data);
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const required = (name: string) => {const value=process.env[name]; if (!value) throw new Error(`${name}_REQUIRED`); return value;};
  const cdn=process.env.CDN_BASE_URL || "", gatewayToken=required("D1_GATEWAY_TOKEN");
  const env: Env = {
    DB: new HttpDatabase(required("D1_GATEWAY_URL"), gatewayToken), APP_ENV: process.env.APP_ENV || "production", API_VERSION: process.env.API_VERSION || "0.4.8",
    DESKTOP_ORIGINS: process.env.DESKTOP_ORIGINS,
    DEFAULT_HOME_ID: process.env.DEFAULT_HOME_ID || "demo", COS_BUCKET: required("COS_BUCKET"), COS_REGION: required("COS_REGION"),
    COS_SECRET_ID: process.env.COS_SECRET_ID, COS_SECRET_KEY: process.env.COS_SECRET_KEY,
    CDN_BASE_URL: cdn || `https://${process.env.COS_BUCKET}.cos.${process.env.COS_REGION}.myqcloud.com`,
    WECHAT_APP_ID: process.env.WECHAT_APP_ID, WECHAT_APP_SECRET: process.env.WECHAT_APP_SECRET,
    WECHAT_CODE_ENV: process.env.WECHAT_CODE_ENV as Env["WECHAT_CODE_ENV"],
    MEDIA_RELEASE_TENANTS: process.env.MEDIA_RELEASE_TENANTS,
  };
  const instanceId=process.env.INSTANCE_ID || "api", server=createApiServer(env, {instanceId, cdnConfigured: !!cdn, trustProxy: process.env.TRUST_PROXY === "1", secrets: [gatewayToken]});
  let feedbackCleanupTimer: ReturnType<typeof setTimeout> | undefined;
  const scheduleFeedbackCleanup = () => {
    const nextRunAt = nextFeedbackCleanupAt(Date.now() / 1000);
    feedbackCleanupTimer = setTimeout(async () => {
      const requestId = randomBytes(16).toString("hex");
      const observation: Observation = {requestId, instanceId, version: env.API_VERSION!,
        emit: (level, event, fields = {}) => server.log[level]({...fields, event, requestId})};
      try {await cleanupFeedbackImages({...env, OBS: observation, DB: env.DB.withObservation?.(observation) || env.DB});}
      catch (err) {observation.emit("error", "feedback.cleanup.failed", {err});}
      finally {scheduleFeedbackCleanup();}
    }, Math.max(1, nextRunAt * 1000 - Date.now()));
    feedbackCleanupTimer.unref();
    server.log.info({event: "feedback.cleanup.scheduled", nextRunAt: new Date(nextRunAt * 1000).toISOString()});
  };
  if (process.env.RUN_CLEANUP === "1") scheduleFeedbackCleanup();
  let cleaning=false;
  if (process.env.RUN_CLEANUP === "1") setInterval(async () => {
    if (cleaning) return; cleaning=true;
    const requestId=randomBytes(16).toString("hex");
    const observation: Observation={requestId, instanceId, version: env.API_VERSION!, emit:(level,event,fields={})=>server.log[level]({...fields,event,requestId})};
    try {await cleanup({...env,OBS:observation,DB:env.DB.withObservation?.(observation)||env.DB});}
    catch (err) {observation.emit("error", "cleanup.failed", {err});}
    finally {cleaning=false;}
  }, 15*60*1000).unref();
  await server.listen({port: Number(process.env.PORT || 3000), host: "0.0.0.0"});
  server.log.info({event: "service.started"});
  for (const signal of ["SIGTERM", "SIGINT"]) process.once(signal, () => {
    clearTimeout(feedbackCleanupTimer);
    const timeout=setTimeout(()=>process.exit(1),20000);timeout.unref();
    server.close().then(()=>process.exit(0)).catch(err=>{server.log.error({event:"shutdown.failed",err});process.exit(1);});
  });
}
