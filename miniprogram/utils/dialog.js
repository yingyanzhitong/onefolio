var e = require("../common/vendor.js"),
  t = {
    alert: t => new Promise(((s, i) => {
      t.title && !t.message && (t.message = t.title, t.title = ""), e.index.showModal({
        title: t.title || "",
        content: t.message || "",
        showCancel: !1,
        confirmText: t.confirmButtonText || "确定",
        success(e) {
          e.confirm ? s(1) : i()
        },
        fail: i
      })
    })),
    confirm: t => new Promise(((s, i) => {
      t.title && !t.message && (t.message = t.title, t.title = ""), e.index.showModal({
        title: t.title || "",
        content: t.message || "",
        showCancel: !0,
        cancelText: t.cancelButtonText || "取消",
        confirmText: t.confirmButtonText || "确定",
        success(e) {
          e.confirm ? s(1) : i()
        },
        fail: i
      })
    }))
  };
exports.dialog = t;