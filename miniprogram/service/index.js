var e = require("../utils/constant.js"),
  t = require("./request.js");
exports.capacity = function() {
  return t.request.post(e.HOST + "/capacity/getCurrentLogin")
}, exports.checkMsg = function(r) {
  return t.request.post(e.HOST + "/user/msgSecCheck", r)
}, exports.delCombo = function(r) {
  return t.request.post(e.HOST + "/servicePackage/remove", r)
}, exports.fetchServiceComboList = function(r) {
  return t.request.post(e.HOST + "/servicePackage/pageList", r)
}, exports.findUserIdInfo = function(r) {
  return t.request.post(e.HOST + "/user/pageList", {
    pageIndex: 1,
    pageSize: 10,
    param: {
      phone: r
    }
  })
}, exports.getComboById = function(r) {
  return t.request.post(e.HOST + "/servicePackage/getById", {
    id: r
  })
}, exports.getComboList = function(r) {
  return t.request.post(e.HOST + "/servicePackage/list", r)
}, exports.getSortType = function() {
  return t.request.get(e.HOST + "/config/queryUserPackageSort")
}, exports.opusGeneralSet = function() {
  return t.request.get(e.HOST + "/opusGeneralSet/getCurrentLogin")
}, exports.opusGeneralSetByUserId = function(r, o) {
  return t.request.post(e.HOST + "/opusGeneralSet/getByUserId", r, o)
}, exports.opusGeneralSetEdit = function(r) {
  return t.request.post(e.HOST + "/opusGeneralSet/edit", r)
}, exports.queryEquityConfig = function() {
  return t.request.get(e.HOST + "/config/queryEquityConfig")
}, exports.removeWxInfo = function(r) {
  return t.request.post(e.HOST + "/visitorWechat/removeV2", r)
}, exports.reportError = function(r) {
  return t.request.post(e.HOST + "/errorLog/add", r)
}, exports.serviceComboAdd = function(r) {
  return t.request.post(e.HOST + "/servicePackage/add", r)
}, exports.servicePackageSortV2 = function(r) {
  return t.request.post(e.HOST + "/servicePackage/sortV2", r)
}, exports.updateCombo = function(r) {
  return t.request.post(e.HOST + "/servicePackage/edit", r)
}, exports.uploadFlowRecord = function(r) {
  return t.request.post(e.HOST + "/uploadFlowStorageRecord/add", r)
};