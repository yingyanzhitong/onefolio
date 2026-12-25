// Keep authorization parameters byte-for-byte while composing COS/CI operations.
function imageParts(source: string) {
  const match = source.match(/^(https?:\/\/[^/?#]+)(\/[^?#]*)(\?[^#]*)?(#.*)?$/i);
  if (!match || !(/\.(?:cos\.[\w-]+\.myqcloud\.com|cos\.[\w-]+\.tencentcos\.cn)$/i.test(match[1]) ||
    /^https?:\/\/(?:image(?:qr)?\.toshow\.cc|media\.one-folio\.cloud)$/i.test(match[1]) ||
    match[2].startsWith("/yingji/published/"))) return null;
  // Older desktop callers appended a second '?' after a signed URL.
  const query = (match[3] || "").slice(1).replace(/\?(?=(?:imageView2|imageMogr2|watermark)(?:\/|%2f))/gi, "&");
  const parameters: string[] = [], operations: string[] = [];
  for (const part of query.split("&").filter(Boolean)) {
    if (/^(?:imageView2|imageMogr2|watermark)(?:\/|%2f)/i.test(part)) {
      const operation = part.replace(/%2f/gi, "/").replace(/%7c/gi, "|").replace(/=$/, "");
      operations.push(...operation.split("|"));
    }
    else parameters.push(part);
  }
  return {base: match[1] + match[2], fragment: match[4] || "", parameters, operations};
}

function composeImage(parts: NonNullable<ReturnType<typeof imageParts>>, operations: string[]) {
  // The CDN authenticates each object path separately. Select the matching signature
  // only when transforming a photo, preserving the original for fullscreen access.
  const small = operations[0]?.match(/^imageView2\/2\/w\/(\d+)(?:\/|$)/);
  const variant = small && Number(small[1]) <= 400 ? "thumb" : "preview";
  const signature = parts.parameters.find(part => part.startsWith("of_" + variant + "="))?.split("=")[1];
  if (operations.length && signature && /^[a-f0-9]{32}$/.test(signature)) {
    parts.base += "." + variant + ".jpg";
    parts.parameters = parts.parameters.filter(part => !/^of_(thumb|preview)=/.test(part))
      .map(part => part.startsWith("sign=") ? "sign=" + signature : part);
  }
  const query = [...parts.parameters, ...(operations.length ? [operations.join("|")] : [])].join("&");
  return parts.base + (query ? "?" + query : "") + parts.fragment;
}

export function imageUrl(source: string, transform?: string | number) {
  const parts = imageParts(source);
  if (!parts) return source;
  const explicit = typeof transform === "number" || Boolean(transform);
  if (!explicit && parts.operations.some(operation => /^(?:imageView2\/|imageMogr2\/.*thumbnail\/)/.test(operation)))
    return composeImage(parts, parts.operations);
  const requested = typeof transform === "string" && transform
    ? transform.replace(/^[?&]/, "").split("|")
    : [`imageView2/2/w/${typeof transform === "number" ? transform : 1200}/q/85`];
  const watermarks = parts.operations.filter(operation => operation.startsWith("watermark/"));
  const effects = typeof transform !== "string" ? parts.operations
    .filter(operation => operation.startsWith("imageMogr2/"))
    .map(operation => operation.replace(/\/thumbnail\/[^/]+/g, ""))
    .filter(operation => operation !== "imageMogr2") : [];
  const processing = requested.every(operation => operation.startsWith("watermark/"))
    ? [...parts.operations.filter(operation => !operation.startsWith("watermark/")), ...requested]
    : [...requested, ...effects];
  return composeImage(parts, [...processing, ...watermarks.filter(operation => !requested.includes(operation))]);
}

// Fullscreen previews retain the source resolution and existing watermark policy.
export function originalImageUrl(source: string) {
  const parts = imageParts(source);
  return parts ? composeImage(parts, parts.operations.filter(operation => operation.startsWith("watermark/"))) : source;
}
