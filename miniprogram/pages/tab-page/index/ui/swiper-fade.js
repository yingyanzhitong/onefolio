var e = require("../../../../common/vendor.js");
if (!Array) {
  e.resolveComponent("sg-image")()
}
const t = e.defineComponent({
  __name: "swiper-fade",
  props: {
    list: {
      type: null,
      required: !0
    }
  },
  setup(t) {
    const a = t,
      n = e.ref(0),
      r = e.ref(-1);
    let l;
    const o = e.index.createAnimation({
        timingFunction: "ease"
      }),
      s = e.ref(null);
    return e.onMounted((() => {
      o.opacity(0).step({
        duration: 1e3,
        delay: 0
      }), s.value = o.export(), l = setInterval((() => {
        r.value = n.value, n.value = (n.value + 1) % a.list.length
      }), 3e3)
    })), e.onBeforeUnmount((() => {
      l && clearInterval(l), l = null
    })), (a, l) => ({
      a: e.f(t.list, ((t, a, l) => ({
        a: "3b6756f2-0-" + l,
        b: e.p({
          src: t,
          mode: "aspectFill",
          suffix: "?imageMogr2/thumbnail/1400x10000>/format/webp",
          styles: {
            width: "100%",
            height: "100%"
          }
        }),
        c: a,
        d: e.n({
          leave: a === r.value,
          current: a === n.value
        }),
        e: a === r.value ? s.value : null
      })))
    })
  }
});
var a = e._export_sfc(t, [
  ["__scopeId", "data-v-3b6756f2"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/tab-page/index/ui/swiper-fade.vue"]
]);
wx.createComponent(a);