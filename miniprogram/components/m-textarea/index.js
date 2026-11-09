var e = require("../../common/vendor.js");
const t = e.defineComponent({
  __name: "index",
  props: {
    limit: {
      type: Number,
      required: !0
    },
    modelValue: {
      type: String,
      required: !0
    },
    placeholder: {
      type: String,
      required: !0
    },
    align: {
      type: String,
      required: !1,
      default: "left"
    }
  },
  emits: ["update:modelValue", "change"],
  setup(t, {
    emit: r
  }) {
    const a = t,
      o = e => {
        r("update:modelValue", e.detail.value)
      };
    return (t, r) => ({
      a: a.placeholder,
      b: a.modelValue,
      c: e.o(o),
      d: a.limit,
      e: a.align,
      f: e.t(a.modelValue.length),
      g: e.t(a.limit)
    })
  }
});
var r = e._export_sfc(t, [
  ["__scopeId", "data-v-419e16a6"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/m-textarea/index.vue"]
]);
wx.createComponent(r);