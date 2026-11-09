var e = require("../../common/vendor.js");
const t = e.defineComponent({
  __name: "index",
  props: {
    title: {
      type: String,
      required: !0
    },
    empty: {
      type: Boolean,
      required: !0
    },
    emptyTitle: {
      type: String,
      required: !0
    },
    emptyIntro: {
      type: String,
      required: !0
    }
  },
  emits: ["clickEdit", "clickEmpty"],
  setup(t, {
    emit: i
  }) {
    const r = t;
    return (t, o) => e.e({
      a: e.t(r.title),
      b: !r.empty
    }, r.empty ? {} : {
      c: e.o((e => i("clickEdit")))
    }, {
      d: r.empty
    }, r.empty ? {
      e: e.t(r.emptyTitle),
      f: e.t(r.emptyIntro),
      g: e.o((e => i("clickEmpty")))
    } : {})
  }
});
var i = e._export_sfc(t, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/module-info/index.vue"]
]);
wx.createComponent(i);