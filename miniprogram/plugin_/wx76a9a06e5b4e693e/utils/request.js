var e = require("../@babel/runtime/helpers/interopRequireDefault");
Object.defineProperty(exports, "__esModule", {
  value: !0
}), exports.default = void 0;
var t = e(require("./RequestError")),
  r = {
    get: function(e, r) {
      var u = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : {};
      return new Promise((function(n, o) {
        wx.getNetworkType({
          success: function(i) {
            "none" !== i.networkType ? wx.request({
              url: e,
              data: r,
              method: "GET",
              header: u,
              success: function(e) {
                n(e.data)
              },
              fail: function(e) {
                o(e)
              }
            }) : o(new t.default("网络异常，请稍后重试", -1e3))
          }
        })
      }))
    }
  };
exports.default = r;