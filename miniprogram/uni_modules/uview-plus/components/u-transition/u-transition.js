var i = require("../../../../common/vendor.js"),
  e = require("./props.js"),
  s = require("../../libs/mixin/mpMixin.js"),
  r = require("../../libs/mixin/mixin.js"),
  o = require("./transition.js");
require("../../libs/config/props.js"), require("../../libs/config/config.js"), require("../../libs/config/props/checkbox.js"), require("../../libs/config/props/checkboxGroup.js"), require("../../libs/config/props/icon.js"), require("../../libs/config/props/line.js"), require("../../libs/config/props/link.js"), require("../../libs/config/props/loadingIcon.js"), require("../../libs/config/props/loadingPage.js"), require("../../libs/config/props/loadmore.js"), require("../../libs/config/props/modal.js"), require("../../libs/config/props/overlay.js"), require("../../libs/config/props/popup.js"), require("../../libs/config/props/statusBar.js"), require("../../libs/config/props/steps.js"), require("../../libs/config/props/stepsItem.js"), require("../../libs/config/props/subsection.js"), require("../../libs/config/props/text.js"), require("../../libs/config/props/transition.js");
const n = {
  name: "u-transition",
  data: () => ({
    inited: !1,
    viewStyle: {},
    status: "",
    transitionEnded: !1,
    display: !1,
    classes: ""
  }),
  emits: ["click", "beforeEnter", "enter", "afterEnter", "beforeLeave", "leave", "afterLeave"],
  computed: {
    mergeStyle() {
      const {
        viewStyle: e,
        customStyle: s
      } = this;
      return {
        transitionDuration: `${this.duration}ms`,
        transitionTimingFunction: this.timingFunction,
        ...i.index.$u.addStyle(s),
        ...e
      }
    }
  },
  mixins: [s.mpMixin, r.mixin, o.transition, e.props],
  watch: {
    show: {
      handler(i) {
        i ? this.vueEnter() : this.vueLeave()
      },
      immediate: !0
    }
  }
};
var t = i._export_sfc(n, [
  ["render", function(e, s, r, o, n, t) {
    return i.e({
      a: n.inited
    }, n.inited ? {
      b: i.o(((...i) => e.clickHandler && e.clickHandler(...i))),
      c: i.n(n.classes),
      d: i.s(t.mergeStyle),
      e: i.o(((...i) => e.noop && e.noop(...i)))
    } : {})
  }],
  ["__scopeId", "data-v-5d1ac858"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/uni_modules/uview-plus/components/u-transition/u-transition.vue"]
]);
wx.createComponent(t);