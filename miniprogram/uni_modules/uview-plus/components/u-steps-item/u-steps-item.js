var t = require("../../../../common/vendor.js"),
  e = require("./props.js"),
  i = require("../../libs/mixin/mpMixin.js"),
  r = require("../../libs/mixin/mixin.js");
require("../../libs/config/props.js"), require("../../libs/config/config.js"), require("../../libs/config/props/checkbox.js"), require("../../libs/config/props/checkboxGroup.js"), require("../../libs/config/props/icon.js"), require("../../libs/config/props/line.js"), require("../../libs/config/props/link.js"), require("../../libs/config/props/loadingIcon.js"), require("../../libs/config/props/loadingPage.js"), require("../../libs/config/props/loadmore.js"), require("../../libs/config/props/modal.js"), require("../../libs/config/props/overlay.js"), require("../../libs/config/props/popup.js"), require("../../libs/config/props/statusBar.js"), require("../../libs/config/props/steps.js"), require("../../libs/config/props/stepsItem.js"), require("../../libs/config/props/subsection.js"), require("../../libs/config/props/text.js"), require("../../libs/config/props/transition.js");
const s = {
  name: "u-steps-item",
  mixins: [i.mpMixin, r.mixin, e.props],
  data: () => ({
    index: 0,
    childLength: 0,
    showLine: !1,
    size: {
      height: 0,
      width: 0
    },
    parentData: {
      direction: "row",
      current: 0,
      activeColor: "",
      inactiveColor: "",
      activeIcon: "",
      inactiveIcon: "",
      dot: !1
    }
  }),
  watch: {
    parentData(t, e) {}
  },
  created() {
    this.init()
  },
  computed: {
    lineStyle() {
      var e, i;
      const r = {};
      return "row" === this.parentData.direction ? (r.width = this.size.width + "px", r.left = this.size.width / 2 + "px") : r.height = this.size.height + "px", r.backgroundColor = (null == (i = null == (e = this.parent.children) ? void 0 : e[this.index + 1]) ? void 0 : i.error) ? t.index.$u.color.error : this.index < this.parentData.current ? this.parentData.activeColor : this.parentData.inactiveColor, r
    },
    statusClass() {
      const {
        index: t,
        error: e
      } = this, {
        current: i
      } = this.parentData;
      return i == t ? !0 === e ? "error" : "process" : e ? "error" : i > t ? "finish" : "wait"
    },
    statusColor() {
      let e = "";
      switch (this.statusClass) {
        case "finish":
          e = this.parentData.activeColor;
          break;
        case "error":
          e = t.index.$u.color.error;
          break;
        case "process":
          e = this.parentData.dot ? this.parentData.activeColor : "transparent";
          break;
        default:
          e = this.parentData.inactiveColor
      }
      return e
    },
    contentStyle() {
      const t = {};
      return "column" === this.parentData.direction ? (t.marginLeft = this.parentData.dot ? "2px" : "6px", t.marginTop = this.parentData.dot ? "0px" : "6px") : (t.marginTop = this.parentData.dot ? "2px" : "6px", t.marginLeft = this.parentData.dot ? "2px" : "6px"), t
    }
  },
  mounted() {
    this.parent && this.parent.updateFromChild(), t.index.$u.sleep().then((() => {
      this.getStepsItemRect()
    }))
  },
  methods: {
    init() {
      if (this.updateParentData(), !this.parent) return t.index.$u.error("u-steps-item必须要搭配u-steps组件使用");
      this.index = this.parent.children.indexOf(this), this.childLength = this.parent.children.length
    },
    updateParentData() {
      this.getParentData("u-steps")
    },
    updateFromParent() {
      this.init()
    },
    getStepsItemRect() {
      this.$uGetRect(".u-steps-item").then((t => {
        this.size = t
      }))
    }
  }
};
if (!Array) {
  (t.resolveComponent("u-icon") + t.resolveComponent("u--text"))()
}
Math || ((() => "../u-icon/u-icon.js") + (() => "../u--text/u--text.js"))();
var a = t._export_sfc(s, [
  ["render", function(e, i, r, s, a, n) {
    return t.e({
      a: a.index + 1 < a.childLength
    }, a.index + 1 < a.childLength ? {
      b: t.n(`u-steps-item__line--${a.parentData.direction}`),
      c: t.s(n.lineStyle)
    } : {}, {
      d: a.parentData.dot
    }, a.parentData.dot ? {
      e: n.statusColor
    } : a.parentData.activeIcon || a.parentData.inactiveIcon ? {
      g: t.p({
        name: a.index <= a.parentData.current ? a.parentData.activeIcon : a.parentData.inactiveIcon,
        size: e.iconSize,
        color: a.index <= a.parentData.current ? a.parentData.activeColor : a.parentData.inactiveColor
      })
    } : t.e({
      h: "process" === n.statusClass || "wait" === n.statusClass
    }, "process" === n.statusClass || "wait" === n.statusClass ? {
      i: t.t(a.index + 1),
      j: a.index == a.parentData.current ? "#ffffff" : a.parentData.inactiveColor
    } : {
      k: t.p({
        color: "error" === n.statusClass ? "error" : a.parentData.activeColor,
        size: "12",
        name: "error" === n.statusClass ? "close" : "checkmark"
      })
    }, {
      l: "process" === n.statusClass ? a.parentData.activeColor : "transparent",
      m: n.statusColor
    }), {
      f: a.parentData.activeIcon || a.parentData.inactiveIcon,
      n: t.n(`u-steps-item__wrapper--${a.parentData.direction}`),
      o: t.n(a.parentData.dot && `u-steps-item__wrapper--${a.parentData.direction}--dot`),
      p: t.p({
        text: e.title,
        type: a.parentData.current == a.index ? "main" : "content",
        lineHeight: "20px",
        size: a.parentData.current == a.index ? 14 : 13
      }),
      q: t.p({
        text: e.desc,
        type: "tips",
        size: "12"
      }),
      r: t.n(`u-steps-item__content--${a.parentData.direction}`),
      s: t.s(n.contentStyle),
      t: t.n(`u-steps-item--${a.parentData.direction}`)
    })
  }],
  ["__scopeId", "data-v-f24f9a50"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/uni_modules/uview-plus/components/u-steps-item/u-steps-item.vue"]
]);
wx.createComponent(a);