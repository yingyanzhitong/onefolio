var e = require("../../common/vendor.js");
const t = {
  name: "liy-select",
  props: {
    list: {
      type: Array,
      default: []
    },
    titleKey: {
      type: [String, null],
      default: null
    },
    subtitleKey: {
      type: [String, null],
      default: null
    },
    open: {
      type: Boolean,
      default: !1
    }
  },
  data: () => ({
    heightAuto: "0px",
    mapSelectIndex: null,
    keyword: "",
    outPutList: [],
    openClass: ""
  }),
  watch: {
    list(e, t) {
      this.$nextTick((() => {
        this.outPutList = e
      }))
    },
    keyword(e) {
      this.$emit("keyword", e)
    },
    open(e, t) {
      this.openClass = 1 == e ? "show" : "hide"
    }
  },
  created() {
    const t = wx.getSystemInfoSync();
    let {
      screenHeight: s,
      screenWidth: i,
      statusBarHeight: o,
      windowHeight: l
    } = t, n = s - l;
    this.getParamsList(), e.index.onKeyboardHeightChange((e => {
      this.$nextTick((() => {
        e.height > 0 ? this.heightAuto = e.height - n + "px" : this.heightAuto = "0px"
      }))
    }))
  },
  methods: {
    mapSelectMenu(e, t) {
      this.mapSelectIndex = t, this.$emit("change", e, t), this.$emit("close")
    },
    onFocus() {},
    onBlur() {},
    getParamsList() {
      var e = this.list;
      if (this.mapSelectIndex = null, !this.keyword) return this.outPutList = e, !1;
      for (var t = [], s = 0; s < e.length; s++) {
        let i = e[s];
        i[this.titleKey].indexOf(this.keyword) > -1 && t.push(i)
      }
      this.outPutList = t
    },
    lower() {},
    closeOverlay() {
      this.$emit("close")
    }
  }
};
var s = e._export_sfc(t, [
  ["render", function(t, s, i, o, l, n) {
    return e.e({
      a: e.o(((...e) => n.onFocus && n.onFocus(...e))),
      b: e.o(((...e) => n.onBlur && n.onBlur(...e))),
      c: e.o([e => l.keyword = e.detail.value, (...e) => n.getParamsList && n.getParamsList(...e)]),
      d: l.keyword,
      e: l.outPutList.length > 0
    }, l.outPutList.length > 0 ? {
      f: e.f(l.outPutList, ((t, s, o) => e.e(i.titleKey ? {
        a: e.t(t[i.titleKey])
      } : {}, i.subtitleKey ? {
        b: e.t(t[i.subtitleKey])
      } : {}, {
        c: l.mapSelectIndex == s
      }, (l.mapSelectIndex, {}), {
        d: s,
        e: e.o((e => n.mapSelectMenu(t, s)), s)
      }))),
      g: i.titleKey,
      h: i.subtitleKey
    } : {}, {
      i: e.o(((...e) => n.lower && n.lower(...e))),
      j: e.n(l.openClass),
      k: e.s(l.heightAuto ? "margin-bottom:" + l.heightAuto : ""),
      l: 1 == i.open
    }, 1 == i.open ? {
      m: e.o(((...e) => n.closeOverlay && n.closeOverlay(...e)))
    } : {})
  }],
  ["__scopeId", "data-v-240debef"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/liy-select/liy-select.vue"]
]);
wx.createComponent(s);