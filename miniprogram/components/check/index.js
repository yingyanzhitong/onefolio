var e = require("../../common/vendor.js"),
  s = require("../../store/index.js"),
  r = require("../../utils/phone.js"),
  t = require("../../utils/toast.js");
require("../../service/user.js"), require("../../utils/constant.js"), require("../../utils/storage.js"), require("../../service/request.js"), require("../../service/params-factory.js"), require("../../utils/common.js"), require("../../utils/format.js"), require("../../service/createXcx.js"), require("../../service/work.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js"), Math || o();
const o = () => "../popup/index.js",
  i = e.defineComponent({
    __name: "index",
    setup(o) {
      const i = e.ref(!1);
      let u = 0,
        n = null;

      function a() {
        var e;
        const {
          contactMobile: o
        } = (null == (e = s.store.state.showInfo) ? void 0 : e.homeInfo) || {};
        if (!o) return t.Toast("未提供");
        r.showPhoneSheet(o)
      }

      function c() {
        e.index.redirectTo({
          url: "/pages/index/index",
          success: () => {
            s.store.commit("setIsShare", !1)
          }
        })
      }

      function l() {
        u++, n && clearTimeout(n), n = setTimeout((() => {
          u = 0
        }), 2e3);
        0 === 5 - u && (u = 0, e.index.navigateTo({
          url: "/pages/common/visite/index"
        }))
      }
      return e.watch((() => {
        var e;
        return [s.store.state.showInfo, s.store.state.isShare, null == (e = s.store.state.userInfo) ? void 0 : e.uuid, s.store.state.userId]
      }), (() => {
        const e = s.store.state.showInfo;
        if (!e) return void(i.value = !1);
        if (!s.store.state.userId) return void(i.value = !1);
        if (!s.store.state.isShare || s.store.getters.isSelf) return void(i.value = !1);
        const r = [1, 5].includes(Number(e.memberStatus));
        i.value = r
      }), {
        immediate: !0
      }), (s, r) => ({
        a: e.o(a),
        b: e.o(c),
        c: e.o(l),
        d: e.o((e => i.value = e)),
        e: e.p({
          type: "center",
          clickMaskClose: !1,
          maskStyles: {
            backdropFilter: "blur(24rpx)"
          },
          visible: i.value
        })
      })
    }
  });
var u = e._export_sfc(i, [
  ["__scopeId", "data-v-b01414aa"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/check/index.vue"]
]);
wx.createComponent(u);