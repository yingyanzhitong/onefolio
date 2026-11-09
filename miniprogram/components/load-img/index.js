var e = require("../../common/vendor.js"),
  r = require("../../utils/customer-service.js");
const t = e.defineComponent({
  __name: "index",
  props: {
    src: {
      type: String,
      required: !0
    },
    radio: {
      type: String,
      required: !1
    },
    width: {
      type: Number,
      required: !0
    },
    height: {
      type: Number,
      required: !1
    },
    gap: {
      type: String,
      required: !1
    },
    suffix: {
      type: String,
      required: !1,
      default: "?imageView2/2/w/1500/q/85"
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
  emits: ["click", "error", "contact"],
  setup(t, {
    emit: i
  }) {
    const o = t,
      u = e.ref(""),
      s = e.ref(!1),
      a = e.ref(!1),
      n = e.ref(1);

    function c() {
      setTimeout((() => {
        s.value = !0
      }), 50)
    }

    function d() {
      r.openCustomerService()
    }

    function h(r) {
      e.index.request({
        url: `${o.src}${o.suffix}`,
        method: "HEAD",
        success: e => {
          const r = e.statusCode || 0;
          403 !== r && 451 !== r || (a.value = !0, i("error", o.src))
        },
        fail: () => {}
      })
    }
    void 0 !== o.radio && null !== o.radio && +o.radio > 0 && (n.value = +o.radio);
    const l = e.computed$1((() => {
      const e = n.value > 0 ? n.value : 4 / 3,
        r = o.height ? 2 * Math.floor(o.width * o.height / (2 * o.width)) : Math.floor(o.width / e);
      return {
        width: o.width + "rpx",
        height: r + "rpx",
        marginBottom: (o.gap || 3) + "rpx"
      }
    }));
    return e.onBeforeMount((() => {
      if (o.height && o.height > 0) return u.value = `${o.src}${o.suffix}`, void(n.value = o.width / o.height);
      e.index.getImageInfo({
        src: `${o.src}${o.suffix}`,
        success({
          path: e,
          width: r,
          height: t
        }) {
          u.value = `${e}`, n.value = r / t
        },
        fail() {
          console.log(o.src + " load error")
        }
      })
    })), (r, o) => e.e({
      a: t.showAudit && a.value
    }, t.showAudit && a.value ? {
      b: e.o(d)
    } : e.e({
      c: !u.value
    }, (u.value, {}), {
      d: u.value
    }, u.value ? {
      e: u.value,
      f: s.value ? 1 : 0,
      g: e.o(c),
      h: e.o(h),
      i: e.o((e => i("click", t.src)))
    } : {}), {
      j: t.theme || "light",
      k: e.s(e.unref(l))
    })
  }
});
var i = e._export_sfc(t, [
  ["__scopeId", "data-v-53ba9c22"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/load-img/index.vue"]
]);
wx.createComponent(i);