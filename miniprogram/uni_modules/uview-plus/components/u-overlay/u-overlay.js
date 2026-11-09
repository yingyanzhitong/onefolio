var i = require("../../../../common/vendor.js"),
  e = require("./props.js"),
  s = require("../../libs/mixin/mpMixin.js"),
  r = require("../../libs/mixin/mixin.js");
require("../../libs/config/props.js"), require("../../libs/config/config.js"), require("../../libs/config/props/checkbox.js"), require("../../libs/config/props/checkboxGroup.js"), require("../../libs/config/props/icon.js"), require("../../libs/config/props/line.js"), require("../../libs/config/props/link.js"), require("../../libs/config/props/loadingIcon.js"), require("../../libs/config/props/loadingPage.js"), require("../../libs/config/props/loadmore.js"), require("../../libs/config/props/modal.js"), require("../../libs/config/props/overlay.js"), require("../../libs/config/props/popup.js"), require("../../libs/config/props/statusBar.js"), require("../../libs/config/props/steps.js"), require("../../libs/config/props/stepsItem.js"), require("../../libs/config/props/subsection.js"), require("../../libs/config/props/text.js"), require("../../libs/config/props/transition.js");
const o = {
  name: "u-overlay",
  mixins: [s.mpMixin, r.mixin, e.props],
  computed: {
    overlayStyle() {
      const e = {
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: this.zIndex,
        bottom: 0,
        "background-color": `rgba(0, 0, 0, ${this.opacity})`
      };
      return i.index.$u.deepMerge(e, i.index.$u.addStyle(this.customStyle))
    }
  },
  emits: ["click"],
  methods: {
    clickHandler() {
      this.$emit("click")
    }
  }
};
if (!Array) {
  i.resolveComponent("u-transition")()
}
Math;
var n = i._export_sfc(o, [
  ["render", function(e, s, r, o, n, p) {
    return {
      a: i.o(p.clickHandler),
      b: i.p({
        show: e.show,
        "custom-class": "u-overlay",
        duration: e.duration,
        "custom-style": p.overlayStyle
      })
    }
  }],
  ["__scopeId", "data-v-292a19ea"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/uni_modules/uview-plus/components/u-overlay/u-overlay.vue"]
]);
wx.createComponent(n);