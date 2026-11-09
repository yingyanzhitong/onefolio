var t = require("../../@babel/runtime/helpers/defineProperty");
require("../../@babel/runtime/helpers/Arrayincludes");
var e = require("../../@babel/runtime/helpers/regeneratorRuntime"),
  n = require("../../@babel/runtime/helpers/toConsumableArray"),
  a = require("../../@babel/runtime/helpers/asyncToGenerator"),
  o = require("../../callFunction"),
  i = "选择授权账号",
  r = "授权确认";

function s(t) {
  if (!t) return "";
  if ((t = (t = String(t)).replace(/[ \t\n\f\r]/g, "")).length % 4 == 0 && /[=]=?$/.test(t) && (t = t.replace(/[=]=?$/, "")), t.length % 4 == 1 || !/^[+/0-9A-Za-z]*$/.test(t)) return null;
  for (var e, n = "", a = 0, o = 0, i = 0; i < t.length; i++) a <<= 6, a |= (e = t[i], /[A-Z]/.test(e) ? e.charCodeAt(0) - "A".charCodeAt(0) : /[a-z]/.test(e) ? e.charCodeAt(0) - "a".charCodeAt(0) + 26 : /[0-9]/.test(e) ? e.charCodeAt(0) - "0".charCodeAt(0) + 52 : "+" === e ? 62 : "/" === e ? 63 : void 0), 24 === (o += 6) && (n += String.fromCharCode((16711680 & a) >> 16), n += String.fromCharCode((65280 & a) >> 8), n += String.fromCharCode(255 & a), a = 0, o = 0);
  return 12 === o ? (a >>= 4, n += String.fromCharCode(a)) : 18 === o && (a >>= 2, n += String.fromCharCode((65280 & a) >> 8), n += String.fromCharCode(255 & a)), n
}

