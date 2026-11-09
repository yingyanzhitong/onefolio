var e = require("../../common/vendor.js");
const o = e.defineComponent({
  __name: "index",
  props: {
    inputType: {
      type: String,
      required: !1,
      default: "text"
    },
    placeholder: {
      type: String,
      required: !1,
      default: ""
    },
    modelValue: {
      type: String,
      required: !0,
      default: ""
    },
    disabeld: {
      type: Boolean,
      required: !1,
      default: !1
    },
    styles: {
      type: null,
      required: !1
    },
    maxLen: {
      type: Number,
      required: !1,
      default: 100
    },
    focus: {
      type: Boolean,
      required: !1,
      default: !1
    },
    adjustPosition: {
      type: Boolean,
      required: !1,
      default: !0
    },
    cursorSpacing: {
      type: Number,
      required: !1,
      default: 0
    }
  },
  emits: ["update:modelValue", "confirm", "click", "focus", "blur"],
  setup(o, {
    emit: t
  }) {
    const u = o,
      r = e => {
        "number" !== u.inputType ? t("update:modelValue", e.detail.value) : setTimeout((() => {
          const o = e.target.value.replace(/\D/g, "");
          e.target.value = o, t("update:modelValue", o)
        }), 0)
      };
    return (a, l) => e.e({
      a: "password" === u.inputType
    }, "password" === u.inputType ? {
      b: o.modelValue,
      c: o.focus,
      d: u.placeholder,
      e: e.o(r),
      f: o.maxLen,
      g: o.adjustPosition,
      h: o.cursorSpacing,
      i: e.o((e => t("focus", e))),
      j: e.o((e => t("blur", e)))
    } : {
      k: o.focus,
      l: o.modelValue,
      m: u.inputType,
      n: u.placeholder,
      o: e.o(r),
      p: e.o((e => t("confirm"))),
      q: e.o((e => t("confirm"))),
      r: u.disabeld,
      s: o.maxLen,
      t: o.adjustPosition,
      v: o.cursorSpacing,
      w: e.o((e => t("focus", e))),
      x: e.o((e => t("blur", e)))
    }, {
      y: e.o((e => t("click"))),
      z: e.s(u.styles)
    })
  }
});
var t = e._export_sfc(o, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/m-input/index.vue"]
]);
wx.createComponent(t);