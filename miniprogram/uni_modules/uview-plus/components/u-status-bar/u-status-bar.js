var s = require("../../../../common/vendor.js"),
  i = require("./props.js"),
  e = require("../../libs/mixin/mpMixin.js"),
  r = require("../../libs/mixin/mixin.js");
require("../../libs/config/props.js"), require("../../libs/config/config.js"), require("../../libs/config/props/checkbox.js"), require("../../libs/config/props/checkboxGroup.js"), require("../../libs/config/props/icon.js"), require("../../libs/config/props/line.js"), require("../../libs/config/props/link.js"), require("../../libs/config/props/loadingIcon.js"), require("../../libs/config/props/loadingPage.js"), require("../../libs/config/props/loadmore.js"), require("../../libs/config/props/modal.js"), require("../../libs/config/props/overlay.js"), require("../../libs/config/props/popup.js"), require("../../libs/config/props/statusBar.js"), require("../../libs/config/props/steps.js"), require("../../libs/config/props/stepsItem.js"), require("../../libs/config/props/subsection.js"), require("../../libs/config/props/text.js"), require("../../libs/config/props/transition.js");
const o = {
  name: "u-status-bar",
  mixins: [e.mpMixin, r.mixin, i.props],
  data: () => ({}),
  computed: {
    style() {
      const i = {};
      return i.height = s.index.$u.addUnit(s.index.$u.sys().statusBarHeight, "px"), i.backgroundColor = this.bgColor, s.index.$u.deepMerge(i, s.index.$u.addStyle(this.customStyle))
    }
  }
};
var n = s._export_sfc(o, [
  ["render", function(i, e, r, o, n, p) {
    return {
      a: s.s(p.style)
    }
  }],
  ["__scopeId", "data-v-92cedd90"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/uni_modules/uview-plus/components/u-status-bar/u-status-bar.vue"]
]);
wx.createComponent(n);