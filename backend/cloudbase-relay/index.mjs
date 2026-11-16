import http from "node:http";

const origin = new URL(process.env.ONEFOLIO_ORIGIN || "http://10.0.0.14:8082");
const hopHeaders = ["connection", "keep-alive", "proxy-authenticate", "proxy-authorization",
  "proxy-connection", "te", "trailer", "transfer-encoding", "upgrade"];

function forwardHeaders(headers) {
  const excluded = new Set([...hopHeaders, ...(headers.connection || "").toLowerCase().split(",").map(name => name.trim())]);
  return Object.fromEntries(Object.entries(headers).filter(([name]) => !excluded.has(name.toLowerCase())));
}

const server = http.createServer((request, response) => {
  const upstream = http.request({
    hostname: origin.hostname,
    port: origin.port || 80,
    path: request.url,
    method: request.method,
    headers: {...forwardHeaders(request.headers), host: origin.host},
    timeout: 12000,
  }, result => {
    response.writeHead(result.statusCode || 502, forwardHeaders(result.headers));
    result.on("error", () => response.destroy());
    result.pipe(response);
  });
  upstream.on("timeout", () => upstream.destroy(new Error("Upstream timeout")));
  upstream.on("error", failure => {
    console.error(JSON.stringify({event: "relay.upstream.failed", code: failure.code || "UPSTREAM_ERROR"}));
    if (response.headersSent) {
      response.destroy();
      return;
    }
    response.writeHead(502, {"content-type": "application/json; charset=utf-8", "cache-control": "no-store"});
    response.end(JSON.stringify({error: {code: "RELAY_UPSTREAM_UNAVAILABLE", message: "服务暂时不可用，请稍后重试"}}));
  });
  request.on("error", () => upstream.destroy());
  response.on("close", () => {
    if (!response.writableEnded) upstream.destroy();
  });
  request.pipe(upstream);
});

server.listen(Number(process.env.PORT || 9000), "0.0.0.0", () => {
  console.log(JSON.stringify({event: "relay.listening", port: server.address().port}));
});
process.on("SIGTERM", () => server.close());
