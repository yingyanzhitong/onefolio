var e = require("../../../../common/vendor.js"),
  i = require("./props.js");
const t = {
  name: "u-line",
  mixins: [e.index.$u.mpMixin, e.index.$u.mixin, i.props],
  computed: {
    lineStyle() {
      const i = {};
      return i.margin = this.margin, "row" === this.direction ? (i.borderBottomWidth = "1px", i.borderBottomStyle = this.dashed ? "dashed" : "solid", i.width = e.index.$u.addUnit(this.length), this.hairline && (i.transform = "scaleY(0.5)")) : (i.borderLeftWidth = "1px", i.borderLeftStyle = this.dashed ? "dashed" : "solid", i.height = e.index.$u.addUnit(this.length), this.hairline && (i.transform = "scaleX(0.5)")), i.borderColor = this.color, e.index.$u.deepMerge(i, e.index.$u.addStyle(this.customStyle))
    }
  }
};
var r = e._export_sfc(t, [
  ["render", function(i, t, r, n, s, o) {
    return {
      a: e.s(o.lineStyle)
    }
  }],
  ["__scopeId", "data-v-1cfb8b10"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/uni_modules/uview-plus/components/u-line/u-line.vue"]
]);
wx.createComponent(r);