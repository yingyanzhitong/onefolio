var i = require("../../../../common/vendor.js"),
  e = require("./props.js"),
  s = require("../../libs/mixin/mpMixin.js"),
  r = require("../../libs/mixin/mixin.js");
require("../../libs/config/props.js"), require("../../libs/config/config.js"), require("../../libs/config/props/checkbox.js"), require("../../libs/config/props/checkboxGroup.js"), require("../../libs/config/props/icon.js"), require("../../libs/config/props/line.js"), require("../../libs/config/props/link.js"), require("../../libs/config/props/loadingIcon.js"), require("../../libs/config/props/loadingPage.js"), require("../../libs/config/props/loadmore.js"), require("../../libs/config/props/modal.js"), require("../../libs/config/props/overlay.js"), require("../../libs/config/props/popup.js"), require("../../libs/config/props/statusBar.js"), require("../../libs/config/props/steps.js"), require("../../libs/config/props/stepsItem.js"), require("../../libs/config/props/subsection.js"), require("../../libs/config/props/text.js"), require("../../libs/config/props/transition.js");
const o = {
  name: "u-steps",
  mixins: [s.mpMixin, r.mixin, e.props],
  data: () => ({}),
  watch: {
    children() {
      this.updateChildData()
    },
    parentData() {
      this.updateChildData()
    }
  },
  computed: {
    parentData() {
      return [this.current, this.direction, this.activeColor, this.inactiveColor, this.activeIcon, this.inactiveIcon, this.dot]
    }
  },
  methods: {
    updateChildData() {
      this.children.map((e => {
        i.index.$u.test.func((e || {}).updateFromParent()) && e.updateFromParent()
      }))
    },
    updateFromChild() {
      this.updateChildData()
    }
  },
  created() {
    this.children = []
  }
};
var t = i._export_sfc(o, [
  ["render", function(e, s, r, o, t, n) {
    return {
      a: i.n(`u-steps--${e.direction}`)
    }
  }],
  ["__scopeId", "data-v-8f4a1750"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/uni_modules/uview-plus/components/u-steps/u-steps.vue"]
]);
wx.createComponent(t);