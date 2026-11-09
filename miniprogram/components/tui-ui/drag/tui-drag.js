var t = require("../../../common/vendor.js"),
  e = t => {
    t.wxsCallMethods || (t.wxsCallMethods = []), t.wxsCallMethods.push("change", "sort_end", "drag", "vibrate", "onDragStart", "pageScroll", "listChange")
  };
const i = {
  name: "tuiDrag",
  mixins: [{}],
  emits: ["click", "sortend", "change"],
  props: {
    listData: {
      type: Array,
      default: () => []
    },
    columns: {
      type: Number,
      default: 3
    },
    topSize: {
      type: Number,
      default: 0
    },
    bottomSize: {
      type: Number,
      default: 0
    },
    itemHeight: {
      type: Number,
      default: 0
    },
    scrollTop: {
      type: Number,
      default: 0
    },
    isEdit: {
      type: Boolean,
      default: !0
    }
  },
  data: () => ({
    isApp: 0,
    baseData: {},
    platform: "",
    listWxs: [],
    rows: 4,
    list: [],
    dragging: !0,
    isInit: !0,
    wxDrag: !0,
    canMove: !1,
    draggingId: "",
    wrapTop: 0
  }),
  watch: {
    listData(t) {
      this.list = [], setTimeout((() => {
        this.init()
      }), 0)
    },
    columns(t) {
      this.list = [], setTimeout((() => {
        this.init()
      }), 0)
    }
  },
  computed: {
    getHeight() {
      return this.rows * this.itemHeight
    }
  },
  mounted() {
    this.$nextTick((() => {
      setTimeout((() => {
        this.init()
      }), 50)
    }))
  },
  methods: {
    vibrate() {
      "devtools" !== this.platform && t.index.vibrateShort()
    },
    pageScroll(e) {
      t.index.pageScrollTo({
        scrollTop: e.scrollTop,
        duration: 0
      })
    },
    drag(t) {
      this.wxDrag = t.wxdrag
    },
    onDragStart(t) {
      this.draggingId = t.id
    },
    listChange(t) {
      this.listWxs = t.list
    },
    itemClick(t) {
      let e = t.currentTarget.dataset.index,
        i = this.listWxs[e];
      this.$emit("click", {
        key: i.realKey,
        data: i.data,
        extra: t.detail
      })
    },
    unique(t = 6) {
      let e = "";
      for (let i = 0; i < t; i++) e += Math.floor(10 * Math.random());
      return "tui_" + (new Date).getTime() + e
    },
    initDom(e) {
      let {
        windowWidth: i,
        windowHeight: s,
        platform: a
      } = t.index.getSystemInfoSync(), r = (i || 375) / 375;
      this.platform = a;
      let o = {};
      o.windowHeight = s, o.realTopSize = this.topSize * r / 2, o.realBottomSize = this.bottomSize * r / 2, o.columns = this.columns, o.rows = this.rows;
      const n = t.index.createSelectorQuery().in(this);
      n.select(".tui-drag__item").boundingClientRect(), n.select(".tui-drag__wrap").boundingClientRect(), n.exec((t => {
        t && t.length > 0 && t[0] && t[0].width && (o.itemWidth = t[0].width, o.itemHeight = t[0].height, o.wrapLeft = t[1].left, o.wrapTop = this.wrapTop || t[1].top + this.scrollTop, this.wrapTop = o.wrapTop, this.dragging = !1, this.baseData = o, e && e())
      }))
    },
    init() {
      this.wxDrag = !0, this.isInit = !0, this.dragging = !1, this.canMove = !1;
      let t = t => {
          let e = {
              ...t
            },
            i = e.fixed || !1;
          return delete e.fixed, {
            id: this.unique(),
            fixed: i,
            data: {
              ...e
            }
          }
        },
        e = this.listData,
        i = [];
      e.forEach(((e, s) => {
        i.push(t(e))
      }));
      let s = 0,
        a = this.columns,
        r = (i || []).map(((t, e) => (t.realKey = s++, t.sortKey = e, t.tranX = t.sortKey % a * 100 + "%", t.tranY = 100 * Math.floor(t.sortKey / a) + "%", t)));
      if (this.rows = Math.ceil(r.length / a), this.list = r, this.listWxs = r, 0 === r.length) return;
      this.$nextTick((() => {
        setTimeout((() => {
          this.initDom((() => {
            this.canMove = !0
          }))
        }), 1e3)
      }))
    },
    sort_end(t) {
      this.$emit("sortend", {
        listData: t.listData,
        draggingId: this.draggingId
      }), this.draggingId = ""
    },
    change(t) {
      this.$emit("change", {
        listData: t.listData
      })
    }
  }
};
e(i);
var s = t._export_sfc(i, [
  ["render", function(e, i, s, a, r, o) {
    return {
      a: t.f(r.list, ((e, i, a) => ({
        a: "d-" + a,
        b: t.r("d", {
          entity: e.data,
          fixed: e.fixed,
          index: i,
          height: s.itemHeight,
          isEdit: s.isEdit
        }, a),
        c: e.id,
        d: i,
        e: e.data.id
      }))),
      b: 100 / s.columns + "%",
      c: s.itemHeight + "rpx",
      d: r.baseData,
      e: !(!s.isEdit || !r.canMove),
      f: r.isApp,
      g: r.list,
      h: o.getHeight + "rpx",
      i: r.baseData,
      j: !!r.wxDrag || ""
    }
  }],
  ["__scopeId", "data-v-568e7e4e"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/tui-ui/drag/tui-drag.vue"]
]);
wx.createComponent(s);