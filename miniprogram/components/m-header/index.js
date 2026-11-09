var e = require("../../common/vendor.js"),
  r = require("../../store/index.js"),
  t = require("../../utils/format.js");
require("../../service/user.js"), require("../../utils/constant.js"), require("../../utils/storage.js"), require("../../service/request.js"), require("../../utils/toast.js"), require("../../service/params-factory.js"), require("../../utils/common.js"), require("../../service/createXcx.js"), require("../../service/work.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js");
const o = e.defineComponent({
  __name: "index",
  props: {
    bgImage: {
      type: String,
      required: !1
    },
    bgColor: {
      type: String,
      required: !1
    },
    title: {
      type: String,
      required: !1
    },
    theme: {
      type: String,
      required: !1,
      default: "white"
    },
    customBack: {
      type: Function,
      required: !1
    },
    hideBack: {
      type: Boolean,
      required: !1,
      default: !1
    },
    renderHomeIcon: {
      type: Boolean,
      required: !1
    },
    mode: {
      type: String,
      required: !1,
      default: "center"
    },
    sty: {
      type: Number,
      required: !1
    },
    toShow: {
      type: Boolean,
      required: !1
    },
    needLogin: {
      type: Boolean,
      required: !1,
      default: !1
    },
    loginFn: {
      type: Function,
      required: !1
    },
    fixed: {
      type: Boolean,
      required: !1,
      default: !0
    },
    roundedArrowIcon: {
      type: Boolean,
      required: !1
    },
    roundedHomeIcon: {
      type: Boolean,
      required: !1
    }
  },
  emits: ["click"],
  setup(o, {
    emit: i
  }) {
    const n = o,
      s = e.computed$1((() => t.truncateText(n.title || "", 10))),
      d = e.computed$1((() => {
        var e, t;
        const o = r.store.state.menuButtonInfo || {},
          i = r.store.state.statusBarHeight || 0,
          s = r.store.state.headerHeightPx || i + 46,
          d = (null != (e = o.top) ? e : i + 7) + (null != (t = o.height) ? t : 32) / 2,
          u = {
            paddingTop: `${i}px`,
            height: `${s}px`,
            position: n.fixed ? "fixed" : "relative",
            "--nav-menu-center": `${d}px`
          };
        return n.bgImage && (u.backgroundImage = n.bgImage), n.bgColor && (u.backgroundColor = n.bgColor), u
      })),
      u = async () => {
        if (n.customBack) return n.customBack();
        e.index.navigateBack()
      };

    function a() {
      if (!n.needLogin || !n.loginFn) return n.toShow ? e.index.redirectTo({
        url: "/pages/tab-page/pageIndex?userId=" + r.store.state.userId
      }) : void e.index.redirectTo({
        url: "/pages/index/index",
        success: () => {
          r.store.commit("setIsShare", !1)
        }
      });
      n.loginFn()
    }
    return (r, t) => e.e({
      a: !r.$slots.default
    }, r.$slots.default ? {} : e.e({
      b: o.roundedArrowIcon
    }, o.roundedArrowIcon ? {
      c: e.o(u)
    } : o.roundedHomeIcon ? {
      e: e.o(a)
    } : o.renderHomeIcon && "white" === o.theme && 1 !== o.sty ? {
      g: e.o(a)
    } : !o.renderHomeIcon || "dark" !== o.theme && 1 !== o.sty ? "white" !== n.theme || o.hideBack || 1 === o.sty ? o.hideBack ? {} : {
      m: e.o(u)
    } : {
      k: e.o(u)
    } : {
      i: e.o(a)
    }, {
      d: o.roundedHomeIcon,
      f: o.renderHomeIcon && "white" === o.theme && 1 !== o.sty,
      h: o.renderHomeIcon && ("dark" === o.theme || 1 === o.sty),
      j: "white" === n.theme && !o.hideBack && 1 !== o.sty,
      l: !o.hideBack,
      n: e.t(e.unref(s))
    }), {
      o: e.s(e.unref(d)),
      p: e.n(`m-header__${n.theme} m-header__${n.mode}`)
    })
  }
});
var i = e._export_sfc(o, [
  ["__scopeId", "data-v-96f3ab80"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/m-header/index.vue"]
]);
wx.createComponent(i);