var e = require("../../../common/vendor.js"),
  t = require("../../../store/index.js"),
  r = require("../../../service/work.js"),
  o = require("../../../hook/useVideo.js");
if (require("../../../service/user.js"), require("../../../utils/constant.js"), require("../../../utils/storage.js"), require("../../../service/request.js"), require("../../../utils/toast.js"), require("../../../service/params-factory.js"), require("../../../utils/common.js"), require("../../../utils/format.js"), require("../../../service/createXcx.js"), require("../../../utils/mUtils.js"), require("../../../service/navigator.js"), !Array) {
  e.resolveComponent("sg-image")()
}
Math || (s + u + a + i)();
const s = () => "../../../components/m-header/index.js",
  i = () => "../../../components/tabbar/index.js",
  a = () => "../../../components/contact/index.js",
  u = () => "../../../components/home-video-section/index.js",
  n = e.defineComponent({
    __name: "module10",
    setup(s) {
      const {
        init: i
      } = o.useVideo({
        videoId: "coverVideo"
      }), a = e.ref([]), u = e.ref(0), n = e.ref(0), l = e.ref([]), d = e.computed$1((() => e.index.upx2px(10))), c = e.computed$1((() => e.index.upx2px(10))), v = e.computed$1((() => d.value + c.value));
      e.computed$1((() => {
        const r = e.index.upx2px(100);
        return `calc(100vh - ${t.store.state.headerHeightPx+r+t.store.state.safeBottom}px)`
      }));
      const m = e.computed$1((() => Math.min(a.value.length, 5))),
        f = e.computed$1((() => ({
          width: m.value * d.value + Math.max(m.value - 1, 0) * c.value + "px"
        }))),
        h = e.computed$1((() => ({
          transform: `translateX(-${n.value*v.value}px)`
        }))),
        p = e.computed$1((() => {
          var e, r, o;
          return 2 === t.store.state.indexCoverShowType && (null == (o = null == (r = null == (e = t.store.state.showInfo) ? void 0 : e.homeCoverVideoVo) ? void 0 : r.homeVideoV2) ? void 0 : o.url)
        }));

      function x(e) {
        const t = e.detail.current;
        ! function(e, t) {
          const r = a.value.length,
            o = Math.max(r - 5, 0);
          if (r <= 5) return void(n.value = 0);
          const s = n.value,
            i = s + 5 - 1;
          if (e > t && e >= i && s < o) return void(n.value = Math.min(s + 1, o));
          if (e < t && e <= s && s > 0) return void(n.value = Math.max(s - 1, 0));
          if (e < s) return void(n.value = e);
          e > i && (n.value = Math.min(e - 5 + 1, o))
        }(t, u.value), u.value = t
      }

      function g(e) {
        return {
          width: `${d.value}px`,
          height: `${d.value}px`,
          marginRight: e === a.value.length - 1 ? 0 : `${c.value}px`
        }
      }
      e.onBeforeMount((() => {
        var e, r, o;
        j(), a.value = (null == (o = null == (r = null == (e = t.store.state.showInfo) ? void 0 : e.homeCoverVideoVo) ? void 0 : r.homeCoverInfos) ? void 0 : o.map((e => e.url))) || []
      })), e.onMounted((() => {
        p.value && i()
      }));
      const j = async () => {
        var e;
        try {
          const {
            data: o
          } = await r.fetchOpusClassify({
            userId: t.store.state.userId,
            collectionId: null == (e = t.store.getters.workFixed) ? void 0 : e.collectionId
          });
          l.value = o.filter((e => !!e.picUrl && 1 !== e.isOpen))
        } catch (e) {}
      }, w = r => {
        t.store.commit("setClassifyId", r), e.index.navigateTo({
          url: "/pages/tab-page/page-work"
        })
      };
      return (r, o) => {
        var s, i, n;
        return e.e({
          a: e.p({
            "rounded-arrow-icon": e.unref(t.store).getters.isSelf && !e.unref(t.store).state.isShare,
            "rounded-home-icon": e.unref(t.store).state.isShare && e.unref(t.store).getters.isSelf,
            "hide-back": e.unref(t.store).state.isShare,
            sty: 1
          }),
          b: e.unref(p)
        }, e.unref(p) ? {
          c: null == (i = null == (s = e.unref(t.store).state.showInfo) ? void 0 : s.homeCoverVideoVo.homeVideoV2) ? void 0 : i.url,
          d: e.o((e => w("")))
        } : {
          e: e.f(a.value, ((t, r, o) => ({
            a: "da833032-1-" + o,
            b: e.p({
              src: t,
              mode: "aspectFill",
              suffix: "?imageMogr2/thumbnail/1400x10000>/format/webp",
              styles: {
                width: "100%",
                height: "100%"
              }
            }),
            c: r
          }))),
          f: e.o(x),
          g: e.f(a.value, ((t, r, o) => ({
            a: r,
            b: e.s(g(r)),
            c: u.value === r ? 1 : ""
          }))),
          h: e.s(e.unref(h)),
          i: e.s(e.unref(f)),
          j: e.o((e => w("")))
        }, {
          k: e.t((null == (n = e.unref(t.store).getters.workFixed) ? void 0 : n.name) || "作品"),
          l: e.f(l.value, ((t, r, o) => ({
            a: "da833032-2-" + o,
            b: e.p({
              src: t.picUrl,
              mode: "aspectFill",
              suffix: "?imageView2/2/w/700/q/75",
              styles: {
                width: "100%",
                height: "440rpx"
              }
            }),
            c: e.t(t.name),
            d: t.id,
            e: e.o((e => w(t.id)), t.id)
          }))),
          m: e.unref(t.store).getters.homeVideoUrl
        }, e.unref(t.store).getters.homeVideoUrl ? {
          n: e.p({
            dark: !0,
            flush: !0
          })
        } : {}, {
          o: e.p({
            active: 0,
            className: "m-module__6-tabbar"
          })
        })
      }
    }
  });
var l = e._export_sfc(n, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/tab-page/index/module10.vue"]
]);
wx.createComponent(l);