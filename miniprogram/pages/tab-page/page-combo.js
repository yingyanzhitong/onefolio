var e = require("../../common/vendor.js"),
  o = require("../../store/index.js"),
  s = require("../../hook/uselogin.js"),
  r = require("../../hook/useVisitorDuration.js");
if (require("../../service/user.js"), require("../../utils/constant.js"), require("../../utils/storage.js"), require("../../service/request.js"), require("../../utils/toast.js"), require("../../service/params-factory.js"), require("../../utils/common.js"), require("../../utils/format.js"), require("../../service/createXcx.js"), require("../../service/work.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js"), require("../../service/show-work.js"), require("../../service/visitorLog.js"), !Array) {
  e.resolveComponent("check")()
}
Math || (i + t + n + a + (() => "../../components/check/index.js") + u)();
const t = () => "../../components/work-list/service-combo.js",
  n = () => "../../components/tabbar/index.js",
  i = () => "../../components/m-header/index.js",
  a = () => "../../components/login/index.js",
  u = () => "../../components/lib-comp/pwd-with-visite/index.js",
  l = e.defineComponent({
    __name: "page-combo",
    setup(t) {
      const {
        loginRef: n,
        goToShowLogin: i
      } = s.useLogin(), a = e.computed$1((() => {
        var e;
        return (null == (e = o.store.state.showInfo) ? void 0 : e.useTemplateInfo.templateId) || 0
      }));
      e.onShow((() => {
        o.store.dispatch("getMenuList", {
          path: "pages/tab-page/page-combo"
        })
      })), e.onLoad((async s => {
        var r;
        (s.userId && s.userId !== o.store.state.userId || s.uid) && await o.store.dispatch("_fetchShowInfo", s.userId), console.log("options", s);
        const t = null == (r = o.store.state.showInfo) ? void 0 : r.useTemplateInfo.templateId,
          n = [1, 6, 8, 10].includes(t);
        e.index.setNavigationBarColor({
          frontColor: n ? "#ffffff" : "#000000",
          backgroundColor: n ? "#111111" : "#ffffff"
        })
      }));
      const u = e.ref(!1);
      let l = 0;

      function d(e) {
        if (e <= 0) u.value = !1;
        else if (e - l > 10) u.value = !0;
        else {
          if (!(l - e > 10)) return;
          u.value = !1
        }
        l = e
      }
      e.onPageScroll((e => d(e.scrollTop)));
      const c = () => {
        var s;
        (null == (s = n.value) ? void 0 : s.maskVisible) ? i(): o.store.getters.isLogin && e.index.navigateTo({
          url: `/pages/module-1/about?userId=${o.store.state.userId}`
        })
      };

      function f() {
        var o;
        (null == (o = n.value) ? void 0 : o.maskVisible) ? i(): e.index.navigateTo({
          url: "/pages/sub-schedule/add-appoint/index"
        })
      }
      return e.onShareAppMessage((() => {
        var e;
        return r.useRecordShare(), {
          title: null == (e = o.store.state.showInfo) ? void 0 : e.homeInfo.name,
          path: `/pages/tab-page/page-combo?userId=${o.store.state.userId}&isShare=1`
        }
      })), e.onShareTimeline((() => {
        var e;
        return r.useRecordShare(), {
          title: null == (e = o.store.state.showInfo) ? void 0 : e.homeInfo.name,
          query: `userId=${o.store.state.userId}&isShare=1`,
          path: "/pages/tab-page/page-combo"
        }
      })), e.onAddToFavorites((() => {
        var e, s;
        return {
          title: null == (s = null == (e = o.store.state.showInfo) ? void 0 : e.homeInfo) ? void 0 : s.name,
          query: `userId=${o.store.state.userId}`
        }
      })), (s, r) => {
        var t, l, m, p, v;
        return e.e({
          a: e.p({
            theme: [1, 6, 8, 10].includes(e.unref(a)) ? "white" : "dark",
            "hide-back": e.unref(o.store).state.isShare,
            "render-home-icon": e.unref(o.store).state.isShare && e.unref(o.store).getters.isSelf,
            "need-login": !!(null == (t = e.unref(n)) ? void 0 : t.maskVisible),
            "login-fn": e.unref(i)
          }),
          b: e.o(d),
          c: e.p({
            "is-tab": !0,
            "need-login": !!(null == (l = e.unref(n)) ? void 0 : l.maskVisible),
            "login-fn": e.unref(i)
          }),
          d: e.unref(o.store).state.headerHeightPx + "px",
          e: 1 === (null == (m = e.unref(o.store).state.showInfo) ? void 0 : m.onlineBooking)
        }, 1 === (null == (p = e.unref(o.store).state.showInfo) ? void 0 : p.onlineBooking) ? {
          f: u.value ? 1 : "",
          g: e.o(f)
        } : {}, {
          h: u.value ? 1 : "",
          i: e.o(c),
          j: ![8].includes(e.unref(a))
        }, [8].includes(e.unref(a)) ? {} : {
          k: e.p({
            active: 2,
            bordered: ![6, 10, 1].includes(e.unref(a)),
            className: `m-module__${[6,10,1].includes(e.unref(a))?6:e.unref(a)}-tabbar`,
            "need-login": !!(null == (v = e.unref(n)) ? void 0 : v.maskVisible),
            "login-fn": e.unref(i)
          })
        }, {
          l: e.n(`m-module__${e.unref(a)}-content`),
          m: e.unref(o.store).state.userId
        }, e.unref(o.store).state.userId ? {
          n: e.sr(n, "72b8fa0f-3", {
            k: "loginRef"
          }),
          o: e.p({
            type: 0,
            visitOrShareType: 1,
            maskClickable: !0
          })
        } : {})
      }
    }
  });
var d = e._export_sfc(l, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/tab-page/page-combo.vue"]
]);
l.__runtimeHooks = 7, wx.createPage(d);