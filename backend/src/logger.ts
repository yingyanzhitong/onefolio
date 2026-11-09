import pino, {type DestinationStream} from "pino";
import {APP_NAME_EN} from "../../src/config/brand";
import {safeError, safeLog, routeName} from "./observation";

export function createLogger(options: {instanceId: string; version: string; secrets?: string[]; destination?: DestinationStream}) {
  const secrets = options.secrets || [];
  return pino({
    level: process.env.LOG_LEVEL || "info",
    base: {service: `${APP_NAME_EN}-api`, instanceId: options.instanceId, version: options.version},
    timestamp: pino.stdTimeFunctions.isoTime,
    formatters: {level: (label, level) => ({level, levelName: label})},
    hooks: {streamWrite: line => JSON.stringify(safeLog(JSON.parse(line), secrets)) + "\n"},
    serializers: {
      err: error => safeError(error, secrets),
      req: request => ({method: request.method, route: routeName(request.url || "/")}),
      res: response => ({statusCode: response.statusCode}),
    },
    redact: {paths: ["req.headers.authorization", "req.headers.cookie", "password", "token", "headers.authorization", "body.password", "body.code"], censor: "[REDACTED]"},
  }, options.destination);
}
