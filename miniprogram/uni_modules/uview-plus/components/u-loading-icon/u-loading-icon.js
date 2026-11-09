var e = require("../../../../common/vendor.js"),
  i = require("./props.js"),
  o = require("../../libs/mixin/mpMixin.js"),
  r = require("../../libs/mixin/mixin.js");
require("../../libs/config/props.js"), require("../../libs/config/config.js"), require("../../libs/config/props/checkbox.js"), require("../../libs/config/props/checkboxGroup.js"), require("../../libs/config/props/icon.js"), require("../../libs/config/props/line.js"), require("../../libs/config/props/link.js"), require("../../libs/config/props/loadingIcon.js"), require("../../libs/config/props/loadingPage.js"), require("../../libs/config/props/loadmore.js"), require("../../libs/config/props/modal.js"), require("../../libs/config/props/overlay.js"), require("../../libs/config/props/popup.js"), require("../../libs/config/props/statusBar.js"), require("../../libs/config/props/steps.js"), require("../../libs/config/props/stepsItem.js"), require("../../libs/config/props/subsection.js"), require("../../libs/config/props/text.js"), require("../../libs/config/props/transition.js");
const s = {
  name: "u-loading-icon",
  mixins: [o.mpMixin, r.mixin, i.props],
  data: () => ({
    array12: Array.from({
      length: 12
    }),
    aniAngel: 360,
    webviewHide: !1,
    loading: !1
  }),
  computed: {
    otherBorderColor() {
      const i = e.index.$u.colorGradient(this.color, "#ffffff", 100)[80];
      return "circle" === this.mode ? this.inactiveColor ? this.inactiveColor : i : "transparent"
    }
  },
  watch: {
    show(e) {}
  },
  mounted() {
    this.init()
  },
  methods: {
    init() {
      setTimeout((() => {}), 20)
    },
    addEventListenerToWebview() {
      const e = getCurrentPages(),
        i = e[e.length - 1].$getAppWebview();
      i.addEventListener("hide", (() => {
        this.webviewHide = !0
      })), i.addEventListener("show", (() => {
        this.webviewHide = !1
      }))
    }
  }
};
var n = e._export_sfc(s, [
  ["render", function(i, o, r, s, n, t) {
    return e.e({
      a: i.show
    }, i.show ? e.e({
      b: !n.webviewHide
    }, n.webviewHide ? {} : e.e({
      c: "spinner" === i.mode
    }, "spinner" === i.mode ? {
      d: e.f(n.array12, ((e, i, o) => ({
        a: i
      })))
    } : {}, {
      e: e.n(`u-loading-icon__spinner--${i.mode}`),
      f: i.color,
      g: i.$u.addUnit(i.size),
      h: i.$u.addUnit(i.size),
      i: i.color,
      j: t.otherBorderColor,
      k: t.otherBorderColor,
      l: t.otherBorderColor,
      m: `${i.duration}ms`,
      n: "semicircle" === i.mode || "circle" === i.mode ? i.timingFunction : ""
    }), {
      o: i.text
    }, i.text ? {
      p: e.t(i.text),
      q: i.$u.addUnit(i.textSize),
      r: i.textColor
    } : {}, {
      s: e.s(i.$u.addStyle(i.customStyle)),
      t: e.n(i.vertical && "u-loading-icon--vertical")
    }) : {})
  }],
  ["__scopeId", "data-v-1f2b6a90"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/uni_modules/uview-plus/components/u-loading-icon/u-loading-icon.vue"]
]);
wx.createComponent(n);