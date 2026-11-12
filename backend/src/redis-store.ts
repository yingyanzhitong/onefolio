import { createHash, randomUUID } from "node:crypto";
import { createClient, type RedisClientOptions } from "redis";
import type { Observation } from "./observation";

type Purpose =
  | "rate"
  | "access-code"
  | "desktop-login"
  | "feedback-upload"
  | "feedback-request"
  | "feedback-index"
  | "page";
export const stateKey = (
  purpose: Purpose,
  identity: string,
  namespace = "folio:v1",
) =>
  `${namespace}:${purpose}:${createHash("sha256").update(identity).digest("hex")}`;

const rateScript = `
local result = {}
for i,key in ipairs(KEYS) do
  local count = redis.call('INCR',key)
  if count == 1 then redis.call('EXPIRE',key,ARGV[1]) end
  result[i] = count
end
return result`;
const compareScript = `
if redis.call('GET',KEYS[1]) ~= ARGV[1] then return 0 end
if tonumber(ARGV[3]) > 0 then
  redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3])
else
  redis.call('SET',KEYS[1],ARGV[2],'KEEPTTL')
end
return 1`;
const deleteScript = `
if redis.call('GET',KEYS[1]) ~= ARGV[1] then return 0 end
return redis.call('DEL',KEYS[1])`;

export class RedisStore {
  private readonly client;
  constructor(
    options: RedisClientOptions,
    private readonly role: "state" | "cache",
    private readonly observation?: Observation,
    readonly namespace = "folio:v1",
  ) {
    if (!/^[a-zA-Z0-9:_-]{1,100}$/.test(namespace))
      throw new Error("REDIS_NAMESPACE_INVALID");
    this.client = createClient({
      socket: {
        connectTimeout: 2000,
        reconnectStrategy: (retries) => Math.min(100 * (retries + 1), 2000),
      },
      commandsQueueMaxLength: 128,
      disableOfflineQueue: true,
      ...options,
    });
    this.client.on("error", (error) =>
      this.observation?.emit(
        role === "state" ? "error" : "warn",
        "redis.connection.failed",
        { role, err: error },
      ),
    );
  }
  async connect() {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        this.client.connect(),
        new Promise((_, reject) => {
          timer = setTimeout(
            () => reject(new Error("REDIS_CONNECT_TIMEOUT")),
            3000,
          );
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }
  private commands() {
    return this.client.withCommandOptions({ timeout: 2500 });
  }
  private requireState() {
    if (this.role !== "state") throw new Error("REDIS_STATE_REQUIRED");
  }

  async get<T>(purpose: Purpose, identity: string): Promise<T | null> {
    try {
      const value = await this.commands().get(
        stateKey(purpose, identity, this.namespace),
      );
      return value === null ? null : (JSON.parse(value) as T);
    } catch (error) {
      if (this.role === "state") throw error;
      this.observation?.emit("warn", "redis.cache.missed", {
        reason: "unavailable",
      });
      return null;
    }
  }

  async put(
    purpose: Purpose,
    identity: string,
    value: unknown,
    ttlSeconds: number,
  ) {
    if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0)
      throw new Error("REDIS_TTL_REQUIRED");
    try {
      await this.commands().set(
        stateKey(purpose, identity, this.namespace),
        JSON.stringify(value),
        { EX: ttlSeconds },
      );
    } catch (error) {
      if (this.role === "state") throw error;
    }
  }

  async putIfAbsent(
    purpose: Purpose,
    identity: string,
    value: unknown,
    ttlSeconds: number,
  ) {
    this.requireState();
    if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0)
      throw new Error("REDIS_TTL_REQUIRED");
    return (
      (await this.commands().set(
        stateKey(purpose, identity, this.namespace),
        JSON.stringify(value),
        { EX: ttlSeconds, NX: true },
      )) === "OK"
    );
  }

  async consume<T>(purpose: Purpose, identity: string): Promise<T | null> {
    this.requireState();
    const value = await this.commands().getDel(
      stateKey(purpose, identity, this.namespace),
    );
    return value === null ? null : (JSON.parse(value) as T);
  }

  async compareAndSet(
    purpose: Purpose,
    identity: string,
    expected: unknown,
    next: unknown,
    ttlSeconds = 0,
  ) {
    this.requireState();
    if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds < 0)
      throw new Error("REDIS_TTL_INVALID");
    return (
      (await this.commands().eval(compareScript, {
        keys: [stateKey(purpose, identity, this.namespace)],
        arguments: [
          JSON.stringify(expected),
          JSON.stringify(next),
          String(ttlSeconds),
        ],
      })) === 1
    );
  }

  async compareAndDelete(
    purpose: Purpose,
    identity: string,
    expected: unknown,
  ) {
    this.requireState();
    return (
      (await this.commands().eval(deleteScript, {
        keys: [stateKey(purpose, identity, this.namespace)],
        arguments: [JSON.stringify(expected)],
      })) === 1
    );
  }

  async rateLimit(
    identities: string[],
    windowSeconds: number,
  ): Promise<number[]> {
    this.requireState();
    if (
      !Number.isSafeInteger(windowSeconds) ||
      windowSeconds <= 0 ||
      !identities.length
    )
      throw new Error("REDIS_RATE_WINDOW_REQUIRED");
    return (await this.commands().eval(rateScript, {
      keys: identities.map((id) => stateKey("rate", id, this.namespace)),
      arguments: [String(windowSeconds)],
    })) as number[];
  }

  async slidingLimit(
    identity: string,
    windowSeconds: number,
    limit: number,
    stamp = Date.now(),
  ) {
    this.requireState();
    if (
      !Number.isSafeInteger(windowSeconds) ||
      windowSeconds <= 0 ||
      !Number.isSafeInteger(limit) ||
      limit <= 0
    )
      throw new Error("REDIS_RATE_WINDOW_REQUIRED");
    return (
      (await this.commands().eval(
        `
      redis.call('ZREMRANGEBYSCORE',KEYS[1],'-inf',ARGV[1]-ARGV[2])
      if redis.call('ZCARD',KEYS[1]) >= tonumber(ARGV[3]) then return 0 end
      redis.call('ZADD',KEYS[1],ARGV[1],ARGV[4])
      redis.call('PEXPIRE',KEYS[1],ARGV[2])
      return 1`,
        {
          keys: [stateKey("rate", identity, this.namespace)],
          arguments: [
            String(stamp),
            String(windowSeconds * 1000),
            String(limit),
            randomUUID(),
          ],
        },
      )) === 1
    );
  }

  async health() {
    const [pong, memory] = await Promise.all([
      this.commands().ping(),
      this.commands().info("memory"),
    ]);
    const values = Object.fromEntries(
      memory
        .split("\r\n")
        .filter((line) => line.includes(":"))
        .map((line) => line.split(":")),
    );
    return {
      ok: pong === "PONG",
      role: this.role,
      usedBytes: Number(values.used_memory),
      maxBytes: Number(values.maxmemory),
      policy: values.maxmemory_policy,
    };
  }

  async close() {
    if (this.client.isOpen) this.client.destroy();
  }
}
