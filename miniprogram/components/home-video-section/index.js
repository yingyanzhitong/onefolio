var e = require("../../common/vendor.js"),
  r = require("../../store/index.js");
require("../../service/user.js"), require("../../utils/constant.js"), require("../../utils/storage.js"), require("../../service/request.js"), require("../../utils/toast.js"), require("../../service/params-factory.js"), require("../../utils/common.js"), require("../../utils/format.js"), require("../../service/createXcx.js"), require("../../service/work.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js");
const o = e.defineComponent({
  __name: "index",
  props: {
    dark: {
      type: Boolean,
      required: !1,
      default: !1
    },
    flush: {
      type: Boolean,
      required: !1,
      default: !1
    }
  },
  setup(o, {
    expose: t
  }) {
    const n = "homeVideoSection",
      s = e.getCurrentInstance(),
      u = e.ref(!1);
    let i = null;
    const a = e.computed$1((() => r.store.getters.homeVideoUrl || "")),
      c = e.computed$1((() => r.store.getters.homeVideoPosterUrl || ""));

    function l() {
      i || (i = e.index.createVideoContext(n, null == s ? void 0 : s.proxy)), i.play()
    }

    function d() {
      null == i || i.pause(), u.value = !1
    }

    function f() {
      u.value ? d() : l()
    }

    function v() {
      u.value = !0
    }

    function p() {
      u.value = !1
    }

    function m() {
      u.value = !1
    }

    function q() {
      u.value = !1
    }
    return e.onMounted((() => {
      i = e.index.createVideoContext(n, null == s ? void 0 : s.proxy)
    })), e.onHide((() => {
      d()
    })), e.onBeforeUnmount((() => {
      d(), i = null
    })), t({
      play: l,
      pause: d
    }), (r, t) => ({
      a: n,
      b: e.unref(a),
      c: e.unref(c),
      d: e.o(v),
      e: e.o(p),
      f: e.o(m),
      g: e.o(q),
      h: !u.value,
      i: e.o(f),
      j: e.n({
        dark: o.dark,
        flush: o.flush
      })
    })
  }
});
var t = e._export_sfc(o, [
  ["__scopeId", "data-v-0dade578"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/home-video-section/index.vue"]
]);
wx.createComponent(t);