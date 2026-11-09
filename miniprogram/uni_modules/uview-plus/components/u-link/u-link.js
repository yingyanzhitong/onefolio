var e = require("../../../../common/vendor.js"),
  i = require("./props.js");
const n = {
  name: "u-link",
  mixins: [e.index.$u.mpMixin, e.index.$u.mixin, i.props],
  computed: {
    linkStyle() {
      return {
        color: this.color,
        fontSize: e.index.$u.addUnit(this.fontSize),
        lineHeight: e.index.$u.addUnit(e.index.$u.getPx(this.fontSize) + 2),
        textDecoration: this.underLine ? "underline" : "none"
      }
    }
  },
  methods: {
    openLink() {
      e.index.setClipboardData({
        data: this.href,
        success: () => {
          e.index.hideToast(), this.$nextTick((() => {
            e.index.$u.toast(this.mpTips)
          }))
        }
      }), this.$emit("click")
    }
  }
};
var t = e._export_sfc(n, [
  ["render", function(i, n, t, o, s, d) {
    return {
      a: e.t(i.text),
      b: e.o(((...e) => d.openLink && d.openLink(...e))),
      c: e.s(d.linkStyle),
      d: e.s(i.$u.addStyle(i.customStyle))
    }
  }],
  ["__scopeId", "data-v-2000a7b8"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/uni_modules/uview-plus/components/u-link/u-link.vue"]
]);
wx.createComponent(t);