import sharp from "sharp";
import {signedRequest} from "./cos";
import {now, type Env, type Upload} from "./types";

sharp.cache(false);
sharp.concurrency(1);

type Source = Pick<Upload, "id" | "tenant_id" | "object_key" | "mime" | "expected_size">;
const variants = [{suffix: ".preview.jpg", edge: 2560, quality: 88}, {suffix: ".thumb.jpg", edge: 600, quality: 82}];

async function exists(env: Env, key: string, id: string) {
  const head = await signedRequest(env, key, "HEAD");
  if (head.status === 404) return false;
  if (!head.ok || head.headers.get("x-cos-meta-preview-for") !== id ||
      head.headers.get("content-type") !== "image/jpeg" || !Number(head.headers.get("content-length")))
    throw new Error("INVALID_PREVIEW_" + head.status);
  return true;
}

// Read into one bounded buffer. Do not buffer a second copy of a 100 MiB object in the worker.
async function readSource(env: Env, source: Source) {
  const response = await signedRequest(env, source.object_key, "GET");
  if (!response.ok || !response.body || response.headers.get("x-cos-meta-upload-id") !== source.id ||
      Number(response.headers.get("content-length")) !== source.expected_size) {
    await response.body?.cancel();
    throw new Error("INVALID_PREVIEW_SOURCE_" + response.status);
  }
  const input = Buffer.allocUnsafe(source.expected_size);
  let offset = 0;
  for await (const chunk of response.body) {
    input.set(chunk, offset);
    offset += chunk.length;
  }
  if (offset !== input.length) throw new Error("INCOMPLETE_PREVIEW_SOURCE");
  return input;
}

export async function generatePreviews(env: Env, source: Source) {
  if (source.expected_size <= 32 * 1024 ** 2 || !source.mime.startsWith("image/")) return 0;
  const prefix = "yingji/published/" + source.tenant_id + "/" + source.id + ".";
  if (!source.object_key.startsWith(prefix) || !/^(jpg|png|webp)$/.test(source.object_key.slice(prefix.length))
      || source.expected_size > 100 * 1024 ** 2) throw new Error("INVALID_PREVIEW_KEY");
  let input: Buffer | undefined, created = 0;
  for (const {suffix, edge, quality} of variants) {
    const key = source.object_key + suffix;
    if (await exists(env, key, source.id)) continue;
    if (!input) {
      input = await readSource(env, source);
      const {format} = await sharp(input, {limitInputPixels: 120_000_000}).metadata();
      if ("image/" + format !== source.mime) throw new Error("INVALID_PREVIEW_FORMAT");
    }
    const image = sharp(input, {limitInputPixels: 120_000_000}).rotate()
      .resize(edge, edge, {fit: "inside", withoutEnlargement: true}).flatten({background: "white"});
    const jpeg = await image.jpeg({quality}).toBuffer();
    const result = await signedRequest(env, key, "PUT", {
      "content-type": "image/jpeg", "cache-control": "public,max-age=31536000,immutable",
      "x-cos-meta-preview-for": source.id, "x-cos-forbid-overwrite": "true",
    }, new Uint8Array(jpeg));
    if (!result.ok && result.status !== 409 && result.status !== 412)
      throw new Error("PREVIEW_WRITE_" + result.status);
    if (!await exists(env, key, source.id)) throw new Error("PREVIEW_NOT_FOUND");
    if (result.ok) created++;
    input = jpeg;
  }
  return created;
}

// Claim a single upload. A failed job or interrupted worker becomes retryable after 15 minutes.
export async function processNextImagePreview(env: Env) {
  const {results: [source]} = await env.DB.query<Source>(
    `UPDATE uploads SET preview_attempted_at=$1 WHERE id=(
       SELECT id FROM uploads WHERE status='complete' AND released_at IS NULL AND preview_ready_at IS NULL
         AND mime LIKE 'image/%' AND expected_size>33554432
         AND (preview_attempted_at IS NULL OR preview_attempted_at < $2)
       ORDER BY preview_attempted_at NULLS FIRST,created_at LIMIT 1 FOR UPDATE SKIP LOCKED
     ) RETURNING id,tenant_id,object_key,mime,expected_size`, [now(), now() - 900]);
  if (!source) return false;
  try {
    await generatePreviews(env, source);
    await env.DB.query("UPDATE uploads SET preview_ready_at=$1 WHERE id=$2 AND released_at IS NULL", [now(), source.id]);
  } finally {
    // A release may have raced the PUT, including a partially completed pair.
    await env.DB.query("UPDATE media_deletions SET generation=generation+1,deleted_at=NULL,queued_at=$1 WHERE upload_id=$2",
      [now(), source.id]);
  }
  return true;
}
