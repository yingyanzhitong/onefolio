var o = require("./props.js"),
  e = require("../../libs/mixin/mpMixin.js"),
  i = require("../../libs/mixin/mixin.js"),
  n = require("../../../../common/vendor.js");
require("../../libs/config/props.js"), require("../../libs/config/config.js"), require("../../libs/config/props/checkbox.js"), require("../../libs/config/props/checkboxGroup.js"), require("../../libs/config/props/icon.js"), require("../../libs/config/props/line.js"), require("../../libs/config/props/link.js"), require("../../libs/config/props/loadingIcon.js"), require("../../libs/config/props/loadingPage.js"), require("../../libs/config/props/loadmore.js"), require("../../libs/config/props/modal.js"), require("../../libs/config/props/overlay.js"), require("../../libs/config/props/popup.js"), require("../../libs/config/props/statusBar.js"), require("../../libs/config/props/steps.js"), require("../../libs/config/props/stepsItem.js"), require("../../libs/config/props/subsection.js"), require("../../libs/config/props/text.js"), require("../../libs/config/props/transition.js");
const r = {
  name: "u-modal",
  mixins: [e.mpMixin, i.mixin, o.props],
  data: () => ({
    loading: !1
  }),
  watch: {
    show(o) {
      o && this.loading && (this.loading = !1)
    }
  },
  emits: ["confirm", "cancel", "close"],
  methods: {
    confirmHandler() {
      this.asyncClose && (this.loading = !0), this.$emit("confirm")
    },
    cancelHandler() {
      this.$emit("cancel")
    },
    clickHandler() {
      this.closeOnClickOverlay && this.$emit("close")
    }
  }
};
if (!Array) {
  (n.resolveComponent("u-line") + n.resolveComponent("u-loading-icon") + n.resolveComponent("u-popup"))()
}
Math || ((() => "../u-line/u-line.js") + (() => "../u-loading-icon/u-loading-icon.js") + (() => "../u-popup/u-popup.js"))();
var s = n._export_sfc(r, [
  ["render", function(o, e, i, r, s, t) {
    return n.e({
      a: o.title
    }, o.title ? {
      b: n.t(o.title)
    } : {}, {
      c: n.t(o.content),
      d: (o.title ? 12 : 25) + "px",
      e: o.$slots.confirmButton
    }, o.$slots.confirmButton ? {} : n.e({
      f: o.showCancelButton
    }, o.showCancelButton ? {
      g: n.t(o.cancelText),
      h: o.cancelColor,
      i: n.n(o.showCancelButton && !o.showConfirmButton && "u-modal__button-group__wrapper--only-cancel"),
      j: n.o(((...o) => t.cancelHandler && t.cancelHandler(...o)))
    } : {}, {
      k: o.showConfirmButton && o.showCancelButton
    }, o.showConfirmButton && o.showCancelButton ? {
      l: n.p({
        direction: "column"
      })
    } : {}, {
      m: o.showConfirmButton
    }, o.showConfirmButton ? n.e({
      n: s.loading
    }, s.loading ? {} : {
      o: n.t(o.confirmText),
      p: o.confirmColor
    }, {
      q: n.n(!o.showCancelButton && o.showConfirmButton && "u-modal__button-group__wrapper--only-confirm"),
      r: n.o(((...o) => t.confirmHandler && t.confirmHandler(...o)))
    }) : {}, {
      s: o.buttonReverse ? "row-reverse" : "row"
    }), {
      t: o.$u.addUnit(o.width),
      v: n.o(t.clickHandler),
      w: n.p({
        mode: "center",
        zoom: o.zoom,
        show: o.show,
        customStyle: {
          borderRadius: "6px",
          overflow: "hidden",
          marginTop: `-${o.$u.addUnit(o.negativeTop)}`
        },
        closeOnClickOverlay: o.closeOnClickOverlay,
        safeAreaInsetBottom: !1,
        duration: 400
      })
    })
  }],
  ["__scopeId", "data-v-fd961138"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/uni_modules/uview-plus/components/u-modal/u-modal.vue"]
]);
wx.createComponent(s);