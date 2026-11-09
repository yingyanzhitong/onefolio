var r = require("./@babel/runtime/helpers/regeneratorRuntime"),
  e = require("./@babel/runtime/helpers/asyncToGenerator"),
  n = require("./config");
wx.cloud.init({
  env: "trial-cloud-7g5y150k66b4b222"
});
var t, a = function() {};
module.exports = {
  init: function(r) {
    t = r
  },
  getHostWx: function() {
    return t
  },
  getVersion: function() {
    return wx.getAccountInfoSync().plugin.version
  },
  authorize: function(i) {
    return e(r().mark((function e() {
      var o, u, c, p, s;
      return r().wrap((function(r) {
        for (;;) switch (r.prev = r.next) {
          case 0:
            if (o = i.token, u = i.success, c = void 0 === u ? a : u, p = i.fail, s = void 0 === p ? a : p, o) {
              r.next = 1;
              break
            }
            return s(makeError(ErrCode.InvalideToken, "invalid token")), r.abrupt("return");
          case 1:
            t.navigateTo({
              url: "plugin-private://".concat(n.pluginAppId, "/pages/authorize-create/authorize-create?token=").concat(o),
              events: {
                success: c,
                fail: s
              }
            });
          case 2:
          case "end":
            return r.stop()
        }
      }), e)
    })))()
  },
  openTrial: function(i) {
    return e(r().mark((function e() {
      var o, u, c, p, s;
      return r().wrap((function(r) {
        for (;;) switch (r.prev = r.next) {
          case 0:
            if (o = i.appid, u = i.platformAppID, c = i.success, void 0 === c ? a : c, p = i.fail, s = void 0 === p ? a : p, o) {
              r.next = 1;
              break
            }
            return s(new Error("invalid appid")), r.abrupt("return");
          case 1:
            if (u) {
              r.next = 2;
              break
            }
            return s(new Error("invalid platform appid")), r.abrupt("return");
          case 2:
            t.navigateTo({
              url: "plugin-private://".concat(n.pluginAppId, "/pages/trial-miniprogram/trial-miniprogram?appid=").concat(o, "&platformAppID=").concat(u)
            });
          case 3:
          case "end":
            return r.stop()
        }
      }), e)
    })))()
  },
  openAuthorizeAccount: function(i) {
    return e(r().mark((function e() {
      var o, u, c, p, s, l, d, f, v;
      return r().wrap((function(r) {
        for (;;) switch (r.prev = r.next) {
          case 0:
            if (o = i.platformAppID, u = i.authType, c = void 0 === u ? 3 : u, p = i.preAuthCode, s = i.bizAppid, l = void 0 === s ? "" : s, d = i.success, void 0 === d ? a : d, f = i.fail, v = void 0 === f ? a : f, p) {
              r.next = 1;
              break
            }
            return v(new Error("invalid preAuthCode")), r.abrupt("return");
          case 1:
            if (o) {
              r.next = 2;
              break
            }
            return v(new Error("invalid platform appid")), r.abrupt("return");
          case 2:
            t.navigateTo({
              url: "plugin-private://".concat(n.pluginAppId, "/pages/choose-authorize-account/choose-authorize-account?platformAppID=").concat(o, "&authType=").concat(c, "&preAuthCode=").concat(p, "&bizAppid=").concat(l)
            });
          case 3:
          case "end":
            return r.stop()
        }
      }), e)
    })))()
  }
};