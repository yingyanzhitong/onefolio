var e = require("../../common/vendor.js");
Math || o();
const o = () => "../popup/index.js",
  n = e.defineComponent({
    __name: "index",
    setup(o, {
      expose: n
    }) {
      const t = e.ref(!1),
        s = e.ref(0);
      return n({
        setShow: function(e) {
          t.value = e
        },
        setNum: function(e) {
          s.value = e
        }
      }), (o, n) => ({
        a: e.t(s.value),
        b: s.value + "%",
        c: e.o((e => t.value = e)),
        d: e.p({
          type: "center",
          clickMaskClose: !1,
          visible: t.value
        })
      })
    }
  });
var t = e._export_sfc(n, [
  ["__scopeId", "data-v-73c92333"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/uploadPop/index.vue"]
]);
wx.createComponent(t);