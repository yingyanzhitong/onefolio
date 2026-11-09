var r = require("./request.js"),
  t = require("../utils/constant.js"),
  e = require("../store/index.js"),
  s = require("./visitorLog.js");
exports.bindWxUser = function(e) {
  return r.request.post(t.HOST + "/visitorWechat/weChatAuthPhone", e, {
    reportError: !1,
    authless: !0
  })
}, exports.doLikeOrCancel = function(o) {
  const u = {
    ...o,
    userId: e.store.state.userId
  };
  return s.reportLikeDataToErrorLog(u), r.request.post(t.HOST + "/visitorLike/opt", {
    ...u
  }, {
    authless: !0,
    reportError: !1
  })
}, exports.fetchLikeList = function(e) {
  return r.request.post(t.HOST + "/visitorLike/getCurrentLogin", e, {
    authless: !0
  })
}, exports.fetchOpusClassify = function(e) {
  return r.request({
    url: t.HOST + "/opusClassify/list",
    method: "POST",
    data: e,
    authless: !0
  })
}, exports.fetchOpusListByPage = function(e) {
  return r.request({
    url: t.HOST + "/opus/pageList",
    method: "POST",
    data: e,
    authless: !0
  })
}, exports.fetchWorkInfo = function(e) {
  return r.request.post(t.HOST + "/opus/getById", e, {
    authless: !0
  })
}, exports.fetchlikeTotal = function(s = 1) {
  return r.request.get(t.HOST + "/visitorLike/likeTotal", {
    params: {
      userId: e.store.state.userId,
      type: s
    },
    reportError: !1,
    authless: !0
  })
}, exports.genShareQrCode = function(e) {
  return r.request.post(t.HOST + "/user/genShareQrCode", e, {
    reportError: !1,
    authless: !0
  })
}, exports.getWxUserInfo = function() {
  return r.request.get(t.HOST + "/visitorWechat/getCurrentLogin", {
    reportError: !1,
    authless: !0
  })
}, exports.saveVisitorCount = function(e) {
  return s.reportVisitorDataToErrorLog(e), r.request.post(t.HOST + "/visitorCount/add", e, {
    reportError: !1,
    authless: !0
  })
}, exports.saveVisitorInfo = function(e) {
  return s.reportVisitorDataToErrorLog(e), r.request.post(t.HOST + "/visitorRecord/add", e, {
    reportError: !1,
    authless: !0
  })
}, exports.saveWxInfo = function(e) {
  return r.request.post(t.HOST + "/visitorWechat/add", {
    ...e
  }, {
    reportError: !1,
    authless: !0
  })
}, exports.updateOpusAspectRatio = function(e) {
  return r.request.post(t.HOST + "/opus/updateOpusAspectRatio", e)
}, exports.wxLogin = function(e) {
  return r.request.post(t.HOST + "/visitorWechat/login", {
    code: e
  }, {
    reportError: !1,
    authless: !0
  })
};