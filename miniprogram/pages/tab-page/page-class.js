var e = require("../../common/vendor.js"),
  s = require("../../store/index.js"),
  r = require("../../service/show-work.js"),
  t = require("../../hook/tabbar.js");
require("../../service/user.js"), require("../../utils/constant.js"), require("../../utils/storage.js"), require("../../service/request.js"), require("../../utils/toast.js"), require("../../service/params-factory.js"), require("../../utils/common.js"), require("../../utils/format.js"), require("../../service/createXcx.js"), require("../../service/work.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js"), require("../../service/visitorLog.js"), Math || (a + o)();
const a = () => "./ui/index-class.js",
  o = () => "../../components/login/index.js",
  i = e.defineComponent({
    __name: "page-class",
    setup(a) {
      var o;
      const {
        setTabBarConfig: i
      } = t.useTabbar(), u = e.ref(1 === (null == (o = s.store.state.showInfo) ? void 0 : o.useTemplateInfo.templateId)), n = e.ref();
      return e.computed$1((() => {
        var e;
        return (null == (e = s.store.state.showInfo) ? void 0 : e.useTemplateInfo.templateId) || 0
      })), e.onLoad((async r => {
        r.tabId && s.store.commit("setClassifyId", +r.tabId || ""), u.value && e.index.hideTabBar({
          success: () => {},
          fail: () => {}
        })
      })), e.onShow((() => {
        var e;
        null == (e = n.value) || e.onFetchData(!0)
      })), e.onHide((() => {
        s.store.commit("setClassifyId", "-1")
      })), e.onPullDownRefresh((async () => {
        var r;
        await s.store.dispatch("_fetchShowInfo", s.store.state.userId), i(), null == (r = n.value) || r.onFetchData(), e.nextTick((() => {
          e.index.stopPullDownRefresh()
        }))
      })), e.onShareAppMessage((() => {
        var e, t;
        return r.saveVisitorInfo({
          type: 1,
          userId: s.store.state.userId,
          visitOrShareType: 1,
          visitorId: s.store.state.userInfo.uuid
        }).catch((e => console.error("[访客足迹] 分享上报失败", e))), {
          title: null == (e = s.store.state.showInfo) ? void 0 : e.homeInfo.name,
          path: `/pages/tab-page/page-work?userId=${s.store.state.userId}&isShare=1&tabId=${null==(t=n.value)?void 0:t.tabId}`
        }
      })), e.onShareTimeline((() => {
        var e, t;
        return r.saveVisitorInfo({
          type: 1,
          userId: s.store.state.userId,
          visitOrShareType: 1,
          visitorId: s.store.state.userInfo.uuid
        }).catch((e => console.error("[访客足迹] 分享上报失败", e))), {
          title: null == (e = s.store.state.showInfo) ? void 0 : e.homeInfo.name,
          path: `/pages/tab-page/page-work?userId=${s.store.state.userId}&isShare=1&tabId=${null==(t=n.value)?void 0:t.tabId}`
        }
      })), (r, t) => {
        var a;
        return e.e({
          a: e.sr(n, "44f5260e-0", {
            k: "workRef"
          }),
          b: e.p({
            "is-tab": 1 !== (null == (a = e.unref(s.store).state.showInfo) ? void 0 : a.useTemplateInfo.templateId)
          }),
          c: e.unref(s.store).state.userId
        }, e.unref(s.store).state.userId ? {
          d: e.p({
            type: 0,
            visitOrShareType: 1
          })
        } : {})
      }
    }
  });
var u = e._export_sfc(i, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/tab-page/page-class.vue"]
]);
i.__runtimeHooks = 6, wx.createPage(u);