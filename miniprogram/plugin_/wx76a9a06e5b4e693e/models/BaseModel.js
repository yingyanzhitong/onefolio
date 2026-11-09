var e = require("../@babel/runtime/helpers/interopRequireDefault");
Object.defineProperty(exports, "__esModule", {
  value: !0
}), exports.default = void 0;
var r = e(require("../@babel/runtime/regenerator")),
  t = require("../@babel/runtime/helpers/asyncToGenerator"),
  u = require("../@babel/runtime/helpers/classCallCheck"),
  a = require("../@babel/runtime/helpers/createClass"),
  n = require("../@babel/runtime/helpers/inherits"),
  i = require("../@babel/runtime/helpers/createSuper"),
  s = require("./RequestAPI"),
  l = e(require("../utils/EventEmitter")),
  o = e(require("../utils/RequestError")),
  c = (require("../libs/runtime.js"), function(e) {
    n(f, e);
    var l, c, p = i(f);

    function f() {
      var e;
      return u(this, f), (e = p.call(this)).requestAPI = s.requestAPI, e
    }
    return a(f, [{
      key: "handleMyLocation",
      value: (c = t(r.default.mark((function e(t) {
        var u;
        return r.default.wrap((function(e) {
          for (;;) switch (e.prev = e.next) {
            case 0:
              if (e.prev = 0, "我的位置" !== t.name) {
                e.next = 7;
                break
              }
              return e.next = 4, this.getLocation();
            case 4:
              u = e.sent, t.latitude = u.latitude, t.longitude = u.longitude;
            case 7:
              e.next = 17;
              break;
            case 9:
              if (e.prev = 9, e.t0 = e.catch(0), console.log("location error", e.t0), "getLocation:fail auth deny" !== e.t0.errMsg) {
                e.next = 16;
                break
              }
              throw new o.default("用户未授权位置服务", -1002);
            case 16:
              throw new o.default("GPS信号弱，请稍后再试", -1001);
            case 17:
              return e.abrupt("return", t);
            case 18:
            case "end":
              return e.stop()
          }
        }), e, this, [
          [0, 9]
        ])
      }))), function(e) {
        return c.apply(this, arguments)
      })
    }, {
      key: "getLocation",
      value: (l = t(r.default.mark((function e() {
        return r.default.wrap((function(e) {
          for (;;) switch (e.prev = e.next) {
            case 0:
              return e.next = 2, this.requestAPI.getLocation();
            case 2:
              return e.abrupt("return", e.sent);
            case 3:
            case "end":
              return e.stop()
          }
        }), e, this)
      }))), function() {
        return l.apply(this, arguments)
      })
    }]), f
  }(l.default));
exports.default = c;