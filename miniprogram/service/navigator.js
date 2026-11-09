var t = require("../utils/constant.js"),
  e = require("./request.js");
exports.editNavigator = function(n) {
  return e.request.post(t.HOST + "/navigationMenu/edit", n)
}, exports.getDefaultWork = function() {
  return e.request.post(t.HOST + "/opusCollection/getCommon")
}, exports.getEnabledMenuList = function(n) {
  return e.request.post(t.HOST + "/navigationMenu/getEnabledMenuList", n)
}, exports.getNavigatorList = function() {
  return e.request.post(t.HOST + "/navigationMenu/getCurrentLogin")
}, exports.getWorkMenuList = function(n) {
  return e.request.post(t.HOST + "/navigationMenu/list", n)
}, exports.toggleEnabled = function(n) {
  return e.request.post(t.HOST + "/navigationMenu/toggleEnabled", n)
};