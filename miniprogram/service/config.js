var o = require("../utils/constant.js"),
  t = require("./request.js");
exports.queryOpusShowPosition = function() {
  return t.request.get(o.HOST + "/config/queryOpusShowPosition")
}, exports.queryOpusShowPositionOption = function() {
  return t.request.get(o.HOST + "/config/queryOpusShowPositionOption")
}, exports.updateOpusShowPosition = function(e) {
  return t.request.post(o.HOST + "/config/updateOpusShowPosition", e)
};