Object.defineProperty(exports, "__esModule", {
  value: !0
}), exports.default = void 0;
var e = require("../@babel/runtime/helpers/createClass"),
  r = require("../@babel/runtime/helpers/classCallCheck"),
  t = require("../@babel/runtime/helpers/inherits"),
  u = require("../@babel/runtime/helpers/createSuper"),
  a = function(a) {
    t(l, a);
    var i = u(l);

    function l(e, t) {
      var u;
      return r(this, l), (u = i.call(this, e)).status = t, u
    }
    return e(l)
  }(require("../@babel/runtime/helpers/wrapNativeSuper")(Error));
exports.default = a;