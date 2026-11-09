Object.defineProperty(exports, "__esModule", {
  value: !0
}), exports.default = void 0;
var e = require("../@babel/runtime/helpers/createForOfIteratorHelper"),
  t = require("../@babel/runtime/helpers/classCallCheck"),
  n = require("../@babel/runtime/helpers/createClass"),
  r = function() {
    function r() {
      t(this, r), this.events = []
    }
    return n(r, [{
      key: "on",
      value: function(e, t) {
        if ("function" != typeof t) throw new Error("fn must be a function");
        (this.events.hasOwnProperty(e) ? this.events[e] : this.events[e] = []).push(t)
      }
    }, {
      key: "emit",
      value: function(t) {
        if (t in this.events) {
          for (var n = arguments.length, r = new Array(n > 1 ? n - 1 : 0), i = 1; i < n; i++) r[i - 1] = arguments[i];
          var s, o = e(this.events[t]);
          try {
            for (o.s(); !(s = o.n()).done;) {
              var u = s.value;
              u.apply(void 0, r)
            }
          } catch (e) {
            o.e(e)
          } finally {
            o.f()
          }
        }
      }
    }, {
      key: "off",
      value: function(e, t) {
        if ("function" != typeof t) throw new Error("fn must be a function");
        e in this.events && (this.events[e] = this.events[e] && this.events[e].filter((function(e) {
          return e !== t
        })))
      }
    }]), r
  }();
exports.default = r;