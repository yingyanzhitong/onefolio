var e = require("../../common/vendor.js");
Math || o();
const o = () => "../video-player/index.js",
  r = e.defineComponent({
    __name: "index",
    props: {
      src: {
        type: String,
        required: !0
      },
      modid: {
        type: String,
        default: "video-player"
      },
      controls: {
        type: Boolean,
        default: !0
      },
      coverUrl: {
        type: String,
        default: ""
      }
    },
    emits: ["play"],
    setup(o, {
      expose: r,
      emit: t
    }) {
      const a = e.ref(null),
        n = e.ref(!0);

      function l() {
        n.value = !1, a.value && a.value.play()
      }

      function c() {
        t("play")
      }
      return r({
        pause: function() {
          var e;
          null == (e = a.value) || e.pause()
        }
      }), (r, t) => e.e({
        a: e.sr(a, "2a24b4a6-0", {
          k: "videoPlayerRef"
        }),
        b: e.o(c),
        c: e.p({
          src: o.src,
          modid: o.modid,
          controls: o.controls
        }),
        d: o.coverUrl && n.value
      }, o.coverUrl && n.value ? {
        e: o.coverUrl,
        f: e.o(l)
      } : {})
    }
  });
var t = e._export_sfc(r, [
  ["__scopeId", "data-v-2a24b4a6"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/video-player-with-cover/index.vue"]
]);
wx.createComponent(t);