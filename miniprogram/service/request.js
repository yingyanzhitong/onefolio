var e = require("../common/vendor.js"),
  t = require("../utils/toast.js"),
  r = require("./params-factory.js"),
  o = require("../utils/common.js"),
  a = require("../utils/storage.js"),
  s = require("../store/index.js"),
  n = require("../utils/constant.js");
const d = "网络状况不佳，请稍后再试",
  l = "devtools" !== e.index.getSystemInfoSync().platform,
  i = l ? (e, t) => {
    const {
      url: r,
      rawUrl: o,
      method: a = "GET",
      time: s
    } = e, {
      statusCode: n,
      data: d
    } = t, l = o.split(".com")[1];
    console.info(`${a.toUpperCase()} ${l} ${n}:`, {
      url: r,
      body: e.data || null,
      response: d,
      time: Date.now() - s
    })
  } : () => {};
i.record = l ? e => {
  e.time = Date.now()
} : () => {};
const c = {};
async function u(s) {
  var d, l, u;
  s.rawUrl = s.url, null == (d = c[s.rawUrl]) || d.abort(), delete c[s.rawUrl], s.showLoading && t.Toast.loading();
  const m = await r.getParams();
  s.method && "GET" !== s.method && s.data || (s.params = {
    ...m,
    ...s.params
  }), "POST" === s.method && o.isPlainObject(s.data) && (s.data = {
    ...m,
    ...s.data
  }, "form" === s.contentType && (s.header = s.header || {}, s.header["content-type"] = "application/x-www-form-urlencoded"));
  const g = a.storage.get(n.TOKEN_STR);
  var p, h;
  return g && (s.header = s.header || {}, s.header.Authentication = g), s.url = (p = s.url, (h = s.params) ? p + (p.includes("?") ? "&" : "?") + e.lib.stringify(h) : p), s.timeout = null != (l = s.timeout) ? l : 3e4, null == (u = i.record) || u.call(i, s), s
}

function m(r, o, l) {
  const i = r.rawUrl || r.url || "";
  if (o) {
    const e = [1000232, 600];
    let {
      reportError: a = !e.includes(o.code)
    } = r, s = r.errMsg || o.msg;
    "function" == typeof a && (a = a(o)), a && t.Toast(s)
  } else l && l.errMsg;
  if (!1 === r.uploadErrorLog) return;
  if (i.includes("/errorLog/add")) return;
  let c = null;
  try {
    c = e.index.getSystemInfoSync()
  } catch (e) {}
  const u = o ? o.msg : l ? `${d} (${l.errMsg})` : d,
    m = {
      source: "miniprogram",
      url: i,
      method: r.method || "GET",
      params: r.params,
      data: r.data,
      errMsg: u,
      errType: o ? "business" : "network",
      response: o ? {
        code: o.code,
        msg: o.msg,
        data: o.data
      } : null,
      networkError: l ? l.errMsg : null,
      timestamp: Date.now(),
      device: c ? {
        platform: c.platform,
        system: c.system,
        model: c.model,
        appVersion: c.appVersion
      } : null
    },
    g = a.storage.get(n.TOKEN_STR),
    p = s.store.state.userId || "";
  e.index.request({
    url: n.HOST + "/errorLog/add",
    method: "POST",
    data: {
      content: JSON.stringify(m),
      type: 1,
      userId: p
    },
    header: g ? {
      Authentication: g
    } : {}
  })
}
async function g(r) {
  return r = await u(r), new Promise(((o, s) => {
    const d = e.index.request({
      ...r,
      success(e) {
        i(r, e);
        const d = e.data;
        return d.body && (d.data = d.body, delete d.body), d.code >= 10001 && d.code <= 10007 && !r.authless ? (a.storage.remove(n.TOKEN_STR), t.Toast.hideLoading(), m(r, d), s(d)) : 200 === d.code ? (r.showLoading && t.Toast.hideLoading(), r.format && (d.data = r.format(d.data)), o(d)) : (t.Toast.hideLoading(), m(r, d), void s(d))
      },
      fail(e) {
        console.log("err", e), t.Toast.hideLoading(), m(r, null, e), s(e)
      }
    });
    r.cancelable && (c[r.rawUrl] = d)
  }))
}
g.get = (e, t) => g({
  ...t,
  url: e
}), g.post = (e, t, r) => g({
  ...r,
  method: "POST",
  url: e,
  data: t
}), g.cancel = e => {
  const t = Object.keys(c);
  e ? t.includes(e) && (c[e].abort(), delete c[e]) : t.forEach((e => {
    c[e].abort(), delete c[e]
  }))
}, exports.request = g;