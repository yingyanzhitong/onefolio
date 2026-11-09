var e = require("../../common/vendor.js");
if (!Array) {
  e.resolveComponent("sg-image")()
}
const o = e.defineComponent({
  __name: "item",
  props: {
    info: {
      type: null,
      required: !0
    }
  },
  setup(o) {
    const n = o,
      i = e.computed$1((() => function(e) {
        const o = e.find((e => 1 === e.isCover)),
          n = e.find((e => 0 === e.isCover));
        return (null == o ? void 0 : o.url) || (null == n ? void 0 : n.url) || ""
      }(n.info.servicePackagePics)));

    function r() {
      e.index.navigateTo({
        url: `/pages/sub-index/combo-detail/index?id=${n.info.id}`
      })
    }
    return (n, t) => e.e({
      a: e.p({
        mode: "aspectFill",
        src: e.unref(i),
        styles: {
          height: "108rpx",
          width: "108rpx",
          borderRadius: "8rpx"
        },
        suffix: "?imageView2/1/w/200/q/75"
      }),
      b: e.t(o.info.name),
      c: 1 === Number(o.info.isOpen)
    }, (Number(o.info.isOpen), {}), {
      d: o.info.amount
    }, (o.info.amount, {}), {
      e: e.t(o.info.amount || "价格面议"),
      f: e.o(r)
    })
  }
});
var n = e._export_sfc(o, [
  ["__scopeId", "data-v-65411704"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/combo/item.vue"]
]);
wx.createComponent(n);