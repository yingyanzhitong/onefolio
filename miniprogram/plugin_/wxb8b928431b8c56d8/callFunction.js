Object.defineProperty(exports, "__esModule", {
  value: !0
}), exports.callAuthorizeFunction = function(e, r) {
  return a.apply(this, arguments)
}, exports.callFunction = function(e, r) {
  return n.apply(this, arguments)
};
var e = require("./@babel/runtime/helpers/regeneratorRuntime"),
  r = require("./@babel/runtime/helpers/objectSpread2"),
  t = require("./@babel/runtime/helpers/asyncToGenerator");

function n() {
  return (n = t(e().mark((function t(n, a) {
    var u;
    return e().wrap((function(e) {
      for (;;) switch (e.prev = e.next) {
        case 0:
          return e.next = 1, wx.cloud.callFunction({
            name: "thirdparty-svrkit",
            data: r({
              action: n
            }, a)
          });
        case 1:
          if ((u = e.sent).result) {
            e.next = 2;
            break
          }
          throw new Error("request cloud-function ".concat(n, " failed ").concat(u.errMsg));
        case 2:
          if (0 === u.result.ret) {
            e.next = 3;
            break
          }
          throw new Error("request cloud-function ".concat(n, " failed: ").concat(u.result.msg, " ").concat(u.result.ret));
        case 3:
          return e.abrupt("return", u.result.body);
        case 4:
        case "end":
          return e.stop()
      }
    }), t)
  })))).apply(this, arguments)
}

function a() {
  return (a = t(e().mark((function t(n, a) {
    var u, c;
    return e().wrap((function(e) {
      for (;;) switch (e.prev = e.next) {
        case 0:
          return e.next = 1, wx.cloud.callFunction({
            name: "authorize-svrkit",
            data: r({
              action: n
            }, a)
          });
        case 1:
          if ((u = e.sent).result) {
            e.next = 2;
            break
          }
          throw new Error("request cloud-function ".concat(n, " failed ").concat(u.errMsg));
        case 2:
          if (c = u.result.ret, "AuthorizeComponent" !== n) {
            e.next = 4;
            break
          }
          if (-123 !== c) {
            e.next = 3;
            break
          }
          return e.abrupt("return", {
            ret: c
          });
        case 3:
          if (-103 !== c) {
            e.next = 4;
            break
          }
          return e.abrupt("return", {
            ret: 0
          });
        case 4:
          if (0 === c) {
            e.next = 5;
            break
          }
          throw new Error("request cloud-function ".concat(n, " failed: ").concat(u.result.msg, " ").concat(u.result.ret));
        case 5:
          return e.abrupt("return", u.result.body);
        case 6:
        case "end":
          return e.stop()
      }
    }), t)
  })))).apply(this, arguments)
}