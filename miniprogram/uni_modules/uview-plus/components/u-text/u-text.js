var e = require("../../../../common/vendor.js"),
  i = require("./value.js"),
  s = require("../../libs/mixin/mpMixin.js"),
  o = require("../../libs/mixin/mixin.js"),
  n = require("../../libs/mixin/button.js"),
  r = require("../../libs/mixin/openType.js"),
  t = require("./props.js");
require("../../libs/config/props.js"), require("../../libs/config/config.js"), require("../../libs/config/props/checkbox.js"), require("../../libs/config/props/checkboxGroup.js"), require("../../libs/config/props/icon.js"), require("../../libs/config/props/line.js"), require("../../libs/config/props/link.js"), require("../../libs/config/props/loadingIcon.js"), require("../../libs/config/props/loadingPage.js"), require("../../libs/config/props/loadmore.js"), require("../../libs/config/props/modal.js"), require("../../libs/config/props/overlay.js"), require("../../libs/config/props/popup.js"), require("../../libs/config/props/statusBar.js"), require("../../libs/config/props/steps.js"), require("../../libs/config/props/stepsItem.js"), require("../../libs/config/props/subsection.js"), require("../../libs/config/props/text.js"), require("../../libs/config/props/transition.js");
const l = {
  name: "u--text",
  mixins: [s.mpMixin, o.mixin, i.value, n.button, r.openType, t.props],
  emits: ["click"],
  computed: {
    valueStyle() {
      const i = {
        textDecoration: this.decoration,
        fontWeight: this.bold ? "bold" : "normal",
        wordWrap: this.wordWrap,
        fontSize: e.index.$u.addUnit(this.size)
      };
      return !this.type && (i.color = this.color), this.isNvue && this.lines && (i.lines = this.lines), this.lineHeight && (i.lineHeight = e.index.$u.addUnit(this.lineHeight)), !this.isNvue && this.block && (i.display = "block"), e.index.$u.deepMerge(i, e.index.$u.addStyle(this.customStyle))
    },
    isNvue: () => !1,
    isMp() {
      let e = !1;
      return e = !0, true
    }
  },
  data: () => ({}),
  methods: {
    clickHandler() {
      this.call && "phone" === this.mode && e.index.makePhoneCall({
        phoneNumber: this.text
      }), this.$emit("click")
    }
  }
};
if (!Array) {
  (e.resolveComponent("u-icon") + e.resolveComponent("u-link"))()
}
Math || ((() => "../u-icon/u-icon.js") + (() => "../u-link/u-link.js"))();
var p = e._export_sfc(l, [
  ["render", function(i, s, o, n, r, t) {
    return e.e({
      a: i.show
    }, i.show ? e.e({
      b: "price" === i.mode
    }, "price" === i.mode ? {
      c: e.n(i.type && `u-text__value--${i.type}`),
      d: e.s(t.valueStyle)
    } : {}, {
      e: i.prefixIcon
    }, i.prefixIcon ? {
      f: e.p({
        name: i.prefixIcon,
        customStyle: i.$u.addStyle(i.iconStyle)
      })
    } : {}, {
      g: "link" === i.mode
    }, "link" === i.mode ? {
      h: e.p({
        text: i.value,
        href: i.href,
        underLine: !0
      })
    } : i.openType && t.isMp ? {
      j: e.t(i.value),
      k: e.s(t.valueStyle),
      l: i.index,
      m: i.openType,
      n: e.o(((...e) => i.onGetUserInfo && i.onGetUserInfo(...e))),
      o: e.o(((...e) => i.onContact && i.onContact(...e))),
      p: e.o(((...e) => i.onGetPhoneNumber && i.onGetPhoneNumber(...e))),
      q: e.o(((...e) => i.onError && i.onError(...e))),
      r: e.o(((...e) => i.onLaunchApp && i.onLaunchApp(...e))),
      s: e.o(((...e) => i.onOpenSetting && i.onOpenSetting(...e))),
      t: i.lang,
      v: i.sessionFrom,
      w: i.sendMessageTitle,
      x: i.sendMessagePath,
      y: i.sendMessageImg,
      z: i.showMessageCard,
      A: i.appParameter
    } : {
      B: e.t(i.value),
      C: e.s(t.valueStyle),
      D: e.n(i.type && `u-text__value--${i.type}`),
      E: e.n(i.lines && `u-line-${i.lines}`)
    }, {
      i: i.openType && t.isMp,
      F: i.suffixIcon
    }, i.suffixIcon ? {
      G: e.p({
        name: i.suffixIcon,
        customStyle: i.$u.addStyle(i.iconStyle)
      })
    } : {}, {
      H: i.margin,
      I: "left" === i.align ? "flex-start" : "center" === i.align ? "center" : "flex-end",
      J: e.o(((...e) => t.clickHandler && t.clickHandler(...e)))
    }) : {})
  }],
  ["__scopeId", "data-v-7ac1a858"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/uni_modules/uview-plus/components/u-text/u-text.vue"]
]);
wx.createComponent(p);