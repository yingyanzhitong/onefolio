var e = require("../../../common/vendor.js"),
  s = require("../../../store/index.js"),
  r = require("../../../utils/toast.js"),
  t = require("../../../utils/storage.js");
require("../../../service/user.js"), require("../../../utils/constant.js"), require("../../../service/request.js"), require("../../../service/params-factory.js"), require("../../../utils/common.js"), require("../../../utils/format.js"), require("../../../service/createXcx.js"), require("../../../service/work.js"), require("../../../utils/mUtils.js"), require("../../../service/navigator.js"), Math || (i + o)();
const o = () => "../../popup/index.js",
  i = () => "../../m-input/index.js",
  u = e.defineComponent({
    __name: "index",
    setup(o) {
      const i = e.ref(!1),
        u = e.ref(""),
        n = e.ref(0);

      function a(e) {
        n.value = 180
      }

      function l() {
        n.value = 0
      }
      const c = "INDEX_CACHE_KEY",
        v = "00000",
        d = JSON.parse(t.storage.get(c) || "{}");

      function p() {
        var e, o;
        if ("" === u.value) return r.Toast("请输入密码");
        [v, null == (o = null == (e = s.store.state.showInfo) ? void 0 : e.visitorSetUp) ? void 0 : o.password].includes(u.value) ? (i.value = !1, d[s.store.state.userId] = u.value, t.storage.set(c, JSON.stringify(d))) : r.Toast("密码有误")
      }
      return e.onBeforeMount((() => {})), e.onMounted((() => {
        setTimeout((() => {
          var e, r, t, o;
          const u = d[s.store.state.userId];
          i.value = !(0 !== (null == (r = null == (e = s.store.state.showInfo) ? void 0 : e.visitorSetUp) ? void 0 : r.passwordAccessSwitch) || u && [v, null == (o = null == (t = s.store.state.showInfo) ? void 0 : t.visitorSetUp) ? void 0 : o.password].includes(u))
        }), 500)
      })), (s, r) => ({
        a: e.o(a),
        b: e.o(l),
        c: e.o((e => u.value = e)),
        d: e.p({
          placeholder: "请输入访问密码",
          "input-type": "number",
          "adjust-position": !1,
          styles: {
            backgroundColor: "#F5F5F5",
            height: "42px",
            borderRadius: "5px",
            fontSize: "14px"
          },
          modelValue: u.value
        }),
        e: e.o(p),
        f: u.value ? "" : 1,
        g: `translateY(-${n.value}px)`,
        h: e.o((e => i.value = e)),
        i: e.p({
          "click-mask-close": !1,
          "z-index": 9999,
          visible: i.value
        })
      })
    }
  });
var n = e._export_sfc(u, [
  ["__scopeId", "data-v-73044f6c"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/lib-comp/pwd-with-visite/index.vue"]
]);
wx.createComponent(n);