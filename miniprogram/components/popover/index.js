var e = require("../../common/vendor.js");
const o = e.defineComponent({
  __name: "index",
  props: {
    visible: {
      type: Boolean,
      required: !1
    },
    disabled: {
      type: Boolean,
      required: !1
    }
  },
  emits: ["update:visible", "disable", "click"],
  setup(o, {
    emit: i
  }) {
    const s = o,
      a = e.ref(s.visible || !1);
    e.watch((() => s.visible), (e => {
      void 0 !== e && (a.value = e)
    }));
    const t = () => {
      if (i("click"), s.disabled) return i("disable");
      a.value = !a.value
    };
    return (o, i) => e.e({
      a: a.value
    }, a.value ? {
      b: e.o(t)
    } : {}, {
      c: e.o(t),
      d: a.value
    }, a.value ? {
      e: e.o(t)
    } : {})
  }
});
var i = e._export_sfc(o, [
  ["__scopeId", "data-v-0427e5f0"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/popover/index.vue"]
]);
wx.createComponent(i);