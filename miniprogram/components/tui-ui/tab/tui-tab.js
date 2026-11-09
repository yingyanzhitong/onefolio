var t = require("../../../common/vendor.js");
const e = {
  name: "tuiTab",
  emits: ["change"],
  options: {
    virtualHost: !0
  },
  props: {
    tabs: {
      type: Array,
      default: () => []
    },
    field: {
      type: String,
      default: "name"
    },
    current: {
      type: Number,
      default: 0
    },
    scroll: {
      type: Boolean,
      default: !1
    },
    height: {
      type: [Number, String],
      default: 80
    },
    leftGap: {
      type: [Number, String],
      default: 0
    },
    backgroundColor: {
      type: String,
      default: "#fff"
    },
    size: {
      type: Number,
      default: 28
    },
    color: {
      type: String,
      default: "#666"
    },
    selectedColor: {
      type: String,
      default: ""
    },
    bold: {
      type: Boolean,
      default: !1
    },
    scale: {
      type: [Number, String],
      default: 1
    },
    sliderHeight: {
      type: String,
      default: "2px"
    },
    sliderBgColor: {
      type: String,
      default: ""
    },
    sliderRadius: {
      type: String,
      default: "2px"
    },
    sliderType: {
      type: String,
      default: "line"
    },
    bottom: {
      type: String,
      default: "0"
    },
    isFixed: {
      type: Boolean,
      default: !1
    },
    isSticky: {
      type: Boolean,
      default: !1
    },
    top: {
      type: Number,
      default: 0
    },
    zIndex: {
      type: [Number, String],
      default: 996
    }
  },
  computed: {
    getSelectedColor() {
      return this.selectedColor || t.index && t.index.$tui && t.index.$tui.color.primary || "#5677fc"
    },
    getSliderBgColor() {
      return this.sliderBgColor || t.index && t.index.$tui && t.index.$tui.color.primary || "#5677fc"
    }
  },
  watch: {
    tabs(t, e) {
      this.tabItems = [], this.scrollLeft = 0, this.scrolling = !1, this.isInit = !0, this.handleData(t || []), this.$nextTick((() => {
        setTimeout((() => this.init()), 200)
      }))
    },
    current(t, e) {
      this.isInit ? this.currentTab = t : this.scrollByIndex(t)
    },
    leftGap(e) {
      this.gap = t.index.upx2px(Number(e))
    }
  },
  created() {
    this.handleData(this.tabs || []), this.currentTab = this.current
  },
  mounted() {
    this.gap = t.index.upx2px(Number(this.leftGap)), this.$nextTick((() => {
      setTimeout((() => {
        this.init()
      }), 50)
    }))
  },
  data: () => ({
    childClass: `tui_10_${Math.ceil(1e6*Math.random()).toString(36)}`,
    classView: `tui_01_${Math.ceil(1e6*Math.random()).toString(36)}`,
    windowWidth: 0,
    tabItems: [],
    scrolling: !0,
    needTransition: !1,
    translateX: 0,
    lineWidth: 0,
    scrollLeft: 0,
    currentTab: 0,
    gap: -1,
    isInit: !1,
    tabList: []
  }),
  methods: {
    handleData(t) {
      let e = [];
      e = "object" != typeof t[0] ? t.map((t => ({
        [this.field]: t
      }))) : [...t], this.tabList = e
    },
    handleClick(t, e) {
      t > this.tabList.length - 1 || this.isInit || (this.scrollByIndex(t), this.$emit("change", {
        index: t,
        item: e
      }))
    },
    scrollByIndex(t, e = !0) {
      let i = this.tabItems[t];
      if (!i) return;
      let s = i.width || 0,
        l = i.left || 0;
      this.needTransition = e, this.currentTab = t;
      const r = "block" == this.sliderType;
      if (this.scroll) {
        if (e) {
          let t = l - (this.windowWidth - s) / 2;
          this.scrollLeft = t
        }
        this.translateX = l - this.gap - (r ? 12 : 0), this.lineWidth = s + (r ? 24 : 0)
      } else this.translateX = l - this.gap - (r ? 12 : 0), this.lineWidth = s + (r ? 24 : 0)
    },
    init() {
      const {
        windowWidth: e
      } = t.index.getSystemInfoSync(), i = t.index.createSelectorQuery().in(this);
      let s = this.tabList.length - 1;
      s = Math.max(s, 0), this.currentTab = this.currentTab > s ? 0 : this.currentTab, i.select(".tui-scroll__view").boundingClientRect((t => {
        t && (this.windowWidth = t.width || e)
      })).selectAll(".tui-item__child").boundingClientRect((t => {
        this.scrolling = !0, this.tabItems = t, this.isInit = !1, this.scrollByIndex(this.currentTab, !1)
      })).exec()
    }
  }
};
var i = t._export_sfc(e, [
  ["render", function(e, i, s, l, r, n) {
    return {
      a: t.f(r.tabList, ((e, i, l) => ({
        a: t.t(e[s.field]),
        b: r.currentTab == i ? n.getSelectedColor : s.color,
        c: s.bold && r.currentTab == i ? "bold" : "normal",
        d: `scale(${r.currentTab==i?s.scale:1})`,
        e: i,
        f: t.o((t => n.handleClick(i, e)), i)
      }))),
      b: t.n(r.childClass),
      c: s.size + "rpx",
      d: s.height + "rpx",
      e: n.getSliderBgColor,
      f: s.sliderHeight,
      g: s.sliderRadius,
      h: s.bottom,
      i: r.lineWidth + "px",
      j: `translateX(${r.translateX}px)`,
      k: t.n(s.scroll ? "tui-tabs__scroll" : ""),
      l: s.height + "rpx",
      m: t.n(s.isFixed && !s.isSticky ? "tui-tabs__fixed" : ""),
      n: t.n(s.isSticky ? "tui-tabs__sticky" : ""),
      o: t.n(r.classView),
      p: s.height + "rpx",
      q: s.backgroundColor,
      r: s.isFixed || s.isSticky ? s.top + "px" : "auto",
      s: s.isFixed || s.isSticky ? s.zIndex : "auto",
      t: s.scroll,
      v: r.scrolling,
      w: r.scrollLeft
    }
  }],
  ["__scopeId", "data-v-279bc750"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/tui-ui/tab/tui-tab.vue"]
]);
wx.createComponent(i);