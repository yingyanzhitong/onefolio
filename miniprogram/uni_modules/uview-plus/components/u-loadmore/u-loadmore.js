var o = require("../../../../common/vendor.js"),
  i = require("./props.js"),
  e = require("../../libs/mixin/mpMixin.js"),
  s = require("../../libs/mixin/mixin.js");
require("../../libs/config/props.js"), require("../../libs/config/config.js"), require("../../libs/config/props/checkbox.js"), require("../../libs/config/props/checkboxGroup.js"), require("../../libs/config/props/icon.js"), require("../../libs/config/props/line.js"), require("../../libs/config/props/link.js"), require("../../libs/config/props/loadingIcon.js"), require("../../libs/config/props/loadingPage.js"), require("../../libs/config/props/loadmore.js"), require("../../libs/config/props/modal.js"), require("../../libs/config/props/overlay.js"), require("../../libs/config/props/popup.js"), require("../../libs/config/props/statusBar.js"), require("../../libs/config/props/steps.js"), require("../../libs/config/props/stepsItem.js"), require("../../libs/config/props/subsection.js"), require("../../libs/config/props/text.js"), require("../../libs/config/props/transition.js");
const r = {
  name: "u-loadmore",
  mixins: [e.mpMixin, s.mixin, i.props],
  data: () => ({
    dotText: "●"
  }),
  computed: {
    loadTextStyle() {
      return {
        color: this.color,
        fontSize: o.index.$u.addUnit(this.fontSize),
        lineHeight: o.index.$u.addUnit(this.fontSize),
        backgroundColor: this.bgColor
      }
    },
    showText() {
      let o = "";
      return o = "loadmore" == this.status ? this.loadmoreText : "loading" == this.status ? this.loadingText : "nomore" == this.status && this.isDot ? this.dotText : this.nomoreText, o
    }
  },
  emits: ["loadmore"],
  methods: {
    loadMore() {
      "loadmore" == this.status && this.$emit("loadmore")
    }
  }
};
if (!Array) {
  (o.resolveComponent("u-line") + o.resolveComponent("u-loading-icon"))()
}
Math || ((() => "../u-line/u-line.js") + (() => "../u-loading-icon/u-loading-icon.js"))();
var n = o._export_sfc(r, [
  ["render", function(i, e, s, r, n, t) {
    return o.e({
      a: i.line
    }, i.line ? {
      b: o.p({
        length: "140rpx",
        color: i.lineColor,
        hairline: !1,
        dashed: i.dashed
      })
    } : {}, {
      c: "loading" === i.status && i.icon
    }, "loading" === i.status && i.icon ? {
      d: o.p({
        color: i.iconColor,
        size: i.iconSize,
        mode: i.loadingIcon
      })
    } : {}, {
      e: o.t(t.showText),
      f: o.s(t.loadTextStyle),
      g: o.n("nomore" == i.status && 1 == i.isDot ? "u-loadmore__content__dot-text" : "u-loadmore__content__text"),
      h: o.o(((...o) => t.loadMore && t.loadMore(...o))),
      i: o.n("loadmore" == i.status || "nomore" == i.status ? "u-more" : ""),
      j: i.line
    }, i.line ? {
      k: o.p({
        length: "140rpx",
        color: i.lineColor,
        hairline: !1,
        dashed: i.dashed
      })
    } : {}, {
      l: o.s(i.$u.addStyle(i.customStyle)),
      m: o.s({
        backgroundColor: i.bgColor,
        marginBottom: i.$u.addUnit(i.marginBottom),
        marginTop: i.$u.addUnit(i.marginTop),
        height: i.$u.addUnit(i.height)
      })
    })
  }],
  ["__scopeId", "data-v-6b739d98"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/uni_modules/uview-plus/components/u-loadmore/u-loadmore.vue"]
]);
wx.createComponent(n);