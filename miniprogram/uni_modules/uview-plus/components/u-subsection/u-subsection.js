var e = require("../../../../common/vendor.js"),
  i = require("./props.js"),
  t = require("../../libs/mixin/mpMixin.js"),
  s = require("../../libs/mixin/mixin.js");
require("../../libs/config/props.js"), require("../../libs/config/config.js"), require("../../libs/config/props/checkbox.js"), require("../../libs/config/props/checkboxGroup.js"), require("../../libs/config/props/icon.js"), require("../../libs/config/props/line.js"), require("../../libs/config/props/link.js"), require("../../libs/config/props/loadingIcon.js"), require("../../libs/config/props/loadingPage.js"), require("../../libs/config/props/loadmore.js"), require("../../libs/config/props/modal.js"), require("../../libs/config/props/overlay.js"), require("../../libs/config/props/popup.js"), require("../../libs/config/props/statusBar.js"), require("../../libs/config/props/steps.js"), require("../../libs/config/props/stepsItem.js"), require("../../libs/config/props/subsection.js"), require("../../libs/config/props/text.js"), require("../../libs/config/props/transition.js");
const r = {
  name: "u-subsection",
  mixins: [t.mpMixin, s.mixin, i.props],
  data: () => ({
    itemRect: {
      width: 0,
      height: 0
    }
  }),
  watch: {
    list(e, i) {
      this.init()
    },
    current: {
      immediate: !0,
      handler(e) {}
    }
  },
  computed: {
    wrapperStyle() {
      const e = {};
      return "button" === this.mode && (e.backgroundColor = this.bgColor), e
    },
    barStyle() {
      const e = {};
      return e.width = `${this.itemRect.width}px`, e.height = `${this.itemRect.height}px`, e.transform = `translateX(${this.current*this.itemRect.width}px)`, "subsection" === this.mode && (e.backgroundColor = this.activeColor), e
    },
    itemStyle(e) {
      return e => {
        const i = {};
        return "subsection" === this.mode && (i.borderColor = this.activeColor, i.borderWidth = "1px", i.borderStyle = "solid"), i
      }
    },
    textStyle(i) {
      return i => {
        const t = {};
        return t.fontWeight = this.bold && this.current === i ? "bold" : "normal", t.fontSize = e.index.$u.addUnit(this.fontSize), "subsection" === this.mode ? t.color = this.current === i ? "#fff" : this.inactiveColor : t.color = this.current === i ? this.activeColor : this.inactiveColor, t
      }
    }
  },
  mounted() {
    this.init()
  },
  emits: ["change"],
  methods: {
    init() {
      e.index.$u.sleep().then((() => this.getRect()))
    },
    getText(e) {
      return "object" == typeof e ? e[this.keyName] : e
    },
    getRect() {
      this.$uGetRect(".u-subsection__item--0").then((e => {
        this.itemRect = e
      }))
    },
    clickHandler(e) {
      this.$emit("change", e)
    }
  }
};
var o = e._export_sfc(r, [
  ["render", function(i, t, s, r, o, n) {
    return {
      a: e.s(n.barStyle),
      b: e.n("button" === i.mode && "u-subsection--button__bar"),
      c: e.n(0 === i.current && "subsection" === i.mode && "u-subsection__bar--first"),
      d: e.n(i.current > 0 && i.current < i.list.length - 1 && "subsection" === i.mode && "u-subsection__bar--center"),
      e: e.n(i.current === i.list.length - 1 && "subsection" === i.mode && "u-subsection__bar--last"),
      f: e.f(i.list, ((t, s, r) => ({
        a: e.t(n.getText(t)),
        b: e.s(n.textStyle(s)),
        c: e.n(`u-subsection__item--${s}`),
        d: e.n(s < i.list.length - 1 && "u-subsection__item--no-border-right"),
        e: e.n(0 === s && "u-subsection__item--first"),
        f: e.n(s === i.list.length - 1 && "u-subsection__item--last"),
        g: `u-subsection__item--${s}`,
        h: e.s(n.itemStyle(s)),
        i: e.o((e => n.clickHandler(s)), s),
        j: s
      }))),
      g: e.n(`u-subsection--${i.mode}`),
      h: e.s(i.$u.addStyle(i.customStyle)),
      i: e.s(n.wrapperStyle)
    }
  }],
  ["__scopeId", "data-v-67eaaa58"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/uni_modules/uview-plus/components/u-subsection/u-subsection.vue"]
]);
wx.createComponent(o);