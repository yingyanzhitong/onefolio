import {build} from "esbuild";
await build({
  entryPoints:{server:"src/server.ts", "d1-http":"src/d1-http.ts", "db-gateway":"src/db-gateway.ts", "node-media":"src/node-media.ts", logger:"src/logger.ts", cos:"src/cos.ts", "wechat-auth":"src/wechat-auth.ts", "home-code":"src/home-code.ts", "desktop-wechat":"src/desktop-wechat.ts", "work-password":"src/work-password.ts", "account-security":"src/account-security.ts", referrals:"src/referrals.ts", storage:"src/storage.ts", notifications:"src/notifications.ts", "feedback-images":"src/feedback-images.ts"},
  outdir:".tmp/node", outExtension:{".js":".mjs"}, bundle:true, packages:"external", sourcemap:"linked", platform:"node", target:"node24", format:"esm",
});
