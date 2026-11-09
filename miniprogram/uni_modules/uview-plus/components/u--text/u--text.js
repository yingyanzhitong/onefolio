var e = require("../../../../common/vendor.js"),
  i = require("../u-text/props.js");
require("../../libs/config/props.js"), require("../../libs/config/config.js"), require("../../libs/config/props/checkbox.js"), require("../../libs/config/props/checkboxGroup.js"), require("../../libs/config/props/icon.js"), require("../../libs/config/props/line.js"), require("../../libs/config/props/link.js"), require("../../libs/config/props/loadingIcon.js"), require("../../libs/config/props/loadingPage.js"), require("../../libs/config/props/loadmore.js"), require("../../libs/config/props/modal.js"), require("../../libs/config/props/overlay.js"), require("../../libs/config/props/popup.js"), require("../../libs/config/props/statusBar.js"), require("../../libs/config/props/steps.js"), require("../../libs/config/props/stepsItem.js"), require("../../libs/config/props/subsection.js"), require("../../libs/config/props/text.js"), require("../../libs/config/props/transition.js");
const o = {
  name: "u--text",
  mixins: [e.index.$u.mpMixin, i.props, e.index.$u.mixin],
  components: {
    uvText: () => "../u-text/u-text.js"
  }
};
if (!Array) {
  e.resolveComponent("uvText")()
}
var r = e._export_sfc(o, [
  ["render", function(i, o, r, s, n, p) {
    return {
      a: e.o((e => i.$emit("click"))),
      b: e.p({
        type: i.type,
        show: i.show,
        text: i.text,
        prefixIcon: i.prefixIcon,
        suffixIcon: i.suffixIcon,
        mode: i.mode,
        href: i.href,
        format: i.format,
        call: i.call,
        openType: i.openType,
        bold: i.bold,
        block: i.block,
        lines: i.lines,
        color: i.color,
        decoration: i.decoration,
        size: i.size,
        iconStyle: i.iconStyle,
        margin: i.margin,
        lineHeight: i.lineHeight,
        align: i.align,
        wordWrap: i.wordWrap,
        customStyle: i.customStyle
      })
    }
  }],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/uni_modules/uview-plus/components/u--text/u--text.vue"]
]);
wx.createComponent(r);