var e = require("../../common/vendor.js");
const o = e.defineComponent({
  __name: "index",
  props: {
    src: {
      type: String,
      default: ""
    },
    autoPlay: {
      type: Boolean,
      default: !1
    },
    modid: {
      type: String,
      default: ""
    },
    controls: {
      type: Boolean,
      default: !1
    }
  },
  emits: ["play", "pause"],
  setup(o, {
    expose: n,
    emit: l
  }) {
    const t = o,
      a = e.getCurrentInstance(),
      u = e.ref(!!t.autoPlay);
    let c = null;

    function d() {
      u.value ? null == c || c.pause() : null == c || c.play(), u.value = !u.value
    }

    function i() {
      u.value = !0, l("play")
    }

    function s() {
      u.value = !1, l("pause")
    }

    function r() {
      u.value = !1
    }
    return e.onMounted((() => {
      c = e.index.createVideoContext(t.modid, null == a ? void 0 : a.proxy)
    })), n({
      play: async function() {
        console.log("play", t.modid, !u.value, null == c ? void 0 : c.play), c || (c = e.index.createVideoContext(t.modid, null == a ? void 0 : a.proxy)), u.value || (null == c || c.play(), u.value = !0)
      },
      pause: function() {
        null == c || c.pause(), u.value = !1
      }
    }), (n, l) => e.e({
      a: !u.value,
      b: o.controls,
      c: o.modid,
      d: o.src,
      e: o.autoPlay,
      f: e.o(i),
      g: e.o(s),
      h: e.o(r),
      i: !o.controls
    }, o.controls ? {} : {
      j: !u.value
    }, {
      k: e.o(d)
    })
  }
});
var n = e._export_sfc(o, [
  ["__scopeId", "data-v-39bcd746"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/video-player/index.vue"]
]);
wx.createComponent(n);