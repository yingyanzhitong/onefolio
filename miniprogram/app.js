Object.defineProperties(exports, {
  __esModule: {
    value: !0
  },
  [Symbol.toStringTag]: {
    value: "Module"
  }
});
var e = require("./common/vendor.js"),
  s = require("./store/index.js"),
  i = require("./utils/constant.js"),
  o = require("./hook/useVisitorDuration.js"),
  u = require("./utils/storage.js"),
  r = require("./service/user.js"),
  n = require("./utils/common.js"),
  t = require("./uni_modules/uview-plus/index.js");
require("./service/createXcx.js"), require("./service/request.js"), require("./utils/toast.js"), require("./service/params-factory.js"), require("./service/work.js"), require("./utils/format.js"), require("./utils/mUtils.js"), require("./service/navigator.js"), require("./service/show-work.js"), require("./service/visitorLog.js"), require("./uni_modules/uview-plus/libs/mixin/mixin.js"), require("./uni_modules/uview-plus/libs/mixin/mpMixin.js"), require("./uni_modules/uview-plus/libs/util/route.js"), require("./uni_modules/uview-plus/libs/function/test.js"), require("./uni_modules/uview-plus/libs/function/index.js"), require("./uni_modules/uview-plus/libs/function/digit.js"), require("./uni_modules/uview-plus/libs/config/config.js"), require("./uni_modules/uview-plus/libs/config/props.js"), require("./uni_modules/uview-plus/libs/config/props/checkbox.js"), require("./uni_modules/uview-plus/libs/config/props/checkboxGroup.js"), require("./uni_modules/uview-plus/libs/config/props/icon.js"), require("./uni_modules/uview-plus/libs/config/props/line.js"), require("./uni_modules/uview-plus/libs/config/props/link.js"), require("./uni_modules/uview-plus/libs/config/props/loadingIcon.js"), require("./uni_modules/uview-plus/libs/config/props/loadingPage.js"), require("./uni_modules/uview-plus/libs/config/props/loadmore.js"), require("./uni_modules/uview-plus/libs/config/props/modal.js"), require("./uni_modules/uview-plus/libs/config/props/overlay.js"), require("./uni_modules/uview-plus/libs/config/props/popup.js"), require("./uni_modules/uview-plus/libs/config/props/statusBar.js"), require("./uni_modules/uview-plus/libs/config/props/steps.js"), require("./uni_modules/uview-plus/libs/config/props/stepsItem.js"), require("./uni_modules/uview-plus/libs/config/props/subsection.js"), require("./uni_modules/uview-plus/libs/config/props/text.js"), require("./uni_modules/uview-plus/libs/config/props/transition.js"), require("./uni_modules/uview-plus/libs/config/zIndex.js"), require("./uni_modules/uview-plus/libs/config/color.js"), require("./uni_modules/uview-plus/libs/function/platform.js"), Math;
const l = e.defineComponent({
  __name: "App",
  setup: t => (e.onLaunch((e => {
    1154 == e.scene && s.store.commit("setShare"), s.store.commit("setStatusBarHeight"), console.log("冷启动", e), o.useRecordVisitOnColdStart()
  })), e.onShow((async o => {
    s.store.commit("setIsShare", 1 == +o.query.isShare), s.store.commit("setInviteCode", o.query.inviteCode || "");
    const t = function(e) {
      const {
        userId: o,
        scene: r
      } = e.query;
      if (o) return o;
      if (r) {
        const e = decodeURIComponent(r);
        return s.store.commit("setIsShare", !0), e.split("=")[1]
      }
      if ([1187, 1007, 1008, 1010].includes(e.scene)) {
        const e = u.storage.get(i.CACHE_KEYS.VISITOR_INFO) || "";
        if (e) return s.store.commit("setIsShare", !0), e
      }
    }(o);
    if (!isNaN(t)) {
      s.store.commit("setPageLoading", !0), await s.store.dispatch("_fetchShowInfo", t), s.store.commit("setStatusBarHeight");
      if (u.storage.get(i.TOKEN_STR) || s.store.state.isShare) console.log("展示端尝试不调用该接口：/user/getCurrentLogin");
      else {
        const o = await new Promise((s => {
          e.index.login({
            complete: e => s(e.code || "")
          })
        }));
        try {
          const {
            data: e
          } = await r.loginByWechat({
            code: o
          });
          if (!e) return;
          e.userBaseInfo && e.token ? (s.store.commit("setUserInfo", e.userBaseInfo), u.storage.set(i.TOKEN_STR, e.token)) : console.log("登录数据格式错误", e)
        } catch (e) {
          console.log("微信登录失败", e)
        }
      }
      console.log("展示端尝试不调用该接口：/member/getCurrentLogin")
    }!async function() {
      await n.waitForUserInfo();
      const i = e.index.getEnterOptionsSync();
      [1010, 1007, 1008].includes(i.scene) && s.store.commit("setIsShare", !0)
    }()
  })), e.onHide((() => {
    console.log("App Hide")
  })), () => {})
});
var c = e._export_sfc(l, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/App.vue"]
]);
const p = () => "./components/sg-image/index.js";

function m() {
  const i = e.createSSRApp(c);
  return i.use(s.store), i.use(t.uviewPlus), i.component("sg-image", p), {
    app: i
  }
}
m().app.mount("#app"), exports.createApp = m;