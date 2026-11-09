var e = require("../../common/vendor.js");
const t = e.defineComponent({
  name: "MWaterfall",
  props: {
    list: {
      type: Array,
      default: () => []
    },
    columnCount: {
      type: Number,
      default: 2
    },
    gap: {
      type: Number,
      default: 12
    },
    paddingHorizontal: {
      type: Number,
      default: 12
    },
    imageMode: {
      type: String,
      default: "aspectFill"
    },
    defaultAspectRatio: {
      type: Number,
      default: 1
    },
    aspectRatioKey: {
      type: String,
      default: "aspectRatio"
    },
    imgKey: {
      type: String,
      default: "url"
    },
    suffix: {
      type: String,
      default: ""
    },
    slotHeightKey: {
      type: String,
      default: "slotHeight"
    },
    isLimit: {
      type: Boolean,
      default: !1
    },
    maxHeight: {
      type: Number,
      default: 540
    },
    minHeight: {
      type: Number,
      default: 244
    },
    imgStyle: {
      type: Object,
      default: () => ({})
    }
  },
  emits: ["item-click"],
  setup(t, {
    emit: a
  }) {
    const l = e.getCurrentInstance(),
      i = e.ref([]),
      n = e.ref([]),
      u = e.ref(new Map),
      o = e.ref(!1),
      r = e.ref(0),
      c = () => {
        i.value = Array.from({
          length: t.columnCount
        }, (() => [])), n.value = Array(t.columnCount).fill(0)
      },
      m = () => {
        if (!n.value || 0 === n.value.length) return 0;
        let e = n.value[0] || 0,
          t = 0;
        for (let a = 1; a < n.value.length; a++) {
          const l = n.value[a] || 0;
          l < e && (e = l, t = a)
        }
        return t
      },
      s = e => {
        const a = e[t.aspectRatioKey] || t.defaultAspectRatio;
        let l;
        if (t.isLimit) {
          const e = r.value / a;
          l = Math.max(t.minHeight, Math.min(t.maxHeight, e))
        } else l = r.value / a;
        return l + (u.value.get(String(e.id || e.url)) || 0)
      },
      f = (e, a = !1) => {
        if (a) {
          0 !== i.value.length && 0 !== n.value.length || c();
          let a = m();
          e.forEach(((e, l) => {
            const u = (a + l) % t.columnCount,
              o = e[t.aspectRatioKey] || t.defaultAspectRatio;
            let c;
            if (t.isLimit) {
              const e = r.value / o;
              c = Math.max(t.minHeight, Math.min(t.maxHeight, e))
            } else c = r.value / o;
            n.value[u] += c + t.gap, i.value[u].push(e)
          }))
        } else c(), e.forEach((e => {
          const a = m(),
            l = s(e);
          i.value[a].push(e), n.value[a] += l + t.gap
        }))
      },
      d = (a = !1) => new Promise((r => {
        e.nextTick((() => {
          const c = e.index.createSelectorQuery().in(l);
          c.selectAll(".waterfall-item").boundingClientRect((l => {
            if (l && 0 !== l.length) {
              if (l.forEach((t => {
                  var a;
                  if (t && t.height) {
                    const l = e.index.getSystemInfoSync(),
                      i = t.height * (750 / l.windowWidth),
                      n = null == (a = t.dataset) ? void 0 : a.itemKey;
                    n && u.value.set(String(n), i)
                  }
                })), o.value) {
                if (a) {
                  const e = Array(t.columnCount).fill(0);
                  i.value.forEach(((a, l) => {
                    a.forEach((a => {
                      const i = s(a);
                      e[l] += i + t.gap
                    }))
                  })), n.value = e
                }
              } else {
                o.value = !0;
                const e = Array(t.columnCount).fill(0);
                i.value.forEach(((a, l) => {
                  a.forEach((a => {
                    const i = s(a);
                    e[l] += i + t.gap
                  }))
                })), n.value = e
              }
              r()
            } else r()
          })), c.exec()
        }))
      })),
      g = e.ref(!1);
    return e.watch((() => {
      var e;
      return null == (e = t.list) ? void 0 : e.length
    }), (async a => {
      if (g.value) return;
      if (!a) return c(), u.value.clear(), void(o.value = !1);
      0 === r.value && await new Promise((a => {
        const i = e.index.createSelectorQuery().in(l);
        i.select(".waterfall-container").boundingClientRect((l => {
          if (l && l.width) {
            const a = e.index.getSystemInfoSync(),
              i = l.width * (750 / a.windowWidth);
            r.value = (i - 2 * t.paddingHorizontal - (t.columnCount - 1) * t.gap) / t.columnCount
          }
          a()
        })), i.exec()
      }));
      const n = i.value.reduce(((e, t) => e + t.length), 0);
      if (a > n) {
        const e = t.list.slice(n);
        f(e, !0), g.value = !0, d(!0).finally((() => {
          g.value = !1
        }))
      } else a < n && (u.value.clear(), o.value = !1, f(t.list, !1), g.value = !0, d(!1).finally((() => {
        g.value = !1
      })))
    }), {
      immediate: !0
    }), {
      columns: i,
      columnWidth: r,
      getImageStyle: e => {
        const a = e[t.aspectRatioKey] || t.defaultAspectRatio,
          l = r.value / a;
        if (t.isLimit) {
          return {
            width: "100%",
            height: Math.max(t.minHeight, Math.min(t.maxHeight, l)) + "rpx",
            ...t.imgStyle
          }
        }
        return {
          width: "100%",
          height: l + "rpx",
          ...t.imgStyle
        }
      },
      handleItemClick: e => {
        a("item-click", e)
      }
    }
  }
});
var a = e._export_sfc(t, [
  ["render", function(t, a, l, i, n, u) {
    return {
      a: e.f(t.columnCount, ((a, l, i) => ({
        a: e.f(t.columns[a - 1], ((a, l, n) => e.e({
          a: a[t.imgKey]
        }, a[t.imgKey] ? {
          b: a[t.imgKey] + `?${t.suffix}`,
          c: t.imageMode,
          d: e.s(t.getImageStyle(a))
        } : {}, {
          e: "imgTop-" + i + "-" + n,
          f: e.r("imgTop", {
            item: a
          }, i + "-" + n),
          g: "content-" + i + "-" + n,
          h: e.r("content", {
            item: a
          }, i + "-" + n),
          i: a.id || a.url,
          j: a.id || a.url,
          k: e.o((e => t.handleItemClick(a)), a.id || a.url)
        }))),
        b: `column-${a}`
      }))),
      b: t.gap + "rpx",
      c: t.columnWidth + "rpx",
      d: t.paddingHorizontal + "rpx",
      e: t.paddingHorizontal + "rpx",
      f: t.paddingHorizontal + "rpx"
    }
  }],
  ["__scopeId", "data-v-ef564f16"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/m-waterfall/m-waterfall.vue"]
]);
wx.createComponent(a);