var e = require("../../common/vendor.js"),
  s = require("../../store/index.js"),
  r = require("../../hook/uselogin.js"),
  t = require("../../hook/useVisitorDuration.js"),
  o = require("../../service/work.js");
if (require("../../service/user.js"), require("../../utils/constant.js"), require("../../utils/storage.js"), require("../../service/request.js"), require("../../utils/toast.js"), require("../../service/params-factory.js"), require("../../utils/common.js"), require("../../utils/format.js"), require("../../service/createXcx.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js"), require("../../service/show-work.js"), require("../../service/visitorLog.js"), !Array) {
  e.resolveComponent("check")()
}
Math || (a + i + (() => "../../components/check/index.js") + n)();
const a = () => "../../components/work-list/index.js",
  i = () => "../../components/login/index.js",
  n = () => "../../components/lib-comp/pwd-with-visite/index.js",
  u = e.defineComponent({
    __name: "page-work",
    setup(a) {
      var i;
      const {
        loginRef: n,
        goToShowLogin: u
      } = r.useLogin();
      e.ref(1 === (null == (i = s.store.state.showInfo) ? void 0 : i.useTemplateInfo.templateId));
      const l = e.ref(),
        d = e.ref(""),
        c = e.ref(),
        v = e.computed$1((() => s.store.state.menuList.length > 0)),
        I = e.computed$1((() => d.value || s.store.getters.workFixed.collectionId)),
        p = e.computed$1((() => {
          var e;
          return (null == (e = s.store.state.showInfo) ? void 0 : e.useTemplateInfo.templateId) || 0
        }));
      e.onShow((() => {
        s.store.dispatch("getMenuList", {
          path: "pages/tab-page/page-work",
          tId: c.value
        })
      })), e.onLoad((async r => {
        r.cid && (d.value = r.cid), r.tId && (c.value = r.tId), r.tabId && s.store.commit("setClassifyId", +r.tabId || ""), async function({
          userId: e,
          collectionId: r
        }) {
          const {
            data: t
          } = await o.queryUserOpusDisplayConfig({
            userId: e,
            collectionId: r
          });
          s.store.commit("setWorkDisplayConfig", t)
        }({
          userId: r.userId || s.store.state.userId,
          collectionId: d.value
        }), (r.userId && r.userId !== s.store.state.userId || r.uid) && await s.store.dispatch("_fetchShowInfo", r.userId || e.Base64.decode(r.uid)), s.store.getters.isSelf
      })), e.onHide((() => {
        s.store.commit("setClassifyId", "-1")
      })), e.onPullDownRefresh((async () => {
        var r;
        await s.store.dispatch("_fetchShowInfo", s.store.state.userId), null == (r = l.value) || r.refreshPage(), e.nextTick((() => {
          e.index.stopPullDownRefresh()
        }))
      })), e.onShareAppMessage((() => {
        var e, r;
        return t.useRecordShare(), {
          title: null == (e = s.store.state.showInfo) ? void 0 : e.homeInfo.name,
          path: `/pages/tab-page/page-work?userId=${s.store.state.userId}&isShare=1&tabId=${null==(r=l.value)?void 0:r.tabId}&cid=${I.value}&tId=${c.value}`
        }
      })), e.onShareTimeline((() => {
        var e, r;
        return t.useRecordShare(), {
          title: null == (e = s.store.state.showInfo) ? void 0 : e.homeInfo.name,
          query: `userId=${s.store.state.userId}&isShare=1&tabId=${null==(r=l.value)?void 0:r.tabId}&cid=${I.value}&tId=${c.value}`,
          path: "/pages/tab-page/page-work"
        }
      })), e.onAddToFavorites((() => {
        var e, r, t;
        return {
          title: null == (r = null == (e = s.store.state.showInfo) ? void 0 : e.homeInfo) ? void 0 : r.name,
          query: `userId=${s.store.state.userId}&tabId=${(null==(t=l.value)?void 0:t.tabId)||""}&tId=${c.value}&cid=${I.value}`
        }
      }));
      const f = () => {
        var e;
        (null == (e = n.value) ? void 0 : e.maskVisible) && n.value.showLogin()
      };
      return (r, t) => {
        var o;
        return e.e({
          a: e.unref(v)
        }, e.unref(v) ? {
          b: e.sr(l, "e56389c0-0", {
            k: "workRef"
          }),
          c: e.p({
            "login-fn": e.unref(u),
            "is-tab": ![8].includes(e.unref(p)),
            "need-login": !!(null == (o = e.unref(n)) ? void 0 : o.maskVisible),
            collectId: e.unref(I),
            "collapse-on-scroll": !0
          })
        } : {}, {
          d: e.n(`work-list__tmp work-list__tmp-${[4,5,7,9].includes(e.unref(p))?3:[6,8,10].includes(e.unref(p))?1:e.unref(p)}`),
          e: e.o(f),
          f: e.unref(s.store).state.userId
        }, e.unref(s.store).state.userId ? {
          g: e.sr(n, "e56389c0-1", {
            k: "loginRef"
          }),
          h: e.p({
            type: 0,
            visitOrShareType: 1,
            maskClickable: !0
          })
        } : {})
      }
    }
  });
var l = e._export_sfc(u, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/tab-page/page-work.vue"]
]);
u.__runtimeHooks = 6, wx.createPage(l);