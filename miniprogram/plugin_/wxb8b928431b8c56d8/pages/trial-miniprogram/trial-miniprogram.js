var e, r, n = require("../../@babel/runtime/helpers/regeneratorRuntime"),
  t = require("../../@babel/runtime/helpers/asyncToGenerator"),
  a = require("../../callFunction"),
  o = require("../../utils/date");
Page({
  data: {
    appid: "",
    platformAppID: "",
    appList: [],
    platformInfo: {
      name: "",
      head: ""
    }
  },
  onLoad: function(e) {
    var r = e.appid,
      n = e.platformAppID;
    this.setData({
      appid: r,
      platformAppID: n
    }), this.getAppIdList()
  },
  getAppIdList: function() {
    var e = this;
    return t(n().mark((function r() {
      var t, i, c;
      return n().wrap((function(r) {
        for (;;) switch (r.prev = r.next) {
          case 0:
            return r.prev = 0, r.next = 1, (0, a.callFunction)("GetTrialAppIDList", {
              componentAppid: e.data.platformAppID
            });
          case 1:
            if (!((t = r.sent).appList && t.appList.length > 0)) {
              r.next = 3;
              break
            }
            if (0 !== (i = t.appList.filter((function(r) {
                return r.componentAppid === e.data.platformAppID
              }))).length) {
              r.next = 2;
              break
            }
            throw new Error("平台无试用小程序");
          case 2:
            i.forEach((function(e) {
              e.expiretime = (0, o.format)(1e3 * e.tryExpiretime, "Y/mm/dd H:i")
            })), e.setData({
              appList: i,
              platformInfo: {
                name: i[0].componentName,
                head: i[0].componentHeadImgUrl
              }
            });
          case 3:
            r.next = 5;
            break;
          case 4:
            r.prev = 4, c = r.catch(0), console.error(c), wx.showToast({
              title: "遇到一点错误，请联系服务商处理!",
              icon: "error",
              duration: 2e3
            });
          case 5:
          case "end":
            return r.stop()
        }
      }), r, null, [
        [0, 4]
      ])
    })))()
  },
  openTrial: (e = function() {
    var e = t(n().mark((function e(r) {
      var t, o, i, c, p, s, l;
      return n().wrap((function(e) {
        for (;;) switch (e.prev = e.next) {
          case 0:
            if (t = r.currentTarget.dataset.appid, console.log(t), o = require("/__wx__/plugin-private-api"), void 0 === (i = o.navigateToDevMiniProgram)) {
              e.next = 1;
              break
            }
            return console.log("navigateToDevMiniProgram exist"), i({
              appId: t,
              envVersion: "trial",
              success: function() {
                console.log("navigateToDevMiniProgram success")
              },
              fail: function(e) {
                console.error("navigateToDevMiniProgram failed", e)
              },
              cancel: function() {
                console.error("navigateToDevMiniProgram canceled")
              }
            }), e.abrupt("return");
          case 1:
            return e.prev = 1, e.next = 2, (0, a.callFunction)("GetTrialJumpToken", {
              appid: t
            });
          case 2:
            p = e.sent, c = p.pluginToken, e.next = 4;
            break;
          case 3:
            return e.prev = 3, l = e.catch(1), console.error(l), wx.showToast({
              title: "遇到一点错误，请联系服务商处理!",
              icon: "error",
              duration: 2e3
            }), e.abrupt("return");
          case 4:
            (s = require("/__wx__/plugin-private-api")).launchTrialMiniProgram ? s.launchTrialMiniProgram({
              appid: t,
              token: c,
              extraData: "",
              success: function() {
                console.log("前往试用小程序中")
              },
              fail: function(e) {
                console.error(e)
              },
              cancel: function() {}
            }) : (console.error("请使用2.15.1以上版本的基础库才能打开试用小程序"), wx.showToast({
              type: "warn",
              title: "暂时无法跳转"
            }));
          case 5:
          case "end":
            return e.stop()
        }
      }), e, null, [
        [1, 3]
      ])
    })));
    return function(r) {
      return e.apply(this, arguments)
    }
  }(), r = !1, function() {
    r || (r = !0, e.apply(this, arguments).then((function() {
      r = !1
    }), (function() {
      r = !1
    })))
  }),
  bindsuccess: function() {
    console.log("navigate success")
  },
  bindfail: function(e) {
    console.error("navigate fail", e)
  }
});