var e = require("../../../../common/vendor.js"),
  i = require("./props.js"),
  s = require("../../libs/mixin/mpMixin.js"),
  o = require("../../libs/mixin/mixin.js");
require("../../libs/config/config.js"), require("../../libs/config/props/icon.js"), require("../../libs/config/props/link.js"), require("../../libs/config/props/loadingIcon.js");
const r = {
  name: "u-safe-bottom",
  mixins: [s.mpMixin, o.mixin, i.props],
  data: () => ({
    safeAreaBottomHeight: 0,
    isNvue: !1
  }),
  computed: {
    style() {
      return e.index.$u.deepMerge({}, e.index.$u.addStyle(this.customStyle))
    }
  },
  mounted() {}
};
var n = e._export_sfc(r, [
  ["render", function(i, s, o, r, n, t) {
    return {
      a: e.s(t.style),
      b: e.n(!n.isNvue && "u-safe-area-inset-bottom")
    }
  }],
  ["__scopeId", "data-v-c3c82340"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/uni_modules/uview-plus/components/u-safe-bottom/u-safe-bottom.vue"]
]);
wx.createComponent(n);