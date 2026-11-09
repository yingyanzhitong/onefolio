var e = require("../../common/vendor.js"),
  t = require("../../utils/customer-service.js");
const r = e.defineComponent({
  props: {
    list: Array,
    suffix: {
      type: String,
      default: ""
    },
    theme: {
      type: String,
      default: "light"
    },
    showAudit: {
      type: Boolean,
      default: !1
    }
  },
  emits: ["click", "error", "contact"],
  setup: t => ({
    leftList: e.ref([]),
    rightList: e.ref([]),
    leftHeight: e.ref(0),
    rightHeight: e.ref(0),
    renderedLength: e.ref(0),
    processedSrcs: e.ref(new Set),
    rowGapRpx: 2
  }),
  mounted() {
    e.nextTick((() => {
      this.setData(this.list || []), this.renderedLength = (this.list || []).length
    }))
  },
  watch: {
    list: {
      handler(e) {
        if (!Array.isArray(e)) return;
        const t = e.length;
        if (t > this.renderedLength) {
          const r = e.slice(this.renderedLength);
          this.setSplitData(r), this.renderedLength = t
        } else(t < this.renderedLength || 0 === t && this.renderedLength > 0) && (this.reset(), this.renderedLength = 0, t > 0 && (this.setData(e), this.renderedLength = t))
      },
      immediate: !1
    }
  },
  methods: {
    reset() {
      this.leftList.forEach((e => {
        e._forceLoadTimer && clearTimeout(e._forceLoadTimer)
      })), this.rightList.forEach((e => {
        e._forceLoadTimer && clearTimeout(e._forceLoadTimer)
      })), this.leftList = [], this.rightList = [], this.leftHeight = 0, this.rightHeight = 0, this.processedSrcs.clear()
    },
    onContact() {
      t.openCustomerService()
    },
    setData(e) {
      Array.isArray(e) && 0 !== e.length && this.setSplitData(e)
    },
    setSplitData(t) {
      const r = this.suffix || "?imageView2/2/w/600/q/75",
        i = 375;
      t.forEach((t => {
        const o = t.width || i,
          s = t.height || i,
          a = t.src || "";
        if (!a) return void console.warn("[MWaterfall] 图片缺少 src，跳过");
        if (this.processedSrcs.has(a)) return void console.warn(`[MWaterfall] 图片已存在，跳过重复: ${a}`);
        if (o <= 0 || s <= 0) return void console.warn(`[MWaterfall] 图片宽高无效: ${a}, width=${o}, height=${s}`);
        const h = a + r,
          d = i * s / o,
          n = e.reactive({
            path: h,
            w: i,
            h: d,
            originSrc: a,
            uniqueKey: a,
            _loaded: !1,
            _error: !1,
            _forceLoadTimer: null
          });
        e.index.request({
          url: h,
          method: "HEAD",
          success: e => {
            const t = e.statusCode || 0;
            t >= 200 && t < 300 ? n._forceLoadTimer = setTimeout((() => {
              n._loaded || (n._loaded = !0)
            }), 3e3) : 403 === t || 451 === t ? (n._error = !0, n._loaded = !0, this.$emit("error", a)) : n._forceLoadTimer = setTimeout((() => {
              n._loaded || (n._loaded = !0)
            }), 3e3)
          },
          fail: () => {
            n._forceLoadTimer = setTimeout((() => {
              n._loaded || (n._loaded = !0)
            }), 3e3)
          }
        }), this.processedSrcs.add(a), this.leftHeight <= this.rightHeight ? (this.leftList.push(n), this.leftHeight += d + this.rowGapRpx) : (this.rightList.push(n), this.rightHeight += d + this.rowGapRpx)
      }))
    },
    onImageLoad(e, t) {
      console.log(`[MWaterfall] 图片加载失败:${e}`);
      const r = ("left" === t ? this.leftList : this.rightList)[e];
      r && (r._forceLoadTimer && (clearTimeout(r._forceLoadTimer), r._forceLoadTimer = null), r._loaded = !0)
    },
    onImageError(t, r) {
      const i = ("left" === r ? this.leftList : this.rightList)[t];
      i && (i._forceLoadTimer && (clearTimeout(i._forceLoadTimer), i._forceLoadTimer = null), e.index.request({
        url: i.path,
        method: "HEAD",
        success: e => {
          const t = e.statusCode || 0;
          403 !== t && 451 !== t || (i._error = !0), i._loaded = !0
        },
        fail: () => {
          i._loaded = !0
        }
      }))
    }
  }
});
var i = e._export_sfc(r, [
  ["render", function(t, r, i, o, s, a) {
    return {
      a: e.f(t.leftList, ((r, i, o) => e.e({
        a: t.showAudit && r._error
      }, t.showAudit && r._error ? {
        b: r.h + "rpx",
        c: e.o(((...e) => t.onContact && t.onContact(...e)))
      } : {
        d: !r._loaded,
        e: r.h + "rpx",
        f: r._loaded ? 1 : "",
        g: r.w + "rpx",
        h: r.h + "rpx",
        i: r.path,
        j: e.o((e => t.onImageLoad(i, "left"))),
        k: e.o((e => t.onImageError(i, "left")))
      }, {
        l: r.uniqueKey,
        m: r.w + "rpx",
        n: r.h + "rpx",
        o: e.o((e => t.$emit("click", r.originSrc)), r.uniqueKey)
      }))),
      b: t.rowGapRpx + "rpx",
      c: e.f(t.rightList, ((r, i, o) => e.e({
        a: t.showAudit && r._error
      }, t.showAudit && r._error ? {
        b: r.h + "rpx",
        c: e.o(((...e) => t.onContact && t.onContact(...e)))
      } : {
        d: !r._loaded,
        e: r.h + "rpx",
        f: r._loaded ? 1 : "",
        g: r.w + "rpx",
        h: r.h + "rpx",
        i: r.path,
        j: e.o((e => t.onImageLoad(i, "right"))),
        k: e.o((e => t.onImageError(i, "right")))
      }, {
        l: r.uniqueKey,
        m: r.w + "rpx",
        n: r.h + "rpx",
        o: e.o((e => t.$emit("click", r.originSrc)), r.uniqueKey)
      }))),
      d: t.rowGapRpx + "rpx",
      e: t.theme
    }
  }],
  ["__scopeId", "data-v-4db69456"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/m-waterfall/index.vue"]
]);
wx.createComponent(i);