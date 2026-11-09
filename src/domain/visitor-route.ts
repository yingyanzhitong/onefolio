import Taro from "@tarojs/taro";

export function visitorHomeId(params: Record<string, string | undefined>): string | undefined {
  if (params.home !== undefined) return params.home;
  if (params.uid === undefined) return params.userId;
  const encoded = params.uid;
  if (encoded.length > 108 || encoded.length % 4 === 1 || !/^[A-Za-z0-9+/]*={0,2}$/.test(encoded)) return "";
  const padded = encoded.padEnd(Math.ceil(encoded.length / 4) * 4, "=");
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(padded)) return "";
  try {
    const value = String.fromCharCode(...new Uint8Array(Taro.base64ToArrayBuffer(padded)));
    return /^[a-zA-Z0-9_-]{1,80}$/.test(value) ? value : "";
  } catch {return "";}
}
