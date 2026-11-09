var e = require("../../common/vendor.js"),
  o = require("../../store/index.js"),
  r = require("../../utils/storage.js"),
  s = require("../../service/user.js"),
  t = require("../../utils/constant.js"),
  n = require("../../hook/uselogin.js"),
  u = require("../../hook/useVisitorDuration.js");
if (require("../../service/createXcx.js"), require("../../service/request.js"), require("../../utils/toast.js"), require("../../service/params-factory.js"), require("../../utils/common.js"), require("../../service/work.js"), require("../../utils/format.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js"), require("../../service/show-work.js"), require("../../service/visitorLog.js"), !Array) {
  e.resolveComponent("check")()
}
Math || (f + i + a + l + d + v + c + g + h + m + (() => "../../components/check/index.js") + p)();
const i = () => "./index/module2.js",
  a = () => "./index/module3.js",
  l = () => "./index/module1.js",
  f = () => "./index/module5.js",
  d = () => "./index/module6.js",
  v = () => "./index/module7.js",
  c = () => "./index/module8.js",
  g = () => "./index/module9.js",
  h = () => "./index/module10.js",
  m = () => "../../components/login/index.js",
  p = () => "../../components/lib-comp/pwd-with-visite/index.js",
  I = e.defineComponent({
    __name: "pageIndex",
    setup(i) {
      const {
        loginRef: a,
        goToShowLogin: l
      } = n.useLogin();
      e.onShow((() => {
        o.store.dispatch("getMenuList", {
          path: "pages/tab-page/pageIndex"
        })
      }));
      const f = e.ref(),
        d = e.ref(!1),
        v = e.index.getMenuButtonBoundingClientRect(),
        c = e.ref(""),
        g = e.ref(!1),
        h = e.ref(!1),
        m = e.ref(""),
        p = e.computed$1((() => {
          var e;
          return (null == (e = o.store.state.showInfo) ? void 0 : e.useTemplateInfo.templateId) || 0
        })),
        I = e.computed$1((() => `background-color:${[1,6,8,10].includes(p.value)?"#111111":"#ffffff"};${8===p.value?"overflow:hidden;":""}`)),
        w = e.computed$1((() => g.value && o.store.state.menuList.length > 0));
      e.onLoad((async r => {
        var s, t, n;
        (r.userId || r.uid) && await o.store.dispatch("_fetchShowInfo", r.userId || e.Base64.decode(r.uid)), console.log(o.store.state.isSharePyq, "store.state.isShare"), h.value = o.store.state.isSharePyq, c.value = r.origin || "";
        const u = null == (s = o.store.state.showInfo) ? void 0 : s.useTemplateInfo.templateId,
          i = [1, 6, 8, 10].includes(u);
        e.index.setNavigationBarColor({
          frontColor: i ? "#ffffff" : "#000000",
          backgroundColor: i ? "#111111" : "#ffffff"
        }), o.store.commit("setIndexCoverShowType", Number((null == (n = null == (t = o.store.state.showInfo) ? void 0 : t.homeCoverShowType) ? void 0 : n.configValue) || 1)), g.value = !0
      })), e.onPullDownRefresh((async () => {
        await async function() {
          var e;
          await o.store.dispatch("_fetchShowInfo", o.store.state.userId), 2 === (null == (e = o.store.state.showInfo) ? void 0 : e.useTemplateInfo.templateId) && f.value._fetchOpusClassify()
        }(), e.nextTick((() => {
          e.index.stopPullDownRefresh()
        }))
      })), e.onBeforeMount((() => {
        ! function() {
          if (r.storage.get(t.ADDMINIPROGRAMFLAG)) return;
          d.value = "manage" === c.value
        }(), o.store.getters.isLogin && async function() {
          const {
            data: e
          } = await s.queryShareLinkCover();
          e.configValue && (m.value = e.configValue || "")
        }()
      }));
      const x = e.ref(!1);
      let j = 0;

      function q(e) {
        if (e <= 0) x.value = !1;
        else if (e - j > 10) x.value = !0;
        else {
          if (!(j - e > 10)) return;
          x.value = !1
        }
        j = e
      }

      function S() {
        (o.store.getters.isLogin || o.store.getters.showIsLogin) && e.index.navigateTo({
          url: "/pages/sub-schedule/add-appoint/index"
        })
      }
      e.onPageScroll((e => q(e.scrollTop)));
      const y = () => {
        (o.store.getters.isLogin || o.store.getters.showIsLogin) && e.index.navigateTo({
          url: `/pages/module-1/about?userId=${o.store.state.userId}`
        })
      };

      function C() {
        r.storage.set(t.ADDMINIPROGRAMFLAG, "true"), d.value = !1
      }
      return e.onShareTimeline((() => {
        var e, r, s, n;
        return u.useRecordShare(), {
          imageUrl: (m.value || (null == (s = null == (r = null == (e = o.store.state.showInfo.homeCoverVideoVo) ? void 0 : e.homeCoverInfos) ? void 0 : r[0]) ? void 0 : s.url) || t.defaultIndexShare) + "?imageView2/1/w/500/h/400/q/85",
          title: null == (n = o.store.state.showInfo) ? void 0 : n.homeInfo.name,
          query: `userId=${o.store.state.userId}&isShare=1`,
          path: "/pages/tab-page/pageIndex"
        }
      })), e.onShareAppMessage((() => {
        var e, r, s, n;
        return u.useRecordShare(), {
          imageUrl: (m.value || (null == (s = null == (r = null == (e = o.store.state.showInfo.homeCoverVideoVo) ? void 0 : e.homeCoverInfos) ? void 0 : r[0]) ? void 0 : s.url) || t.defaultIndexShare) + "?imageView2/1/w/500/h/400/q/85",
          title: null == (n = o.store.state.showInfo) ? void 0 : n.homeInfo.name,
          path: `/pages/tab-page/pageIndex?userId=${o.store.state.userId}&isShare=1`
        }
      })), e.onAddToFavorites((() => {
        var e, r, s, n, u, i;
        return {
          title: null == (r = null == (e = o.store.state.showInfo) ? void 0 : e.homeInfo) ? void 0 : r.name,
          imageUrl: (null == (i = null == (u = null == (n = null == (s = o.store.state.showInfo) ? void 0 : s.homeCoverVideoVo) ? void 0 : n.homeCoverInfos) ? void 0 : u[0]) ? void 0 : i.url) || t.defaultIndexShare,
          query: `userId=${o.store.state.userId}&visitorId=${o.store.state.userInfo.uuid||o.store.state.showUserInfo.uuid}`
        }
      })), (r, s) => {
        var t, n;
        return e.e({
          a: e.unref(I),
          b: e.unref(o.store).state.pageLoading
        }, (e.unref(o.store).state.pageLoading, {}), {
          c: e.unref(w)
        }, e.unref(w) ? e.e({
          d: 5 === e.unref(p)
        }, 5 === e.unref(p) ? {
          e: e.p({
            "login-fn": e.unref(l)
          })
        } : 2 === e.unref(p) ? {
          g: e.sr(f, "74c5813f-1", {
            k: "moduleIndex2Ref"
          }),
          h: e.p({
            "login-fn": e.unref(l)
          })
        } : 3 === e.unref(p) || 4 === e.unref(p) ? {
          j: e.p({
            "login-fn": e.unref(l)
          })
        } : 1 === e.unref(p) || 6 === e.unref(p) || 7 === e.unref(p) ? {} : 8 === e.unref(p) ? {
          o: e.o(q)
        } : (9 === e.unref(p) || e.unref(p), {}), {
          f: 2 === e.unref(p),
          i: 3 === e.unref(p) || 4 === e.unref(p),
          k: 1 === e.unref(p),
          l: 6 === e.unref(p),
          m: 7 === e.unref(p),
          n: 8 === e.unref(p),
          p: 9 === e.unref(p),
          q: 10 === e.unref(p)
        }) : {}, {
          r: e.unref(o.store).state.userId
        }, e.unref(o.store).state.userId ? {
          s: e.sr(a, "74c5813f-9", {
            k: "loginRef"
          }),
          t: e.p({
            type: 0,
            visitOrShareType: 0
          })
        } : {}, {
          v: ![1, 6, 10].includes(e.unref(p))
        }, [1, 6, 10].includes(e.unref(p)) ? {} : e.e({
          w: 1 === (null == (t = e.unref(o.store).state.showInfo) ? void 0 : t.onlineBooking)
        }, 1 === (null == (n = e.unref(o.store).state.showInfo) ? void 0 : n.onlineBooking) ? {
          x: x.value ? 1 : "",
          y: e.o(S)
        } : {}, {
          z: x.value ? 1 : "",
          A: e.o(y)
        }), {
          B: d.value
        }, d.value ? {
          C: e.o((e => d.value = !1)),
          D: e.o(C),
          E: `${e.unref(v).bottom+5}px`
        } : {}, {
          F: h.value
        }, (h.value, {}))
      }
    }
  });
var w = e._export_sfc(I, [
  ["__scopeId", "data-v-74c5813f"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/tab-page/pageIndex.vue"]
]);
I.__runtimeHooks = 7, wx.createPage(w);