function c(t) {
  return decodeURIComponent(escape(s(t)))
}
var u = "https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0";
Page({
  data: {
    accountList: [],
    mpAccountList: [],
    mshopAccountList: [],
    offiAccountList: [],
    step: 0,
    STEP_NAME: {
      CHOOSE: 0,
      EXIST: 1,
      CONFIRM: 2,
      UPDATE: 3,
      RESULT: 4,
      AUTH_FAIL: 5
    },
    avatarTo: "",
    avatarFrom: "",
    fromName: "",
    toName: "",
    authorizeList: [],
    existAuthorizeList: [],
    name: "",
    authList: [],
    thirdAuthList: [],
    isFixed: !0,
    showArrow: !0,
    showFooter: !1,
    showCancel: !1,
    showBtn: !0,
    componentName: "",
    targetExistAuthorize: !1,
    lastStep: [],
    navTitle: "小程序服务商组件",
    appUin: 0,
    bizUin: 0,
    hasUserInfo: !1,
    preAuthCode: "",
    selfAuthIdList: []
  },
  onLoad: function(t) {
    var i = this;
    return a(e().mark((function a() {
      var r, h, p, d, f, A, l, m, T, C, E, S;
      return e().wrap((function(e) {
        for (;;) switch (e.prev = e.next) {
          case 0:
            return r = t.platformAppID, h = t.authType, p = t.preAuthCode, d = t.bizAppid, i.updateStep(i.data.STEP_NAME.CHOOSE), e.next = 1, (0, o.callAuthorizeFunction)("GetAppInfo", {
              AppId: r
            });
          case 1:
            if (f = e.sent, i.setData({
                preAuthCode: p
              }), A = void 0, !d) {
              e.next = 3;
              break
            }
            return e.next = 2, (0, o.callAuthorizeFunction)("GetAppInfo", {
              AppId: d
            });
          case 2:
            l = e.sent, A = l.AppUin;
          case 3:
            if (!f) {
              e.next = 5;
              break
            }
            return i.setData({
              appUin: f.AppUin
            }), e.next = 4, (0, o.callAuthorizeFunction)("GetBindUser", {
              component_biz_uin: f.AppUin,
              auth_type: parseInt(h, 10),
              bizuin: A
            });
          case 4:
            m = e.sent, T = m.bindBizinfos.map((function(t) {
              var e, n = t.nickName || t.userName;
              return t.headImg && (e = s(t.headImg) || t.headImg).startsWith("http") && (e = e.replace("http://", "https://")), {
                name: c(n),
                src: e || u,
                bizuin: t.bizuin,
                accountType: t.accountType
              }
            })), C = [], E = [], S = [], T.forEach((function(t) {
              var e = {
                name: t.name,
                src: t.src,
                bizuin: t.bizuin,
                accountType: t.accountType
              };
              1 === t.accountType ? S.push(e) : 0 === t.accountType || 11 === t.accountType ? C.push(e) : 10 === t.accountType && E.push(e)
            })), i.setData({
              accountList: n(T),
              mpAccountList: [].concat(C),
              mshopAccountList: [].concat(E),
              offiAccountList: [].concat(S)
            });
          case 5:
          case "end":
            return e.stop()
        }
      }), a)
    })))()
  },
  onReady: function() {},
  onShow: function() {},
  onHide: function() {},
  onUnload: function() {
    this.setData({
      accountList: [],
      mpAccountList: [],
      mshopAccountList: [],
      offiAccountList: [],
      step: 0,
      STEP_NAME: {
        CHOOSE: 0,
        EXIST: 1,
        CONFIRM: 2,
        UPDATE: 3,
        RESULT: 4,
        AUTH_FAIL: 5
      },
      avatarTo: "",
      avatarFrom: "",
      fromName: "",
      toName: "",
      authorizeList: [],
      existAuthorizeList: [],
      name: "",
      authList: [],
      thirdAuthList: [],
      isFixed: !0,
      showArrow: !0,
      showFooter: !1,
      showCancel: !1,
      showBtn: !0,
      componentName: "",
      targetExistAuthorize: !1,
      lastStep: [],
      navTitle: "小程序服务商组件",
      appUin: 0,
      bizUin: 0,
      hasUserInfo: !1,
      preAuthCode: "",
      selfAuthIdList: []
    })
  },
  onPullDownRefresh: function() {},
  onReachBottom: function() {},
  onShareAppMessage: function() {},
  goToMpConfirm: function(t) {
    var n = this;
    return a(e().mark((function a() {
      var o;
      return e().wrap((function(e) {
        for (;;) switch (e.prev = e.next) {
          case 0:
            return o = n.data.mpAccountList[t.currentTarget.dataset.index], e.next = 1, n.goToConfirm(o);
          case 1:
          case "end":
            return e.stop()
        }
      }), a)
    })))()
  },
  goToOffiConfirm: function(t) {
    var n = this;
    return a(e().mark((function a() {
      var o;
      return e().wrap((function(e) {
        for (;;) switch (e.prev = e.next) {
          case 0:
            return o = n.data.offiAccountList[t.currentTarget.dataset.index], e.next = 1, n.goToConfirm(o);
          case 1:
          case "end":
            return e.stop()
        }
      }), a)
    })))()
  },
  goToShopConfirm: function(t) {
    var n = this;
    return a(e().mark((function a() {
      var o;
      return e().wrap((function(e) {
        for (;;) switch (e.prev = e.next) {
          case 0:
            return o = n.data.mshopAccountList[t.currentTarget.dataset.index], e.next = 1, n.goToConfirm(o);
          case 1:
          case "end":
            return e.stop()
        }
      }), a)
    })))()
  },
  goToConfirm: function(t) {
    var n = this;
    return a(e().mark((function a() {
      var i, r, h, p, d, f, A, l, m, T, C, E, S, w, v, g, L;
      return e().wrap((function(e) {
        for (;;) switch (e.prev = e.next) {
          case 0:
            return i = t.bizuin, e.next = 1, (0, o.callAuthorizeFunction)("GetSelfAuthInfo", {
              biz_uin: i
            });
          case 1:
            return r = e.sent, n.setData({
              bizUin: i,
              fromName: t.name,
              avatarFrom: t.src
            }), h = [], p = [], d = [], 0 === r.result ? (f = !1, r.respBody.authList.forEach((function(t) {
              if (t.componentBizUin === n.data.appUin) return f = !0, void t.authFuncList.forEach((function(t) {
                var e = t.funcscopeCategory;
                d.push(e.id)
              }));
              t.authFuncList && t.authFuncList.forEach((function(t) {
                var e = t.funcscopeCategory;
                1 === e.flag && p.push(e.id)
              }))
            })), n.setData({
              targetExistAuthorize: f,
              selfAuthIdList: d
            })) : n.setData({
              targetExistAuthorize: !1
            }), p = p.filter((function(t, e, n) {
              return n.indexOf(t, 0) === e
            })), e.next = 2, (0, o.callAuthorizeFunction)("GetMatchComponentInfo", {
              component_biz_uin: n.data.appUin,
              biz_uin: n.data.bizUin
            });
          case 2:
            return A = e.sent, l = A.funcScopeCategoryModRecordList, m = A.name, T = c(m), C = "", A && A.showDetail && A.showDetail.iconUrl && (C = s(A.showDetail.iconUrl)), n.setData({
              toName: T,
              name: T,
              avatarTo: C || u
            }), E = [0, 0], S = 0, l.forEach((function(t, e) {
              var n = s(t.version).split("_");
              (n[0] > E[0] || n[0] === E[0] && n[1] > E[1]) && (E = n, S = e)
            })), w = l[S].funcscopeCategoryIdList, e.next = 3, (0, o.callAuthorizeFunction)("GetAllFuncScopeCategory", {});
          case 3:
            v = e.sent, g = v.list, L = [], g.forEach((function(t) {
              var e = t.name,
                a = t.desc,
                o = t.id;
              if (p.includes(o)) h.push({
                id: o,
                name: c(e),
                ext: c(a)
              });
              else if (w.includes(o) && e && a) {
                var i = !0;
                n.data.targetExistAuthorize && (i = n.data.selfAuthIdList.includes(o)), L.push({
                  id: o,
                  ext: c(a),
                  name: c(e),
                  checked: i
                })
              }
            })), n.setData({
              authList: L,
              existAuthorizeList: h
            }), n.data.targetExistAuthorize ? n.updateStep(n.data.STEP_NAME.EXIST) : n.updateStep(n.data.STEP_NAME.CONFIRM);
          case 4:
          case "end":
            return e.stop()
        }
      }), a)
    })))()
  },
  goToUpdateAuthorize: function() {
    var t = this;
    return a(e().mark((function n() {
      return e().wrap((function(e) {
        for (;;) switch (e.prev = e.next) {
          case 0:
            t.updateStep(t.data.STEP_NAME.UPDATE);
          case 1:
          case "end":
            return e.stop()
        }
      }), n)
    })))()
  },
  changeCheck: function(e) {
    var n = e.mark.index,
      a = this.data.authList[n].checked;
    this.setData(t({}, "authList[".concat(n, "].checked"), !a))
  },
  updateStep: function(t, e) {
    var a = this;
    if (!1 === e) this.setData({
      step: t
    }, (function() {
      a.updateFooter()
    }));
    else {
      var o = this.data.step,
        i = new Set(n(this.data.lastStep)),
        r = Array.from(i);
      r.push(o), this.setData({
        step: t,
        lastStep: [].concat(r)
      }, (function() {
        a.updateFooter()
      }))
    }
  },
  onConfirm: function() {},
  onBack: function() {},
  onCancel: function() {
    var t = this;
    this.setData({
      lastStep: []
    }, (function() {
      t.updateStep(0, !1)
    }))
  },
  goBack: function() {
    var t = this,
      e = n(this.data.lastStep);
    if (e && 0 !== e.length) {
      var a = e.pop();
      this.setData({
        lastStep: n(e)
      }, (function() {
        t.updateStep(a, !1)
      }))
    }
  },
  exit: function() {
    wx.navigateBack()
  },
  doAuthorize: function(t) {
    var n = this;
    return a(e().mark((function a() {
      var i, r;
      return e().wrap((function(e) {
        for (;;) switch (e.prev = e.next) {
          case 0:
            if (!t) {
              e.next = 1;
              break
            }
            return n.updateStep(n.data.STEP_NAME.RESULT), e.abrupt("return");
          case 1:
            return i = [], n.data.authList.forEach((function(t) {
              !0 === t.checked && i.push(t.id)
            })), e.next = 2, (0, o.callAuthorizeFunction)("AuthorizeComponent", {
              biz_uin: n.data.bizUin,
              component_biz_uin: n.data.appUin,
              pre_auth_code: n.data.preAuthCode,
              func_scope_category_id_list: i
            });
          case 2:
            (r = e.sent) && -123 === r.ret ? n.updateStep(n.data.STEP_NAME.AUTH_FAIL) : n.updateStep(n.data.STEP_NAME.RESULT);
          case 3:
          case "end":
            return e.stop()
        }
      }), a)
    })))()
  },
  onCloseClick: function() {
    this.exit()
  },
  updateFooter: function() {
    var t = this;
    this.data.step === this.data.STEP_NAME.CHOOSE ? this.setData({
      showFooter: !1,
      showArrow: !0,
      isFixed: !0,
      showCancel: !0,
      showBtn: !0,
      navTitle: i
    }) : this.data.step === this.data.STEP_NAME.EXIST ? (this.setData({
      showFooter: !0,
      showArrow: !0,
      isFixed: !0,
      showCancel: !1,
      showBtn: !1,
      navTitle: r
    }), this.onConfirm = function() {
      t.doAuthorize(!0)
    }, this.onBack = function() {
      t.goBack()
    }) : this.data.step === this.data.STEP_NAME.CONFIRM ? (this.setData({
      showFooter: !0,
      showArrow: !0,
      isFixed: !0,
      showCancel: !0,
      showBtn: !0,
      navTitle: r
    }), this.onConfirm = function() {
      t.doAuthorize()
    }, this.onBack = function() {
      t.goBack()
    }) : this.data.step === this.data.STEP_NAME.UPDATE ? (this.setData({
      showFooter: !0,
      showArrow: !0,
      isFixed: !0,
      showCancel: !1,
      showBtn: !0,
      navTitle: r
    }), this.onConfirm = function() {
      t.doAuthorize()
    }, this.onBack = function() {
      t.goBack()
    }) : this.data.step !== this.data.STEP_NAME.RESULT && this.data.step !== this.data.STEP_NAME.AUTH_FAIL || (this.setData({
      showFooter: !0,
      showArrow: !0,
      isFixed: !0,
      showCancel: !1,
      showBtn: !1,
      navTitle: r
    }), this.onBack = function() {
      t.exit()
    })
  }
});