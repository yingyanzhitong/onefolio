var e = require("../common/vendor.js");

function t(e, t) {
  let r;
  return "number" == typeof t ? r = new Date(Date.now() + 1e3 * t) : "string" == typeof t ? r = function(e) {
    const t = e.match(/^\d+(\.\d+)?([hdy])$/);
    if (t) {
      const r = Date.now(),
        n = parseFloat(e);
      return "h" === t[2] ? new Date(r + 3600 * n * 1e3) : "d" === t[2] ? new Date(r + 24 * n * 3600 * 1e3) : new Date(r + 365 * n * 24 * 3600 * 1e3)
    }
    const r = new Date(e.replace(/-/g, "/"));
    return isNaN(r.getTime()) ? new Date(0) : r
  }(t) : t instanceof Date && (r = t), {
    value: e,
    ...r && {
      expires: r.toUTCString()
    }
  }
}
var r = new class {
  constructor(e) {
    this.native = e
  }
  get(e) {
    let t = this.native.getItem(e);
    try {
      const {
        value: r,
        expires: n
      } = JSON.parse(t);
      n && new Date(n).getTime() <= Date.now() ? (this.native.removeItem(e), t = null) : t = r
    } catch {}
    return t
  }
  set(e, r, n) {
    this.native.setItem(e, JSON.stringify(t(r, n)))
  }
  remove(e) {
    Array.isArray(e) ? e.forEach((e => this.native.removeItem(e))) : this.native.removeItem(e)
  }
  clear() {
    this.native.clear()
  }
}({
  getItem(t) {
    try {
      return e.index.getStorageSync(t)
    } catch {
      return null
    }
  },
  setItem(t, r) {
    try {
      e.index.setStorageSync(t, r)
    } catch {}
  },
  removeItem(t) {
    try {
      e.index.removeStorageSync(t)
    } catch {}
  },
  clear() {
    try {
      e.index.clearStorageSync()
    } catch {}
  }
});
exports.storage = r;