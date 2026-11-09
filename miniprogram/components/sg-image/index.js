var e = require("../../common/vendor.js"),
  s = require("../../utils/customer-service.js");
const t = e.defineComponent({
  __name: "index",
  props: {
    src: String,
    mode: String,
    suffix: {
      type: String,
      default: ""
    },
    styles: {
      type: Object,
      default: () => ({})
    },
    showAudit: {
      type: Boolean,
      default: !1
    }
  },
  emits: ["click", "load", "error", "contact"],
  setup(t, {
    expose: r,
    emit: o
  }) {
    const c = t,
      u = e.ref(!1),
      a = e.computed$1((() => `${c.src}${c.suffix}`)),
      n = () => {
        o("click", c.src)
      },
      i = e => {
        o("load", e)
      },
      d = async e => {
        const s = await m();
        403 === s.statusCode && (u.value = !0), o("error", s)
      }, l = () => {
        s.openCustomerService()
      }, m = async s => {
        const t = s || a.value;
        try {
          const s = await e.index.request({
              url: t,
              method: "HEAD"
            }),
            r = s.statusCode || 0,
            o = r >= 200 && r < 300;
          return {
            success: o,
            statusCode: r,
            errMsg: o ? void 0 : `HTTP ${r}`,
            headers: s.header
          }
        } catch (e) {
          return {
            success: !1,
            errMsg: e.errMsg || e.message || "网络请求失败"
          }
        }
      };
    return r({
      checkImageUrl: m
    }), (s, r) => e.e({
      a: t.showAudit && u.value
    }, t.showAudit && u.value ? {
      b: e.o(l)
    } : t.src ? {
      d: e.s(t.styles),
      e: e.unref(a),
      f: t.mode,
      g: e.o(n),
      h: e.o(i),
      i: e.o(d)
    } : {}, {
      c: t.src
    })
  }
});
var r = e._export_sfc(t, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/sg-image/index.vue"]
]);
wx.createComponent(r);