var e = require("../../../../common/vendor.js"),
  o = require("./props.js"),
  t = require("../../libs/mixin/mpMixin.js"),
  i = require("../../libs/mixin/mixin.js");
require("../../libs/config/props.js"), require("../../libs/config/config.js"), require("../../libs/config/props/checkbox.js"), require("../../libs/config/props/checkboxGroup.js"), require("../../libs/config/props/icon.js"), require("../../libs/config/props/line.js"), require("../../libs/config/props/link.js"), require("../../libs/config/props/loadingIcon.js"), require("../../libs/config/props/loadingPage.js"), require("../../libs/config/props/loadmore.js"), require("../../libs/config/props/modal.js"), require("../../libs/config/props/overlay.js"), require("../../libs/config/props/popup.js"), require("../../libs/config/props/statusBar.js"), require("../../libs/config/props/steps.js"), require("../../libs/config/props/stepsItem.js"), require("../../libs/config/props/subsection.js"), require("../../libs/config/props/text.js"), require("../../libs/config/props/transition.js");
const s = {
  name: "u-popup",
  mixins: [t.mpMixin, i.mixin, o.props],
  data() {
    return {
      overlayDuration: this.duration + 50
    }
  },
  watch: {
    show(e, o) {
      if (!0 === e) {
        const e = this.$children;
        this.retryComputedComponentRect(e)
      }
    }
  },
  computed: {
    transitionStyle() {
      const o = {
        zIndex: this.zIndex,
        position: "fixed",
        display: "flex"
      };
      return o[this.mode] = 0, "left" === this.mode || "right" === this.mode ? e.index.$u.deepMerge(o, {
        bottom: 0,
        top: 0
      }) : "top" === this.mode || "bottom" === this.mode ? e.index.$u.deepMerge(o, {
        left: 0,
        right: 0
      }) : "center" === this.mode ? e.index.$u.deepMerge(o, {
        alignItems: "center",
        "justify-content": "center",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0
      }) : void 0
    },
    contentStyle() {
      const o = {};
      if (e.index.$u.sys(), "center" !== this.mode && (o.flex = 1), this.bgColor && (o.backgroundColor = this.bgColor), this.round) {
        const t = e.index.$u.addUnit(this.round);
        "top" === this.mode ? (o.borderBottomLeftRadius = t, o.borderBottomRightRadius = t) : "bottom" === this.mode ? (o.borderTopLeftRadius = t, o.borderTopRightRadius = t) : "center" === this.mode && (o.borderRadius = t)
      }
      return e.index.$u.deepMerge(o, e.index.$u.addStyle(this.customStyle))
    },
    position() {
      return "center" === this.mode ? this.zoom ? "fade-zoom" : "fade" : "left" === this.mode ? "slide-left" : "right" === this.mode ? "slide-right" : "bottom" === this.mode ? "slide-up" : "top" === this.mode ? "slide-down" : void 0
    }
  },
  emits: ["open", "close", "click"],
  methods: {
    overlayClick() {
      this.closeOnClickOverlay && this.$emit("close")
    },
    close(e) {
      this.$emit("close")
    },
    afterEnter() {
      this.$emit("open")
    },
    clickHandler() {
      "center" === this.mode && this.overlayClick(), this.$emit("click")
    },
    retryComputedComponentRect(o) {
      const t = ["u-calendar-month", "u-album", "u-collapse-item", "u-dropdown", "u-index-item", "u-index-list", "u-line-progress", "u-list-item", "u-rate", "u-read-more", "u-row", "u-row-notice", "u-scroll-list", "u-skeleton", "u-slider", "u-steps-item", "u-sticky", "u-subsection", "u-swipe-action-item", "u-tabbar", "u-tabs", "u-tooltip"];
      for (let i = 0; i < o.length; i++) {
        const s = o[i],
          r = s.$children;
        t.includes(s.$options.name) && "function" == typeof(null == s ? void 0 : s.init) && e.index.$u.sleep(50).then((() => {
          s.init()
        })), r.length && this.retryComputedComponentRect(r)
      }
    }
  }
};
if (!Array) {
  (e.resolveComponent("u-overlay") + e.resolveComponent("u-status-bar") + e.resolveComponent("u-icon") + e.resolveComponent("u-safe-bottom") + e.resolveComponent("u-transition"))()
}
Math || ((() => "../u-overlay/u-overlay.js") + (() => "../u-status-bar/u-status-bar.js") + (() => "../u-icon/u-icon.js") + (() => "../u-safe-bottom/u-safe-bottom.js") + (() => "../u-transition/u-transition.js"))();
var r = e._export_sfc(s, [
  ["render", function(o, t, i, s, r, n) {
    return e.e({
      a: o.overlay
    }, o.overlay ? {
      b: e.o(n.overlayClick),
      c: e.p({
        show: o.show,
        duration: r.overlayDuration,
        customStyle: o.overlayStyle,
        opacity: o.overlayOpacity
      })
    } : {}, {
      d: o.safeAreaInsetTop
    }, (o.safeAreaInsetTop, {}), {
      e: o.closeable
    }, o.closeable ? {
      f: e.p({
        name: "close",
        color: "#909399",
        size: "18",
        bold: !0
      }),
      g: e.o(((...e) => n.close && n.close(...e))),
      h: e.n("u-popup__content__close--" + o.closeIconPos)
    } : {}, {
      i: o.safeAreaInsetBottom
    }, (o.safeAreaInsetBottom, {}), {
      j: e.s(n.contentStyle),
      k: e.o(((...e) => o.noop && o.noop(...e))),
      l: e.o(n.afterEnter),
      m: e.o(n.clickHandler),
      n: e.p({
        show: o.show,
        customStyle: n.transitionStyle,
        mode: n.position,
        duration: o.duration
      })
    })
  }],
  ["__scopeId", "data-v-62ccc562"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/uni_modules/uview-plus/components/u-popup/u-popup.vue"]
]);
wx.createComponent(r);