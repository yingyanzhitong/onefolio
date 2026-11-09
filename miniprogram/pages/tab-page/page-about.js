var e = require("../../common/vendor.js"),
  r = require("../../store/index.js"),
  s = require("../../hook/useVisitorDuration.js");
if (require("../../service/user.js"), require("../../utils/constant.js"), require("../../utils/storage.js"), require("../../service/request.js"), require("../../utils/toast.js"), require("../../service/params-factory.js"), require("../../utils/common.js"), require("../../utils/format.js"), require("../../service/createXcx.js"), require("../../service/work.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js"), require("../../service/show-work.js"), require("../../service/visitorLog.js"), !Array) {
  e.resolveComponent("check")()
}
Math || (t + o + a + (() => "../../components/check/index.js"))();
const t = () => "../../components/about/profile.js",
  o = () => "../../components/login/index.js",
  a = () => "../../components/lib-comp/pwd-with-visite/index.js",
  i = e.defineComponent({
    __name: "page-about",
    setup(t) {
      const o = e.computed$1((() => {
          var e;
          return (null == (e = r.store.state.showInfo) ? void 0 : e.useTemplateInfo.templateId) || 0
        })),
        a = e.computed$1((() => "background-color:" + ([1, 6, 8, 10].includes(o.value) ? "#111111" : "#ffffff")));
      return e.onShow((() => {
        r.store.dispatch("getMenuList", {
          path: "pages/tab-page/page-about"
        })
      })), e.onLoad((async s => {
        (s.userId && s.userId !== r.store.state.userId || s.uid) && await r.store.dispatch("_fetchShowInfo", s.userId || e.Base64.decode(s.uid));
        const t = [1, 6, 8, 10].includes(o.value);
        e.index.setNavigationBarColor({
          frontColor: t ? "#ffffff" : "#000000",
          backgroundColor: t ? "#111111" : "#ffffff"
        })
      })), e.onShareAppMessage((() => {
        var e;
        return s.useRecordShare(), {
          title: null == (e = r.store.state.showInfo) ? void 0 : e.homeInfo.name,
          path: `/pages/tab-page/page-about?userId=${r.store.state.userId}&isShare=1`
        }
      })), e.onShareTimeline((() => {
        var e;
        return s.useRecordShare(), {
          title: null == (e = r.store.state.showInfo) ? void 0 : e.homeInfo.name,
          query: `userId=${r.store.state.userId}&isShare=1`,
          path: "/pages/tab-page/page-about"
        }
      })), e.onAddToFavorites((() => {
        var e, s;
        return {
          title: null == (s = null == (e = r.store.state.showInfo) ? void 0 : e.homeInfo) ? void 0 : s.name,
          query: `userId=${r.store.state.userId}`
        }
      })), e.onPullDownRefresh((async () => {
        await r.store.dispatch("_fetchShowInfo", r.store.state.userId), e.nextTick((() => {
          e.index.stopPullDownRefresh()
        }))
      })), (s, t) => e.e({
        a: e.unref(a),
        b: e.unref(r.store).state.userId
      }, e.unref(r.store).state.userId ? {
        c: e.p({
          type: 0,
          visitOrShareType: 1
        })
      } : {})
    }
  });
var u = e._export_sfc(i, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/tab-page/page-about.vue"]
]);
i.__runtimeHooks = 6, wx.createPage(u);