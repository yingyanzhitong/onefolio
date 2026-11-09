var e = require("./props.js"),
  i = require("../../libs/mixin/mpMixin.js"),
  s = require("../../libs/mixin/mixin.js"),
  r = require("../../../../common/vendor.js");
require("../../libs/config/props.js"), require("../../libs/config/config.js"), require("../../libs/config/props/checkbox.js"), require("../../libs/config/props/checkboxGroup.js"), require("../../libs/config/props/icon.js"), require("../../libs/config/props/line.js"), require("../../libs/config/props/link.js"), require("../../libs/config/props/loadingIcon.js"), require("../../libs/config/props/loadingPage.js"), require("../../libs/config/props/loadmore.js"), require("../../libs/config/props/modal.js"), require("../../libs/config/props/overlay.js"), require("../../libs/config/props/popup.js"), require("../../libs/config/props/statusBar.js"), require("../../libs/config/props/steps.js"), require("../../libs/config/props/stepsItem.js"), require("../../libs/config/props/subsection.js"), require("../../libs/config/props/text.js"), require("../../libs/config/props/transition.js");
const o = {
  name: "u-checkbox-group",
  mixins: [i.mpMixin, s.mixin, e.props],
  computed: {
    parentData() {
      return [this.modelValue, this.disabled, this.inactiveColor, this.activeColor, this.size, this.labelDisabled, this.shape, this.iconSize, this.borderBottom, this.placement]
    },
    bemClass() {
      return this.bem("checkbox-group", ["placement"])
    }
  },
  watch: {
    parentData: {
      handler() {
        this.children.length && this.children.map((e => {
          "function" == typeof e.init && e.init()
        }))
      },
      deep: !0
    }
  },
  data: () => ({}),
  created() {
    this.children = []
  },
  emits: ["update:modelValue", "change"],
  methods: {
    unCheckedOther(e) {
      const i = [];
      this.children.map((e => {
        e.isChecked && i.push(e.name)
      })), this.$emit("change", i), this.$emit("update:modelValue", i)
    }
  }
};
var n = r._export_sfc(o, [
  ["render", function(e, i, s, o, n, p) {
    return {
      a: r.n(p.bemClass)
    }
  }],
  ["__scopeId", "data-v-85400b50"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/uni_modules/uview-plus/components/u-checkbox-group/u-checkbox-group.vue"]
]);
wx.createComponent(n);