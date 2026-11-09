var t = require("../store/index.js"),
  o = require("../utils/constant.js"),
  e = require("../utils/storage.js"),
  i = require("../service/show-work.js"),
  a = require("../utils/common.js");

function s(i) {
  const {
    token: a,
    visitorWechatInfo: s
  } = i;
  e.storage.set(o.TOKEN_STR, a), t.store.commit("setShowUserInfo", {
    nickname: s.nickName,
    avatar: s.avatarUrl,
    mobile: s.phone,
    uuid: s.id
  })
}
exports.useVisitorLogin = function() {
  return {
    fetchVisitorLoginData: async function(t) {
      const o = null != t ? t : await a.getWxCode();
      try {
        return (await i.wxLogin(o)).data
      } catch (t) {
        if (503 === (null == t ? void 0 : t.code)) throw t;
        console.log("wxLogin 失败，降级 saveWxInfo", t);
        const o = await a.getWxCode();
        return (await i.saveWxInfo({
          code: o,
          source: 0
        })).data
      }
    },
    reLoginVisitor: async function() {
      e.storage.set(o.TOKEN_STR, "");
      const t = await a.getWxCode();
      let n;
      try {
        n = (await i.wxLogin(t)).data
      } catch (t) {
        console.log("reLoginVisitor wxLogin 失败，降级 saveWxInfo", t);
        const o = await a.getWxCode();
        n = (await i.saveWxInfo({
          code: o,
          source: 0
        })).data
      }
      s(n)
    },
    persistVisitorLogin: s
  }
};