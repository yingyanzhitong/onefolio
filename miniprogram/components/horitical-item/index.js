var e = require("../../common/vendor.js");
const t = e.defineComponent({
  __name: "index",
  props: {
    title: {
      type: String,
      required: !1
    },
    placeholder: {
      type: String,
      required: !1
    },
    modelValue: {
      type: String,
      required: !1
    },
    bordered: {
      type: Boolean,
      required: !1
    },
    disabled: {
      type: Boolean,
      required: !1
    },
    required: {
      type: Boolean,
      required: !1
    },
    hideArrow: {
      type: Boolean,
      required: !1
    },
    hideInput: {
      type: Boolean,
      required: !1
    },
    align: {
      type: String,
      required: !1,
      default: "right"
    },
    type: {
      type: String,
      required: !1,
      default: "text"
    },
    maxLength: {
      type: Number,
      required: !1,
      default: -1
    },
    icon: {
      type: String,
      required: !1
    },
    nowidth: {
      type: Boolean,
      required: !1
    },
    color: {
      type: String,
      required: !1,
      default: ""
    },
    endtime: {
      type: String,
      required: !1
    },
    customClass: {
      type: String,
      required: !1
    }
  },
  emits: ["update:modelValue", "click"],
  setup(t, {
    emit: r
  }) {
    const i = t,
      {
        introduce: o
      } = e.useSlots(),
      d = e.ref(!1),
      n = e => {
        r("update:modelValue", e.detail.value)
      },
      u = e.computed$1((() => !!o));

    function l() {
      u.value && (d.value = !d.value), r("click")
    }
    return (r, o) => e.e({
      a: t.title
    }, t.title ? e.e({
      b: t.icon
    }, t.icon ? {
      c: t.icon
    } : {}, {
      d: e.t(i.title),
      e: i.endtime
    }, i.endtime ? {
      f: e.t(t.endtime)
    } : {}, {
      g: t.required ? 1 : ""
    }) : {}, {
      h: !r.$slots.right && !t.hideInput
    }, r.$slots.right || t.hideInput ? {} : {
      i: t.type,
      j: i.placeholder,
      k: i.disabled,
      l: i.modelValue,
      m: e.o(n),
      n: i.align,
      o: t.nowidth ? "auto" : "492rpx",
      p: i.color,
      q: i.maxLength
    }, {
      r: !t.hideArrow
    }, t.hideArrow ? {} : {
      s: d.value ? 1 : ""
    }, {
      t: e.o(l),
      v: e.unref(u) && d.value
    }, (e.unref(u) && d.value, {}), {
      w: e.n(`horitical-wrap ${t.customClass||""}`),
      x: e.n({
        "has-border": i.bordered
      })
    })
  }
});
var r = e._export_sfc(t, [
  ["__scopeId", "data-v-e47e2d10"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/horitical-item/index.vue"]
]);
wx.createComponent(r);