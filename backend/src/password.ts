import {scryptSync, timingSafeEqual} from "node:crypto";
import {Buffer} from "node:buffer";

const parameters = {N: 32768, r: 8, p: 3, maxmem: 64 * 1024 ** 2};
const prefix = "scrypt$32768$8$3";
const dummy = `${prefix}$${"0".repeat(32)}$${"0".repeat(128)}`;
export function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const derived = scryptSync(password, salt, 64, parameters);
  return `${prefix}$${Buffer.from(salt).toString("hex")}$${derived.toString("hex")}`;
}
export function verifyPassword(password: string, encoded: string) {
  const valid = /^scrypt\$32768\$8\$3\$[a-f0-9]{32}\$[a-f0-9]{128}$/.test(encoded);
  const parts = (valid ? encoded : dummy).split("$");
  const derived = scryptSync(password, Buffer.from(parts[4], "hex"), 64, parameters);
  const matches = timingSafeEqual(derived, Buffer.from(parts[5], "hex"));
  return valid && matches;
}
