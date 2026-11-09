var n = require("../common/vendor.js");
let i = !1;

function o(o) {
  n.index.showToast({
    title: o,
    icon: "none"
  }), i = !1
}
o.success = function(o) {
  n.index.showToast({
    title: o,
    icon: "success"
  }), i = !1
}, o.loading = function(o = "请稍后") {
  n.index.showLoading({
    title: o,
    mask: !0
  }), i = !0
}, o.hideLoading = function() {
  i && (n.index.hideLoading({
    success: function() {}
  }), i = !1)
}, exports.Toast = o;