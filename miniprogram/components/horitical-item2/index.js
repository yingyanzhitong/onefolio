var e = require("../../common/vendor.js");
const t = e.defineComponent({
  __name: "index",
  props: {
    title: {
      type: String,
      required: !1
    },
    status: {
      type: Number,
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
    changecolor: {
      type: Boolean,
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
      u = e.ref(!1),
      d = e => {
        r("update:modelValue", e.detail.value)
      },
      a = e.computed$1((() => !!o));

    function n() {
      a.value && (u.value = !u.value), r("click")
    }
    return (r, o) => e.e({
      a: t.title
    }, t.title ? e.e({
      b: t.icon
    }, t.icon ? {
      c: t.icon
    } : {}, {
      d: e.t(i.title),
      e: 1 == i.status
    }, (i.status, {}), {
      f: 2 == i.status
    }, (i.status, {}), {
      g: 3 == i.status
    }, (i.status, {}), {
      h: t.required ? 1 : ""
    }) : {}, {
      i: !r.$slots.right && !t.hideInput
    }, r.$slots.right || t.hideInput ? {} : {
      j: t.type,
      k: i.placeholder,
      l: i.disabled,
      m: i.modelValue,
      n: e.o(d),
      o: i.align,
      p: t.changecolor ? "#999999" : "",
      q: i.maxLength
    }, {
      r: !t.hideArrow
    }, t.hideArrow ? {} : {
      s: u.value ? 1 : ""
    }, {
      t: e.o(n),
      v: e.unref(a) && u.value
    }, (e.unref(a) && u.value, {}), {
      w: i.bordered ? 1 : ""
    })
  }
});
var r = e._export_sfc(t, [
  ["__scopeId", "data-v-687c1a10"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/horitical-item2/index.vue"]
]);
wx.createComponent(r);