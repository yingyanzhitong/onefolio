var o = require("../common/vendor.js");
exports.useLogin = function() {
  const n = o.ref();
  return {
    goToShowLogin: function(o) {
      var e, u;
      o ? (null == o ? void 0 : o.code) >= 10001 && (null == o ? void 0 : o.code) <= 10007 && (null == (e = n.value) || e.showLogin()) : null == (u = n.value) || u.showLogin()
    },
    loginRef: n
  }
};