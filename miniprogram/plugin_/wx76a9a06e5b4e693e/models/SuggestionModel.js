var e = require("../@babel/runtime/helpers/interopRequireDefault");
Object.defineProperty(exports, "__esModule", {
  value: !0
}), exports.default = exports.SuggestionModel = void 0;
var r = e(require("../@babel/runtime/regenerator")),
  t = require("../@babel/runtime/helpers/createForOfIteratorHelper"),
  i = require("../@babel/runtime/helpers/objectSpread2"),
  a = require("../@babel/runtime/helpers/asyncToGenerator"),
  u = require("../@babel/runtime/helpers/classCallCheck"),
  s = require("../@babel/runtime/helpers/createClass"),
  n = require("../@babel/runtime/helpers/inherits"),
  l = require("../@babel/runtime/helpers/createSuper"),
  o = e(require("./BaseModel")),
  c = require("../utils/icon"),
  p = e(require("../utils/RequestError")),
  b = (require("../libs/runtime.js"), function(e) {
    n(f, e);
    var o, b = l(f);

    function f() {
      return u(this, f), b.call(this)
    }
    return s(f, [{
      key: "getSuggestions",
      value: (o = a(r.default.mark((function e(a) {
        var u, s, n;
        return r.default.wrap((function(e) {
          for (;;) switch (e.prev = e.next) {
            case 0:
              return a = i({
                get_subpois: 1,
                page_index: 1,
                page_size: 20
              }, a), e.prev = 1, e.next = 4, this.requestAPI.getSuggestions(a);
            case 4:
              if (0 !== (u = e.sent).status) {
                e.next = 13;
                break
              }
              return s = u.data, n = u.sub_pois, s.forEach((function(e) {
                1 === e.type || 3 === e.type ? e.icon = c.BUS_ICON : 2 === e.type ? e.icon = c.SUBWAY_ICON : e.icon = c.POI_ICON
              })), n.forEach((function(e) {
                var r, i = e.parent_id,
                  a = t(s);
                try {
                  for (a.s(); !(r = a.n()).done;) {
                    var u = r.value;
                    if (u.id === i) {
                      u.subPois = u.subPois || [], e.allTitle = "".concat(u.title, "-").concat(e.title), u.subPois.push(e);
                      break
                    }
                  }
                } catch (e) {
                  a.e(e)
                } finally {
                  a.f()
                }
              })), e.abrupt("return", u);
            case 13:
              throw new p.default(u.message || "网络异常，请稍后重试", -1e3);
            case 14:
              e.next = 19;
              break;
            case 16:
              throw e.prev = 16, e.t0 = e.catch(1), e.t0;
            case 19:
            case "end":
              return e.stop()
          }
        }), e, this, [
          [1, 16]
        ])
      }))), function(e) {
        return o.apply(this, arguments)
      })
    }]), f
  }(o.default));
exports.SuggestionModel = b;
var f = new b;
exports.default = f;