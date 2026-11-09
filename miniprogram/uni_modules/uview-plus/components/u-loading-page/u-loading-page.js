var i = require("./props.js"),
  o = require("../../libs/mixin/mpMixin.js"),
  e = require("../../libs/mixin/mixin.js"),
  s = require("../../../../common/vendor.js");
require("../../libs/config/props.js"), require("../../libs/config/config.js"), require("../../libs/config/props/checkbox.js"), require("../../libs/config/props/checkboxGroup.js"), require("../../libs/config/props/icon.js"), require("../../libs/config/props/line.js"), require("../../libs/config/props/link.js"), require("../../libs/config/props/loadingIcon.js"), require("../../libs/config/props/loadingPage.js"), require("../../libs/config/props/loadmore.js"), require("../../libs/config/props/modal.js"), require("../../libs/config/props/overlay.js"), require("../../libs/config/props/popup.js"), require("../../libs/config/props/statusBar.js"), require("../../libs/config/props/steps.js"), require("../../libs/config/props/stepsItem.js"), require("../../libs/config/props/subsection.js"), require("../../libs/config/props/text.js"), require("../../libs/config/props/transition.js");
const r = {
  name: "u-loading-page",
  mixins: [o.mpMixin, e.mixin, i.props],
  data: () => ({}),
  methods: {}
};
if (!Array) {
  (s.resolveComponent("u-loading-icon") + s.resolveComponent("u-transition"))()
}
Math || ((() => "../u-loading-icon/u-loading-icon.js") + (() => "../u-transition/u-transition.js"))();
var n = s._export_sfc(r, [
  ["render", function(i, o, e, r, n, p) {
    return s.e({
      a: i.image
    }, i.image ? {
      b: i.image,
      c: i.$u.addUnit(i.iconSize),
      d: i.$u.addUnit(i.iconSize)
    } : {
      e: s.p({
        mode: i.loadingMode,
        size: i.$u.addUnit(i.iconSize),
        color: i.loadingColor
      })
    }, {
      f: s.t(i.loadingText),
      g: i.$u.addUnit(i.fontSize),
      h: i.color,
      i: s.p({
        show: i.loading,
        "custom-style": {
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: i.bgColor,
          display: "flex"
        }
      })
    })
  }],
  ["__scopeId", "data-v-7f100810"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/uni_modules/uview-plus/components/u-loading-page/u-loading-page.vue"]
]);
wx.createComponent(n);