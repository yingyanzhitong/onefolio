var t = require("./request.js"),
  e = require("../utils/constant.js");
exports.addWartermarkData = function(r) {
  return t.request.post(e.HOST + "/opusWatermarkSet/add", r)
}, exports.editWartermarkData = function(r) {
  return t.request.post(e.HOST + "/opusWatermarkSet/edit", r)
}, exports.getSplitJointStr = function(r) {
  return t.request.get(e.HOST + "/opusWatermarkSet/getSplitJointStr?fontsize=" + r)
}, exports.getSplitJointStr2 = function(r, a) {
  return t.request.get(e.HOST + "/opusWatermarkSet/watermarkSuffix?opusId=" + r + "&fontsize=" + a)
}, exports.getWartermarkDataByUser = function() {
  return t.request.get(e.HOST + "/opusWatermarkSet/getCurrentLogin")
}, exports.getWartermarkImg = function(r) {
  return t.request.post(e.HOST + "/config/queryWatemarkTemPic", r)
};