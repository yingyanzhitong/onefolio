var i = require("../../../common/vendor.js"),
  r = require("../../../utils/customer-service.js");
const e = i.defineComponent({
  __name: "index",
  props: {
    list: {
      type: Array,
      required: !0
    },
    hasMore: {
      type: Boolean,
      required: !1
    },
    suffix: {
      type: String,
      required: !0
    },
    theme: {
      type: String,
      required: !1
    },
    showAudit: {
      type: Boolean,
      required: !1
    }
  },
  emits: ["click", "error"],
  setup(e, {
    emit: n
  }) {
    const t = e,
      o = i.ref([]),
      u = i.ref({}),
      c = i.ref({}),
      l = i.ref(0);

    function s(i) {
      setTimeout((() => {
        u.value = {
          ...u.value,
          [i]: !0
        }
      }), 50)
    }

    function h(r) {
      const e = r + (t.suffix || "");
      i.index.request({
        url: e,
        method: "HEAD",
        success: i => {
          const e = i.statusCode || 0;
          403 !== e && 451 !== e || (c.value = {
            ...c.value,
            [r]: !0
          }, n("error", r))
        },
        fail: () => {}
      })
    }

    function g() {
      r.openCustomerService()
    }
    const a = i.computed$1((() => {
        const i = t.list || [],
          r = [];
        for (const e of i) {
          const i = "string" == typeof e ? e : null == e ? void 0 : e.src;
          if (!i) continue;
          const n = "object" == typeof e && null != (null == e ? void 0 : e.width) ? Number(e.width) : void 0,
            t = "object" == typeof e && null != (null == e ? void 0 : e.height) ? Number(e.height) : void 0;
          r.push({
            url: i,
            width: void 0 !== n && Number.isFinite(n) && n > 0 ? n : void 0,
            height: void 0 !== t && Number.isFinite(t) && t > 0 ? t : void 0
          })
        }
        return r
      })),
      f = i.computed$1((() => a.value.map((i => i.url)))),
      d = i.computed$1((() => f.value.length > 0 && 0 === o.value.length));

    function v() {
      return a.value.map((i => {
        return null != i.width && null != i.height && i.width > 0 && i.height > 0 ? (r = i.url, e = i.width, n = i.height, {
          url: r + (t.suffix || ""),
          width: e,
          height: n,
          isVertical: n > e,
          originSrc: r
        }) : (console.warn(`[CompositionImg] 图片缺少宽高信息: ${i.url}`), function(i) {
          return {
            url: i + (t.suffix || ""),
            width: 9,
            height: 16,
            isVertical: !0,
            originSrc: i
          }
        }(i.url));
        var r, e, n
      }))
    }

    function m() {
      const i = f.value,
        r = ++l.value;
      if (!i.length) return o.value = [], u.value = {}, void(c.value = {});
      const e = v();
      r === l.value && (o.value = function(i, r) {
        if (!r.length) return i;
        const e = i.slice();
        for (let i = 0; i < r.length && i < e.length; i++) r[i].originSrc === e[i].originSrc && (e[i] = {
          ...e[i],
          url: r[i].url
        });
        return e
      }(e, o.value))
    }
    m(), i.watch((() => f.value.join("") + "" + (t.suffix || "")), m);
    const p = i.computed$1((() => {
      const i = o.value;
      if (!i.length) return [];
      const r = [];
      let e = 0;
      for (; e < i.length;) {
        const n = i[e];
        if (!n) {
          console.warn(`[CompositionImg] 跳过无效图片项，索引: ${e}`), e += 1;
          continue
        }
        const t = i[e + 1];
        n.isVertical && (null == t ? void 0 : t.isVertical) ? (r.push([n, t]), e += 2) : (r.push([n]), e += 1)
      }
      return r
    }));

    function S(i) {
      return 2 === i.length ? i[0].originSrc + "|" + i[1].originSrc : i[0].originSrc
    }

    function w(i) {
      const r = i.height || 1;
      return (i.width || 1) / r
    }

    function x(i) {
      const r = w(i[0]) + w(i[1]);
      if (r <= 0) return {};
      return {
        height: Math.round(748 / r) + "rpx"
      }
    }

    function b(i) {
      const r = i[0],
        e = (null == r ? void 0 : r.width) || 1,
        n = (null == r ? void 0 : r.height) || 1;
      if (e <= 0 || n <= 0) return {};
      return {
        height: Math.round(750 * n / e) + "rpx"
      }
    }

    function y(i, r) {
      const e = w(i[0]),
        n = w(i[1]),
        t = e + n;
      if (t <= 0) return {};
      return {
        width: `${100*(0===r?e/t:n/t)}%`,
        flexShrink: "0",
        ...0 === r ? {
          marginRight: "2rpx"
        } : {}
      }
    }
    return (r, t) => i.e({
      a: i.unref(d)
    }, i.unref(d) ? {} : {
      b: i.f(i.unref(p), ((r, t, o) => i.e({
        a: 2 === r.length
      }, 2 === r.length ? {
        b: i.f(r, ((o, l, a) => i.e({
          a: e.showAudit && c.value[o.originSrc]
        }, e.showAudit && c.value[o.originSrc] ? {
          b: i.o(g)
        } : {
          c: u.value[o.originSrc] ? 1 : "",
          d: o.originSrc,
          e: o.url,
          f: u.value[o.originSrc] ? 1 : 0,
          g: i.o((i => s(o.originSrc)), o.originSrc),
          h: i.o((i => h(o.originSrc)), o.originSrc),
          i: i.o((i => n("click", o.originSrc)), o.originSrc)
        }, {
          j: t + "-" + l,
          k: i.s(y(r, l))
        }))),
        c: i.s(x(r))
      } : i.e({
        d: e.showAudit && c.value[r[0].originSrc]
      }, e.showAudit && c.value[r[0].originSrc] ? {
        e: i.o(g)
      } : {
        f: u.value[r[0].originSrc] ? 1 : "",
        g: r[0].originSrc,
        h: r[0].url,
        i: u.value[r[0].originSrc] ? 1 : 0,
        j: i.o((i => s(r[0].originSrc)), r[0].originSrc),
        k: i.o((i => h(r[0].originSrc)), r[0].originSrc),
        l: i.o((i => n("click", r[0].originSrc)), r[0].originSrc)
      }, {
        m: i.s(b(r))
      }), {
        n: S(r)
      })))
    }, {
      c: e.theme || "light"
    })
  }
});
var n = i._export_sfc(e, [
  ["__scopeId", "data-v-64b60cfb"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/lib-comp/composition-img/index.vue"]
]);
wx.createComponent(n);