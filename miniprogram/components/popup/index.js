var e = require("../../common/vendor.js");
const t = e.defineComponent({
  __name: "index",
  props: {
    type: {
      type: String,
      required: !1,
      default: "bottom"
    },
    visible: {
      type: Boolean,
      required: !0,
      default: !1
    },
    clickMaskClose: {
      type: Boolean,
      required: !0,
      default: !0
    },
    zIndex: {
      type: Number,
      required: !0,
      default: 99999
    },
    maskStyles: {
      type: null,
      required: !0,
      default: {}
    }
  },
  emits: ["update:visible", "close"],
  setup(t, {
    emit: o
  }) {
    const n = t;
    let s;
    const u = e.computed$1((() => ({
        zIndex: n.zIndex
      }))),
      i = e.computed$1((() => ({
        zIndex: n.zIndex - 1,
        ...n.maskStyles
      }))),
      l = e.ref(!1),
      r = () => {
        n.clickMaskClose && d()
      },
      d = () => {
        o("update:visible", !1), o("close"), s = setTimeout((() => {
          l.value = !1, clearTimeout(s), s = null
        }), 300)
      };

    function a() {}
    e.watch((() => n.visible), ((e, t) => {
      e ? l.value = e : void 0 !== t ? d() : l.value = !1
    }), {
      immediate: !0
    });
    const c = e.computed$1((() => `slide-${n.type}__${n.visible?"enter":"leave"}`));
    return (t, o) => e.e({
      a: l.value
    }, l.value ? {
      b: e.o(r),
      c: e.o(a),
      d: e.s(e.unref(i)),
      e: e.n(n.type),
      f: e.s(e.unref(u)),
      g: e.n(e.unref(c))
    } : {})
  }
});
var o = e._export_sfc(t, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/popup/index.vue"]
]);
wx.createComponent(o);