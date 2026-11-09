var i = require("../../../../common/vendor.js"),
  e = require("./icons.js"),
  s = require("./props.js"),
  o = require("../../libs/mixin/mpMixin.js"),
  n = require("../../libs/mixin/mixin.js");
require("../../libs/config/props.js"), require("../../libs/config/config.js"), require("../../libs/config/props/checkbox.js"), require("../../libs/config/props/checkboxGroup.js"), require("../../libs/config/props/icon.js"), require("../../libs/config/props/line.js"), require("../../libs/config/props/link.js"), require("../../libs/config/props/loadingIcon.js"), require("../../libs/config/props/loadingPage.js"), require("../../libs/config/props/loadmore.js"), require("../../libs/config/props/modal.js"), require("../../libs/config/props/overlay.js"), require("../../libs/config/props/popup.js"), require("../../libs/config/props/statusBar.js"), require("../../libs/config/props/steps.js"), require("../../libs/config/props/stepsItem.js"), require("../../libs/config/props/subsection.js"), require("../../libs/config/props/text.js"), require("../../libs/config/props/transition.js");
const r = {
  name: "u-icon",
  data: () => ({}),
  emits: ["click"],
  mixins: [o.mpMixin, n.mixin, s.props],
  computed: {
    uClasses() {
      let e = [];
      return e.push(this.customPrefix + "-" + this.name), this.color && i.index.$u.config.type.includes(this.color) && e.push("u-icon__icon--" + this.color), e
    },
    iconStyle() {
      let e = {};
      return e = {
        fontSize: i.index.$u.addUnit(this.size),
        lineHeight: i.index.$u.addUnit(this.size),
        fontWeight: this.bold ? "bold" : "normal",
        top: i.index.$u.addUnit(this.top)
      }, this.color && !i.index.$u.config.type.includes(this.color) && (e.color = this.color), e
    },
    isImg() {
      return -1 !== this.name.indexOf("/")
    },
    imgStyle() {
      let e = {};
      return e.width = this.width ? i.index.$u.addUnit(this.width) : i.index.$u.addUnit(this.size), e.height = this.height ? i.index.$u.addUnit(this.height) : i.index.$u.addUnit(this.size), e
    },
    icon() {
      return e.icons["uicon-" + this.name] || this.name
    }
  },
  methods: {
    clickHandler(i) {
      this.$emit("click", this.index), this.stop && this.preventEvent(i)
    }
  }
};
var t = i._export_sfc(r, [
  ["render", function(e, s, o, n, r, t) {
    return i.e({
      a: t.isImg
    }, t.isImg ? {
      b: e.name,
      c: e.imgMode,
      d: i.s(t.imgStyle),
      e: i.s(e.$u.addStyle(e.customStyle))
    } : {
      f: i.t(t.icon),
      g: i.n(t.uClasses),
      h: i.s(t.iconStyle),
      i: i.s(e.$u.addStyle(e.customStyle)),
      j: e.hoverClass
    }, {
      k: "" !== e.label
    }, "" !== e.label ? {
      l: i.t(e.label),
      m: e.labelColor,
      n: e.$u.addUnit(e.labelSize),
      o: "right" == e.labelPos ? e.$u.addUnit(e.space) : 0,
      p: "bottom" == e.labelPos ? e.$u.addUnit(e.space) : 0,
      q: "left" == e.labelPos ? e.$u.addUnit(e.space) : 0,
      r: "top" == e.labelPos ? e.$u.addUnit(e.space) : 0
    } : {}, {
      s: i.o(((...i) => t.clickHandler && t.clickHandler(...i))),
      t: i.n("u-icon--" + e.labelPos)
    })
  }],
  ["__scopeId", "data-v-59a9dad8"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/uni_modules/uview-plus/components/u-icon/u-icon.vue"]
]);
wx.createComponent(t);