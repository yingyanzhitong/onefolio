import Fastify, {LogController, type FastifyRequest, type FastifyReply} from "fastify";
import {SELECTION_SUBMIT_BODY_LIMIT, SELECTION_DRAFT_BODY_LIMIT} from "./selection-limits";
import {randomBytes} from "node:crypto";
import {pathToFileURL} from "node:url";
import type {DestinationStream} from "pino";
import app from "./index";
import {createRuntime} from "./runtime";
import {signMediaResponse} from "./node-media";
import {createLogger} from "./logger";
import {routeName, type Observation} from "./observation";
import type {Env} from "./types";


export function createApiServer(env: Env, options: {instanceId: string; cdnConfigured: boolean; trustProxy?: boolean; secrets?: string[]; logDestination?: DestinationStream}) {
  const version = env.API_VERSION || "0.4.8";
  const logger = createLogger({instanceId: options.instanceId, version,
    secrets: [...(options.secrets || []), env.CDN_AUTH_KEY || "", env.CLOUD_SECRET_ID || "", env.CLOUD_SECRET_KEY || "", env.COS_SECRET_ID || "", env.COS_SECRET_KEY || "", env.WECHAT_APP_SECRET || "", env.WECHAT_VIRTUAL_APP_KEY || ""], destination: options.logDestination});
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
  const dispatch = async (request: FastifyRequest, reply: FastifyReply) => {
    const observation = contexts.get(request)!;
    const requestEnv = {...env, OBS: observation, DB: env.DB.withObservation?.(observation) || env.DB};
    const headers = new Headers();
    for (const name of ["authorization", "content-type", "accept", "user-agent", "origin", "access-control-request-method", "access-control-request-headers", "x-selection-access"])
      if (typeof request.headers[name] === "string") headers.set(name, request.headers[name]);
    const realIp = options.trustProxy && typeof request.headers["x-real-ip"] === "string" ? request.headers["x-real-ip"] : request.ip;
    headers.set("x-client-ip", realIp);
    const response = await app.fetch(new Request(new URL(request.url, "https://folio.one-folio.cloud"), {
      method: request.method, headers, ...(!["GET", "HEAD"].includes(request.method) ? {body: request.body as Buffer || Buffer.alloc(0)} : {}),
    }), requestEnv);
    if (response.body === null) return reply.code(response.status).headers(Object.fromEntries(response.headers)).send();
    let data = await response.json();
    if (request.url.split("?")[0] === "/health" && response.ok) {
      const health = data as {media: Record<string, unknown>};
      Object.assign(health, {runtime: "node", framework: "fastify", logger: "pino", instanceId: options.instanceId, database: "postgresql",
        media: {...health.media, delivery: options.cdnConfigured ? "tencent-cdn" : "cos-signed"}});
    }
    data = await signMediaResponse(data, request.url, headers.get("authorization") || "", requestEnv, options.cdnConfigured);
    // 默认水印在使用时签发；沿用应用的跨域与错误响应规则。
    if (request.url.split("?")[0].startsWith("/v1/public/system-assets/") && response.ok) {
      if (!options.cdnConfigured || !env.CDN_AUTH_KEY)
        return reply.code(503).headers(Object.fromEntries(response.headers))
          .send({error: {code: "MEDIA_NOT_CONFIGURED", message: "素材服务暂不可用"}});
      if (!request.headers.accept?.includes("application/json"))
        return reply.headers(Object.fromEntries(response.headers)).redirect((data as {image: string}).image);
    }
    if (data && typeof data === "object" && "error" in data) data = {...data, requestId: request.id};
    reply.code(response.status).headers(Object.fromEntries(response.headers)).send(data);
  };
  server.post("/v1/public/selections/:key/submit", {bodyLimit: SELECTION_SUBMIT_BODY_LIMIT}, dispatch);
  server.post("/v1/public/selections/:key/photos", {bodyLimit: SELECTION_DRAFT_BODY_LIMIT}, dispatch);
  server.all("/*", dispatch);
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const runtime=await createRuntime(),env=runtime.env;
  const instanceId=process.env.INSTANCE_ID || "api";
  const server=createApiServer(env,{instanceId,cdnConfigured:runtime.cdnConfigured,trustProxy:process.env.TRUST_PROXY === "1",secrets:runtime.secrets});
  server.addHook("onClose",runtime.close);
  await server.listen({port:Number(process.env.PORT || 3000),host:"0.0.0.0"});
  server.log.info({event:"service.started"});
  for(const signal of ["SIGTERM","SIGINT"]) process.once(signal,()=>{
    const timeout=setTimeout(()=>process.exit(1),20000);timeout.unref();
    server.close().then(()=>process.exit(0)).catch(err=>{server.log.error({event:"shutdown.failed",err});process.exit(1);});
  });
}
