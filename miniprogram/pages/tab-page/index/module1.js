var e = require("../../../common/vendor.js"),
  r = require("../../../store/index.js"),
  o = require("../../../hook/useVideo.js");
if (require("../../../service/user.js"), require("../../../utils/constant.js"), require("../../../utils/storage.js"), require("../../../service/request.js"), require("../../../utils/toast.js"), require("../../../service/params-factory.js"), require("../../../utils/common.js"), require("../../../utils/format.js"), require("../../../service/createXcx.js"), require("../../../service/work.js"), require("../../../utils/mUtils.js"), require("../../../service/navigator.js"), !Array) {
  e.resolveComponent("sg-image")()
}
Math || (s + t)();
const s = () => "../../../components/m-header/index.js",
  t = () => "../../../components/tabbar/index.js",
  i = e.defineComponent({
    __name: "module1",
    setup(s) {
      const {
        init: t
      } = o.useVideo({
        videoId: "coverVideo"
      }), i = e.ref([]), u = e.ref(""), n = e.ref(0), a = e.computed$1((() => {
        var e, o, s;
        return 2 === r.store.state.indexCoverShowType && (null == (s = null == (o = null == (e = r.store.state.showInfo) ? void 0 : e.homeCoverVideoVo) ? void 0 : o.homeVideoV2) ? void 0 : s.url)
      })), l = () => {
        u.value = n.value / (i.value.length - 1) * 382 + "rpx"
      };
      e.onBeforeMount((() => {
        var e, o, s;
        i.value = null == (s = null == (o = null == (e = r.store.state.showInfo) ? void 0 : e.homeCoverVideoVo) ? void 0 : o.homeCoverInfos) ? void 0 : s.map((e => e.url)), l()
      })), e.onMounted((() => {
        a.value && t()
      }));
      const d = e => {
          n.value = e.detail.current, l()
        },
        v = () => {
          e.index.navigateTo({
            url: "/pages/tab-page/page-work"
          })
        };
      return (o, s) => {
        var t, u, n;
        return e.e({
          a: e.p({
            "hide-back": e.unref(r.store).state.isShare,
            "rounded-arrow-icon": e.unref(r.store).getters.isSelf && !e.unref(r.store).state.isShare,
            "rounded-home-icon": e.unref(r.store).state.isShare && e.unref(r.store).getters.isSelf,
            sty: 1
          }),
          b: e.unref(a)
        }, e.unref(a) ? {
          c: null == (n = null == (u = null == (t = e.unref(r.store).state.showInfo) ? void 0 : t.homeCoverVideoVo) ? void 0 : u.homeVideoV2) ? void 0 : n.url
        } : {
          d: e.f(i.value, ((r, o, s) => ({
            a: "281474ce-1-" + s,
            b: e.p({
              src: r,
              mode: "aspectFill",
              suffix: "?imageMogr2/thumbnail/1400x10000>/format/webp"
            }),
            c: o
          }))),
          e: e.o(d)
        }, {
          f: e.o(v),
          g: e.p({
            active: 0,
            className: "m-module__6-tabbar"
          })
        })
      }
    }
  });
var u = e._export_sfc(i, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/tab-page/index/module1.vue"]
]);
wx.createComponent(u);