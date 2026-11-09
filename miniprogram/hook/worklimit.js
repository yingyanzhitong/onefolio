var e = require("../common/vendor.js"),
  t = require("../store/index.js"),
  r = require("../service/work.js"),
  i = require("../utils/constant.js"),
  n = require("../utils/dialog.js");
const s = 3;
exports.useWorkLimit = function() {
  const o = e.ref(0);
  return {
    checkCanCreate: async function() {
      try {
        const a = t.store.state.vipInfo;
        if (await async function() {
            const {
              data: e
            } = await r.getWorkTotal();
            o.value = e
          }(), (a === i.VIPLEVELIDMAP.UNOPEN || a === i.VIPLEVELIDMAP.DATELINE) && o.value >= s) return await n.dialog.confirm({
          title: "会员特权",
          message: `非VIP最多创建${s}个作品，开通会员后可继续上传`,
          confirmButtonText: "立即开通"
        }), e.index.navigateTo({
          url: "/pages/sub-msg/vip-center/index"
        }), Promise.reject()
      } catch (e) {
        return Promise.reject()
      }
    }
  }
};