var e = require("../../@babel/runtime/helpers/regeneratorRuntime"),
  t = require("../../@babel/runtime/helpers/asyncToGenerator"),
  a = require("../../callFunction"),
  r = require("../../utils/date");
Page({
  data: {
    loading: !0,
    status: "main",
    expireTime: 0,
    expireTimeText: "",
    err: null,
    platformName: "第三方平台",
    permissionList: [],
    hostAppid: "",
    token: "",
    showMore: !1,
    checkedAgree: !1,
    showDeclaration: !1,
    hasAgreedAuth: !1,
    appName: ""
  },
  onLoad: function(e) {
    var t = e.token;
    wx.hideShareMenu(), this.setData({
      token: t
    }), this.getPermissionList()
  },
  getPermissionList: function() {
    var r = this;
    return t(e().mark((function t() {
      var n, i, s;
      return e().wrap((function(e) {
        for (;;) switch (e.prev = e.next) {
          case 0:
            return n = r.data.token, e.prev = 1, e.next = 2, (0, a.callFunction)("GetFuncScopeList", {
              createToken: n
            });
          case 2:
            i = e.sent, r.setData({
              permissionList: i.categoryList,
              platformName: i.componentName,
              appName: i.appName,
              loading: !1
            }), e.next = 4;
            break;
          case 3:
            e.prev = 3, s = e.catch(1), wx.showToast({
              title: "遇到一点错误，请联系服务商处理!",
              icon: "error",
              duration: 2e3,
              complete: function() {
                r.callBackWithError(s)
              }
            });
          case 4:
          case "end":
            return e.stop()
        }
      }), t, null, [
        [1, 3]
      ])
    })))()
  },
  callBackWithSuccess: function(e) {
    this.getOpenerEventChannel().emit("success", e), wx.navigateBack()
  },
  callBackWithError: function(e) {
    this.getOpenerEventChannel().emit("fail", e), wx.navigateBack()
  },
  doShowMore: function() {
    this.setData({
      showMore: !0
    })
  },
  showAgreement: function() {},
  showDeclarationDialog: function() {
    this.setData({
      showDeclaration: !0
    })
  },
  onCloseDeclarationDialog: function() {
    this.setData({
      showDeclaration: !1
    })
  },
  clickAgree: function() {
    this.setData({
      checkedAgree: !this.data.checkedAgree
    })
  },
  agreeAuth: function() {
    var n = this;
    return t(e().mark((function t() {
      var i, s, c;
      return e().wrap((function(e) {
        for (;;) switch (e.prev = e.next) {
          case 0:
            return i = n.data.token, n.setData({
              hasAgreedAuth: !0
            }), e.prev = 1, e.next = 2, (0, a.callFunction)("GrantCreate", {
              createToken: i
            });
          case 2:
            s = e.sent, n.setData({
              status: "success",
              expireTime: s.tryExpiretime,
              expireTimeText: (0, r.format)(1e3 * s.tryExpiretime)
            }), e.next = 4;
            break;
          case 3:
            e.prev = 3, c = e.catch(1), n.setData({
              status: "error",
              err: c
            });
          case 4:
          case "end":
            return e.stop()
        }
      }), t, null, [
        [1, 3]
      ])
    })))()
  },
  clickKnowIt: function() {
    "success" === this.data.status ? this.callBackWithSuccess({
      expireTime: this.data.expireTime
    }) : this.callBackWithError(this.data.err)
  }
});