const encoder = new TextEncoder();
export const hex = (buffer: ArrayBuffer) =>
  [...new Uint8Array(buffer)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
export const sha = async (message: string, algorithm = "SHA-256") =>
  hex(await crypto.subtle.digest(algorithm, encoder.encode(message)));
export async function hmac(key: string, message: string) {
  const imported = await crypto.subtle.importKey(
    "raw",
    encoder.encode(key),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"],
  );
  return hex(
    await crypto.subtle.sign("HMAC", imported, encoder.encode(message)),
  );
}
export function randomToken() {
  return [...crypto.getRandomValues(new Uint8Array(32))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
