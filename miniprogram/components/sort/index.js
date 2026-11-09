var e = require("../../common/vendor.js");
if (!Array) {
  e.resolveComponent("sg-image")()
}
const t = e.defineComponent({
  __name: "index",
  props: {
    previewSize: {
      type: Number,
      required: !0,
      default: 100
    },
    defaultImgList: {
      type: null,
      required: !0
    },
    columns: {
      type: Number,
      required: !0,
      default: 3
    },
    gap: {
      type: Number,
      required: !0,
      default: 9
    },
    maxCount: {
      type: Number,
      required: !1,
      default: 300
    },
    cornerIcon: {
      type: String,
      required: !1
    },
    leftCornerIcon: {
      type: String,
      required: !1
    },
    scrollTop: {
      type: Number,
      required: !1,
      default: 0
    },
    uploaded: {
      type: Boolean,
      required: !1
    },
    firstToCover: {
      type: Boolean,
      required: !1
    },
    isMask: {
      type: Boolean,
      required: !1,
      default: !0
    }
  },
  emits: ["updateImageList", "update:defaultImgList", "longpress", "click", "afterSort", "upload", "delete"],
  setup(t, {
    expose: o,
    emit: r
  }) {
    const i = t,
      a = e.ref([]),
      n = e.ref({
        top: 0,
        left: 0,
        width: 0,
        height: 0
      }),
      u = e.ref(-1),
      l = e.ref(-1),
      c = e.ref(0),
      p = e.ref(0),
      s = e.getCurrentInstance(),
      v = e.ref(-1),
      d = e.ref({
        tranX: 0,
        tranY: 0
      });
    e.watch((() => i.defaultImgList), (e => {
      ((null == e ? void 0 : e.length) && !a.value.length || i.uploaded) && m(e)
    }), {
      immediate: !0
    });
    const f = e.computed$1((() => a.value.filter((e => e.isVideo))));

    function m(e) {
      console.log("list", e), g(e),
        function(e) {
          d.value = {
            tranX: e % i.columns * (i.previewSize + i.gap),
            tranY: Math.floor(e / i.columns) * (i.previewSize + i.gap)
          };
          const {
            width: t,
            height: o
          } = function(e) {
            const t = e === i.maxCount ? e : e + 1,
              o = Math.ceil(t / i.columns);
            return {
              width: i.columns * i.previewSize + (i.columns - 1) * i.gap,
              height: o * i.previewSize + i.gap * (o - 1)
            }
          }(e);
          n.value.width = t, n.value.height = o
        }(a.value.length)
    }

    function g(e) {
      a.value = function(e, t = !0) {
        return e.map(((e, o) => {
          const r = (t ? 0 : a.value.length) + o;
          return {
            tranX: (i.previewSize + i.gap) * (r % i.columns),
            tranY: Math.floor(r / i.columns) * (i.previewSize + i.gap),
            src: e.url,
            cover: e.cover,
            id: e.id,
            key: r,
            name: e.name,
            isTop: e.isTop,
            isVideo: e.isVideo,
            isCover: e.isCover,
            cropImg: e.cropImg,
            cacheId: e.cacheId
          }
        }))
      }(e)
    }

    function h(e, t) {
      var o, s;
      if (l.value < 0) return;
      const {
        pageX: d,
        pageY: f
      } = e.touches[0], {
        top: m,
        left: g
      } = n.value;
      c.value = d - i.previewSize / 2 - g, p.value = f - i.previewSize / 2 - m + i.scrollTop;
      const h = function(e, t) {
        const o = a.value,
          r = (e, t) => {
            const o = Math.round(e / i.previewSize);
            return o >= t ? t - 1 : o < 0 ? 0 : o
          },
          n = i.columns * r(t, Math.ceil(o.length / i.columns)) + r(e, i.columns);
        return n >= o.length ? o.length - 1 : n
      }(c.value, p.value);
      t === h || u.value === t || (null == (o = a.value[t]) ? void 0 : o.isVideo) || (null == (s = a.value[h]) ? void 0 : s.isVideo) || (u.value = t, function(e, t) {
        const o = a.value;
        o.forEach((o => {
          e < t ? o.key > e && o.key <= t ? o.key-- : o.key === e && (o.key = t) : e > t && (o.key >= t && o.key < e ? o.key++ : o.key === e && (o.key = t))
        })), v.value = t, n = o, a.value = n.map((e => (e.tranX = (i.previewSize + i.gap) * (e.key % i.columns), e.tranY = Math.floor(e.key / i.columns) * (i.previewSize + i.gap), e))), r("updateImageList", y());
        var n
      }(t, h))
    }

    function w(e) {
      if (i.firstToCover) return e.tranX === f.value.length * i.previewSize && 0 === e.tranY
    }

    function y() {
      return [...a.value].sort(((e, t) => e.key - t.key)).map((e => ({
        id: e.id,
        name: e.name,
        url: e.src,
        isTop: e.isTop,
        isCover: e.isCover,
        cover: e.cover,
        isVideo: e.isVideo,
        cropImg: e.cropImg,
        cacheId: e.cacheId
      })))
    }

    function x() {
      r("afterSort", v.value), c.value = 0, p.value = 0, l.value = -1, u.value = -1, v.value = -1
    }

    function S() {
      r("upload")
    }
    return e.onMounted((() => {
      e.nextTick((() => {
        e.index.createSelectorQuery().in(s).select(".drag-container").boundingClientRect((({
          top: e,
          left: t
        }) => {
          n.value.left = t, n.value.top = e
        })).exec()
      }))
    })), o({
      formatData: g,
      formatList: m,
      recoventList: y
    }), (o, u) => e.e({
      a: e.f(a.value, ((o, a, u) => e.e({
        a: o.isVideo
      }, (o.isVideo, {}), {
        b: "606c8ab1-0-" + u,
        c: e.p({
          styles: {
            width: t.previewSize + "px",
            height: t.previewSize + "px"
          },
          src: o.cover || o.src,
          suffix: "" + (o.cacheId ? "" : "?imageView2/1/w/250/q/85"),
          mode: "aspectFill"
        }),
        d: e.t(o.name)
      }, t.cornerIcon ? {
        e: t.cornerIcon
      } : {}, {
        f: t.leftCornerIcon && o.isTop
      }, t.leftCornerIcon && o.isTop ? {
        g: t.leftCornerIcon
      } : {}, t.uploaded ? {
        h: e.o((e => function(e) {
          r("delete", e)
        }(a)))
      } : {}, {
        i: w(o)
      }, w(o) ? {
        j: t.isMask
      } : {}, {
        k: o.id,
        l: `translate(${a===l.value?c.value:o.tranX}px, ${a===l.value?p.value:o.tranY}px)`,
        m: a === l.value ? 10 : 1,
        n: e.o((e => function(e, t) {
          r("longpress");
          const {
            pageX: o,
            pageY: a
          } = e.touches[0], {
            top: u,
            left: s
          } = n.value;
          l.value = t, c.value = o - i.previewSize / 2 - s, p.value = a - i.previewSize / 2 - u + i.scrollTop
        }(e, a)), o.id),
        o: e.o((e => h(e, o.key)), o.id),
        p: e.o(x, o.id),
        q: e.o((e => r("click", o)), o.id)
      }))),
      b: t.cornerIcon,
      c: t.uploaded,
      d: t.previewSize + "px",
      e: t.previewSize + "px",
      f: t.uploaded && a.value.length < t.maxCount
    }, t.uploaded && a.value.length < t.maxCount ? {
      g: e.o(S),
      h: `translate(${d.value.tranX}px, ${d.value.tranY}px); width: ${t.previewSize}px; height: ${t.previewSize}px;`
    } : {}, {
      i: n.value.width + "px",
      j: n.value.height + "px"
    })
  }
});
var o = e._export_sfc(t, [
  ["__scopeId", "data-v-606c8ab1"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/sort/index.vue"]
]);
wx.createComponent(o);