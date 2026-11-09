var t = require("../utils/constant.js"),
  e = require("./request.js"),
  r = require("../utils/format.js");
exports.classifySort = function(r) {
  return e.request.post(t.HOST + "/opusClassify/sortV2", r)
}, exports.classifySort2 = function(r) {
  return e.request.post(t.HOST + "/opus/classifySort", r)
}, exports.deleteClassify = function(r) {
  return e.request.post(t.HOST + "/opusClassify/remove", {
    id: r
  })
}, exports.fetchClassifyPage = function(r) {
  return e.request({
    url: t.HOST + "/opusClassify/pageList",
    method: "POST",
    data: r
  })
}, exports.fetchCurrentMsgInfo = function() {
  return e.request.get(t.HOST + "/news/getLatestMessage")
}, exports.fetchOpsClassify = function() {
  return e.request({
    url: t.HOST + "/opusClassify/getCurrentLogin",
    method: "POST",
    format: r.classifyListFormat,
    data: {}
  })
}, exports.fetchOpusClassify = function(r) {
  return e.request({
    url: t.HOST + "/opusClassify/list",
    method: "POST",
    data: r
  })
}, exports.fetchOpusList = function(r) {
  return e.request({
    url: t.HOST + "/opus/list",
    method: "POST",
    data: r
  })
}, exports.fetchOpusListByPage = function(s) {
  return e.request({
    url: t.HOST + "/opus/pageList",
    method: "POST",
    data: s,
    format: r.workListFormat
  })
}, exports.fetchRecomWork = function() {
  return e.request.post(t.HOST + "/recommendOpusClassify/list", {})
}, exports.fetchUserRegisterAppletList = function(r = {}) {
  return e.request({
    url: t.HOST + "/userRegisterApplet/pageList",
    method: "POST",
    data: r
  })
}, exports.fetchVisitorSetUp = function() {
  return e.request({
    url: t.HOST + "/visitorSetUp/getCurrentLogin",
    method: "GET"
  })
}, exports.fetchWorkList = function(s) {
  return e.request({
    url: t.HOST + "/opus/getCurrentLogin",
    method: "POST",
    data: s,
    format: r.workListFormat
  })
}, exports.getIsBindMp = function(r) {
  return e.request.post(t.HOST + "/user/careMp", r)
}, exports.getIsVisite = function(r) {
  return e.request.post(t.HOST + "/visitPasswordOpus/judgeVisitPasswordOpus", r, {
    authless: !0,
    reportError: !1
  })
}, exports.getOpusDetail = function(s) {
  return e.request({
    url: t.HOST + "/opus/getById",
    data: {
      id: s
    },
    method: "POST",
    format: r.workFormat
  })
}, exports.getSignature = function(r) {
  const s = {};
  return void 0 !== r && (s.params = {
    bucketType: r
  }), e.request.get(t.HOST + "/file/getTemSecretKey", s)
}, exports.getWorkTotal = function() {
  return e.request.get(t.HOST + "/opus/getCurrentLoginTotal", {
    reportError: !1
  })
}, exports.opusOnePageSort = function(r) {
  return e.request.post(t.HOST + "/opus/onePageSort", r)
}, exports.opusRemove = function(r) {
  return e.request.post(t.HOST + "/opus/remove", {
    id: r
  })
}, exports.opusTopOrCancel = function(r, s) {
  return e.request.post(t.HOST + "/opus/top", {
    id: r,
    optType: s
  })
}, exports.queryUserOpusDisplayConfig = function(r) {
  return e.request.post(t.HOST + "/config/queryUserOpusDisplayConfig", r)
}, exports.recordWork = function(r) {
  return e.request.post(t.HOST + "/visitPasswordOpus/add", r, {
    reportError: !1
  })
}, exports.refreshUnionId = function(r) {
  return e.request.post(t.HOST + "/user/refreshUnionId", r)
}, exports.saveClassify = function(r) {
  return e.request.post(t.HOST + "/opusClassify/add", r)
}, exports.saveScope = function(r) {
  return e.request({
    url: t.HOST + "/visitorSetUp/edit",
    method: "POST",
    data: r
  })
}, exports.saveWork = function(r) {
  return e.request.post(t.HOST + "/opus/add", r)
}, exports.updateClassify = function(r) {
  return e.request.post(t.HOST + "/opusClassify/edit", r)
}, exports.updateOpus = function(r) {
  return e.request.post(t.HOST + "/opus/edit", r)
}, exports.updateOpusAspectRatio = function(r) {
  return e.request.post(t.HOST + "/opus/updateOpusAspectRatio", r)
};