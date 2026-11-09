var e = require("../../../../common/vendor.js"),
  i = require("./props.js"),
  t = require("../../libs/mixin/mpMixin.js"),
  a = require("../../libs/mixin/mixin.js");
require("../../libs/config/props.js"), require("../../libs/config/config.js"), require("../../libs/config/props/checkbox.js"), require("../../libs/config/props/checkboxGroup.js"), require("../../libs/config/props/icon.js"), require("../../libs/config/props/line.js"), require("../../libs/config/props/link.js"), require("../../libs/config/props/loadingIcon.js"), require("../../libs/config/props/loadingPage.js"), require("../../libs/config/props/loadmore.js"), require("../../libs/config/props/modal.js"), require("../../libs/config/props/overlay.js"), require("../../libs/config/props/popup.js"), require("../../libs/config/props/statusBar.js"), require("../../libs/config/props/steps.js"), require("../../libs/config/props/stepsItem.js"), require("../../libs/config/props/subsection.js"), require("../../libs/config/props/text.js"), require("../../libs/config/props/transition.js");
const s = {
  name: "u-checkbox",
  mixins: [t.mpMixin, a.mixin, i.props],
  data: () => ({
    isChecked: !1,
    parentData: {
      iconSize: 12,
      labelDisabled: null,
      disabled: null,
      shape: "square",
      activeColor: null,
      inactiveColor: null,
      size: 18,
      modelValue: null,
      iconColor: null,
      placement: "row",
      borderBottom: !1,
      iconPlacement: "left"
    }
  }),
  computed: {
    elDisabled() {
      return "" !== this.disabled ? this.disabled : null !== this.parentData.disabled && this.parentData.disabled
    },
    elLabelDisabled() {
      return "" !== this.labelDisabled ? this.labelDisabled : null !== this.parentData.labelDisabled && this.parentData.labelDisabled
    },
    elSize() {
      return this.size ? this.size : this.parentData.size ? this.parentData.size : 21
    },
    elIconSize() {
      return this.iconSize ? this.iconSize : this.parentData.iconSize ? this.parentData.iconSize : 12
    },
    elActiveColor() {
      return this.activeColor ? this.activeColor : this.parentData.activeColor ? this.parentData.activeColor : "#2979ff"
    },
    elInactiveColor() {
      return this.inactiveColor ? this.inactiveColor : this.parentData.inactiveColor ? this.parentData.inactiveColor : "#c8c9cc"
    },
    elLabelColor() {
      return this.labelColor ? this.labelColor : this.parentData.labelColor ? this.parentData.labelColor : "#606266"
    },
    elShape() {
      return this.shape ? this.shape : this.parentData.shape ? this.parentData.shape : "circle"
    },
    elLabelSize() {
      return e.index.$u.addUnit(this.labelSize ? this.labelSize : this.parentData.labelSize ? this.parentData.labelSize : "15")
    },
    elIconColor() {
      const e = this.iconColor ? this.iconColor : this.parentData.iconColor ? this.parentData.iconColor : "#ffffff";
      return this.elDisabled ? this.isChecked ? this.elInactiveColor : "transparent" : this.isChecked ? e : "transparent"
    },
    iconClasses() {
      let e = [];
      return e.push("u-checkbox__icon-wrap--" + this.elShape), this.elDisabled && e.push("u-checkbox__icon-wrap--disabled"), this.isChecked && this.elDisabled && e.push("u-checkbox__icon-wrap--disabled--checked"), e
    },
    iconWrapStyle() {
      const i = {};
      return i.backgroundColor = this.isChecked && !this.elDisabled ? this.elActiveColor : "#ffffff", i.borderColor = this.isChecked && !this.elDisabled ? this.elActiveColor : this.elInactiveColor, i.width = e.index.$u.addUnit(this.elSize), i.height = e.index.$u.addUnit(this.elSize), "right" === this.parentData.iconPlacement && (i.marginRight = 0), i
    },
    checkboxStyle() {
      const i = {};
      return this.parentData.borderBottom && "row" === this.parentData.placement && e.index.$u.error("检测到您将borderBottom设置为true，需要同时将u-checkbox-group的placement设置为column才有效"), this.parentData.borderBottom && "column" === this.parentData.placement && (i.paddingBottom = "8px"), e.index.$u.deepMerge(i, e.index.$u.addStyle(this.customStyle))
    }
  },
  mounted() {
    this.init()
  },
  emits: ["change"],
  methods: {
    init() {
      this.updateParentData(), this.parent || e.index.$u.error("u-checkbox必须搭配u-checkbox-group组件使用");
      const i = this.parentData.modelValue;
      this.checked ? this.isChecked = !0 : e.index.$u.test.array(i) && (this.isChecked = i.some((e => e === this.name)))
    },
    updateParentData() {
      this.getParentData("u-checkbox-group")
    },
    wrapperClickHandler(e) {
      "right" === this.parentData.iconPlacement && this.iconClickHandler(e)
    },
    iconClickHandler(e) {
      this.preventEvent(e), this.elDisabled || this.setRadioCheckedStatus()
    },
    labelClickHandler(e) {
      this.preventEvent(e), this.elLabelDisabled || this.elDisabled || this.setRadioCheckedStatus()
    },
    emitEvent() {
      this.$emit("change", this.isChecked), this.$nextTick((() => {
        e.index.$u.formValidate(this, "change")
      }))
    },
    setRadioCheckedStatus() {
      this.isChecked = !this.isChecked, this.emitEvent(), "function" == typeof this.parent.unCheckedOther && this.parent.unCheckedOther(this)
    }
  },
  watch: {
    checked() {
      this.isChecked = this.checked
    }
  }
};
if (!Array) {
  e.resolveComponent("u-icon")()
}
Math;
var r = e._export_sfc(s, [
  ["render", function(i, t, a, s, r, o) {
    return {
      a: e.p({
        name: "checkbox-mark",
        size: o.elIconSize,
        color: o.elIconColor
      }),
      b: e.o(((...e) => o.iconClickHandler && o.iconClickHandler(...e))),
      c: e.n(o.iconClasses),
      d: e.s(o.iconWrapStyle),
      e: e.t(i.label),
      f: e.o(((...e) => o.labelClickHandler && o.labelClickHandler(...e))),
      g: o.elDisabled ? o.elInactiveColor : o.elLabelColor,
      h: o.elLabelSize,
      i: o.elLabelSize,
      j: e.s(o.checkboxStyle),
      k: e.o(((...e) => o.wrapperClickHandler && o.wrapperClickHandler(...e))),
      l: e.n(`u-checkbox-label--${r.parentData.iconPlacement}`),
      m: e.n(r.parentData.borderBottom && "column" === r.parentData.placement && "u-border-bottom")
    }
  }],
  ["__scopeId", "data-v-03c33898"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/uni_modules/uview-plus/components/u-checkbox/u-checkbox.vue"]
]);
wx.createComponent(r);