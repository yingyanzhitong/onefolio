var e = require("../common/vendor.js"),
  t = require("../store/index.js"),
  o = require("./constant.js"),
  r = require("./toast.js"),
  n = require("./storage.js");
exports.compareValue = function(e, t) {
  return Object.keys(t).every((o => e[o] === t[o]))
}, exports.doLogout = function() {
  t.store.commit("resetData"), n.storage.remove(o.TOKEN_STR)
}, exports.getWxCode = function() {
  return new Promise((t => {
    e.index.login({
      complete: e => t(e.code || "")
    })
  }))
}, exports.isPlainObject = function(e) {
  if ("[object Object]" !== Object.prototype.toString.call(e)) return !1;
  const t = Object.getPrototypeOf(e);
  return null === t || t === Object.prototype
}, exports.isUndef = function(e) {
  return void 0 === e
}, exports.openChannelsActivity = function(e) {
  var o;
  if (!e) return;
  const n = (null == (o = t.store.state.showInfo) ? void 0 : o.homeInfo.sphId) || "";
  wx.openChannelsActivity({
    finderUserName: n,
    feedId: e,
    success() {
      console.log("跳转成功")
    },
    fail(e) {
      var t;
      (null == (t = e.errMsg) ? void 0 : t.includes("cancel")) || (r.Toast("视频有误"), console.error("跳转失败", e))
    }
  })
}, exports.toNumberOrNull = function(e) {
  if ("" === e || null == e) return null;
  const t = Number(e);
  return isNaN(t) ? null : t
}, exports.waitForUserInfo = function() {
  return new Promise((e => {
    const o = () => {
      var r;
      (null == (r = t.store.state.userInfo) ? void 0 : r.uuid) ? e(): setTimeout(o, 10)
    };
    o()
  }))
};