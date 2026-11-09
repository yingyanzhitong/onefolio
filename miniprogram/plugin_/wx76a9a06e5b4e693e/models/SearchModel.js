var e = require("../@babel/runtime/helpers/interopRequireDefault");
Object.defineProperty(exports, "__esModule", {
  value: !0
}), exports.default = exports.SearchModel = void 0;
var r = e(require("../@babel/runtime/regenerator")),
  t = require("../@babel/runtime/helpers/objectSpread2"),
  a = require("../@babel/runtime/helpers/asyncToGenerator"),
  u = require("../@babel/runtime/helpers/classCallCheck"),
  i = require("../@babel/runtime/helpers/createClass"),
  n = require("../@babel/runtime/helpers/inherits"),
  s = require("../@babel/runtime/helpers/createSuper"),
  l = e(require("./BaseModel")),
  c = require("../utils/icon"),
  o = e(require("../utils/RequestError")),
  p = (require("../libs/runtime.js"), function(e) {
    n(h, e);
    var l, p = s(h);

    function h() {
      return u(this, h), p.call(this)
    }
    return i(h, [{
      key: "getSearch",
      value: (l = a(r.default.mark((function e(a) {
        var u, i;
        return r.default.wrap((function(e) {
          for (;;) switch (e.prev = e.next) {
            case 0:
              return e.prev = 0, a = t({}, a), e.next = 4, this.requestAPI.getSearch(a);
            case 4:
              if (0 !== (u = e.sent).status) {
                e.next = 11;
                break
              }
              return (i = u.data).forEach((function(e) {
                1 === e.type || 3 === e.type ? e.icon = c.BUS_ICON : 2 === e.type ? e.icon = c.SUBWAY_ICON : e.icon = c.POI_ICON, e.city = e.ad_info.city
              })), e.abrupt("return", i);
            case 11:
              throw new o.default(u.message || "网络异常，请稍后重试", -1e3);
            case 12:
              e.next = 17;
              break;
            case 14:
              throw e.prev = 14, e.t0 = e.catch(0), e.t0;
            case 17:
            case "end":
              return e.stop()
          }
        }), e, this, [
          [0, 14]
        ])
      }))), function(e) {
        return l.apply(this, arguments)
      })
    }]), h
  }(l.default));
exports.SearchModel = p;
var h = new p;
exports.default = h;