var e = require("../@babel/runtime/helpers/interopRequireDefault");
Object.defineProperty(exports, "__esModule", {
  value: !0
}), exports.default = exports.GeocoderModel = void 0;
var r = e(require("../@babel/runtime/regenerator")),
  t = require("../@babel/runtime/helpers/asyncToGenerator"),
  a = require("../@babel/runtime/helpers/classCallCheck"),
  i = require("../@babel/runtime/helpers/createClass"),
  u = require("../@babel/runtime/helpers/inherits"),
  n = require("../@babel/runtime/helpers/createSuper"),
  s = e(require("./BaseModel")),
  o = require("../utils/icon"),
  c = e(require("../utils/RequestError")),
  l = (require("../libs/runtime.js"), function(e) {
    u(p, e);
    var s, l = n(p);

    function p() {
      return a(this, p), l.call(this)
    }
    return i(p, [{
      key: "getPois",
      value: (s = t(r.default.mark((function e(t) {
        var a, i;
        return r.default.wrap((function(e) {
          for (;;) switch (e.prev = e.next) {
            case 0:
              return e.prev = 0, e.next = 3, this.requestAPI.getExplore(t);
            case 3:
              if (0 !== (a = e.sent).status) {
                e.next = 10;
                break
              }
              return (i = a.data).forEach((function(e) {
                e.category && -1 !== e.category.indexOf("公交车站") ? e.icon = o.BUS_ICON : e.category && -1 !== e.category.indexOf("地铁站") ? e.icon = o.SUBWAY_ICON : e.icon = o.POI_ICON, e.city = e.ad_info.city
              })), e.abrupt("return", i);
            case 10:
              throw new c.default(a.message || "网络异常，请稍后重试", -1e3);
            case 11:
              e.next = 16;
              break;
            case 13:
              throw e.prev = 13, e.t0 = e.catch(0), e.t0;
            case 16:
            case "end":
              return e.stop()
          }
        }), e, this, [
          [0, 13]
        ])
      }))), function(e) {
        return s.apply(this, arguments)
      })
    }]), p
  }(s.default));
exports.GeocoderModel = l;
var p = new l;
exports.default = p;