var e = require("../common/vendor.js");
exports.showPhoneSheet = function(n) {
  return new Promise(((s, t) => {
    if (!n) return e.index.showToast({
      title: "未提供",
      icon: "none"
    }), t(new Error("未提供"));
    const i = n.split(",").map((e => e.trim()));
    1 === i.length ? e.index.makePhoneCall({
      phoneNumber: i[0],
      success: () => s(),
      fail: t
    }) : e.index.showActionSheet({
      title: "点击拨打电话",
      itemList: i,
      success: n => {
        e.index.makePhoneCall({
          phoneNumber: i[n.tapIndex],
          success: () => s(),
          fail: t
        })
      },
      fail: t
    })
  }))
};