var e = require("../service/show-work.js"),
  o = require("../store/index.js"),
  t = require("../utils/common.js"),
  r = require("../common/vendor.js");
exports.useGetMobile = function() {
  const s = r.ref(),
    i = r.computed$1((() => {
      var e, t;
      return !Boolean(null == (e = o.store.state.showUserInfo) ? void 0 : e.mobile) && 0 === (null == (t = o.store.state.showInfo) ? void 0 : t.visitorSetUp.isPhone)
    }));
  return r.onBeforeMount((async () => {
    s.value = await t.getWxCode()
  })), {
    isNeedGetMobile: i,
    getMobile: async t => {
      if ("getPhoneNumber:ok" !== t.detail.errMsg) return;
      const {
        encryptedData: r,
        iv: i
      } = t.detail, {
        data: n
      } = await e.bindWxUser({
        code: s.value,
        encryptedData: r,
        iv: i
      });
      o.store.commit("setShowUserInfo", {
        ...o.store.state.showUserInfo,
        mobile: n
      })
    }
  }
};