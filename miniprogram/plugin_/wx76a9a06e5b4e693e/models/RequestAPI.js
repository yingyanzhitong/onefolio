var e = require("../@babel/runtime/helpers/interopRequireDefault");
Object.defineProperty(exports, "__esModule", {
  value: !0
}), exports.requestAPI = exports.default = void 0;
var t = require("../@babel/runtime/helpers/objectSpread2"),
  r = e(require("../@babel/runtime/regenerator")),
  n = require("../@babel/runtime/helpers/asyncToGenerator"),
  a = require("../@babel/runtime/helpers/classCallCheck"),
  u = require("../@babel/runtime/helpers/createClass"),
  s = e(require("../utils/request")),
  i = e(require("../utils/RequestError")),
  c = s.default.get,
  o = (require("../libs/runtime"), function() {
    function e() {
      var t = arguments.length > 0 && void 0 !== arguments[0] ? arguments[0] : {};
      a(this, e), this.key = t.key || ""
    }
    var s, o, p, l, h, f;
    return u(e, [{
      key: "setKey",
      value: function(e) {
        this.key = e || ""
      }
    }, {
      key: "getKey",
      value: function() {
        return this.key
      }
    }, {
      key: "wxPromise",
      value: function(e) {
        var t = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : {};
        return new Promise((function(r, n) {
          t.success = function(e) {
            r(e)
          }, t.fail = function(e) {
            n(e)
          }, wx[e](t)
        }))
      }
    }, {
      key: "getLocation",
      value: (f = n(r.default.mark((function e() {
        var t;
        return r.default.wrap((function(e) {
          for (;;) switch (e.prev = e.next) {
            case 0:
              return e.prev = 0, e.next = 3, this.wxPromise("getLocation", {
                type: "gcj02"
              });
            case 3:
              return t = e.sent, e.abrupt("return", t);
            case 7:
              if (e.prev = 7, e.t0 = e.catch(0), "getLocation:fail auth deny" !== e.t0.errMsg && "getLocation:fail authorize no response" !== e.t0.errMsg) {
                e.next = 13;
                break
              }
              throw new i.default("无法定位，请授权位置服务", -1002);
            case 13:
              throw new i.default("GPS信号弱，请稍后再试", -1001);
            case 14:
            case "end":
              return e.stop()
          }
        }), e, this, [
          [0, 7]
        ])
      }))), function() {
        return f.apply(this, arguments)
      })
    }, {
      key: "geocoder",
      value: (h = n(r.default.mark((function e(n) {
        return r.default.wrap((function(e) {
          for (;;) switch (e.prev = e.next) {
            case 0:
              return e.prev = 0, n = t({
                key: this.key
              }, n), e.next = 4, c("https://apis.map.qq.com/ws/geocoder/v1", n);
            case 4:
              return e.abrupt("return", e.sent);
            case 7:
              throw e.prev = 7, e.t0 = e.catch(0), e.t0;
            case 10:
            case "end":
              return e.stop()
          }
        }), e, this, [
          [0, 7]
        ])
      }))), function(e) {
        return h.apply(this, arguments)
      })
    }, {
      key: "getExplore",
      value: (l = n(r.default.mark((function e(n) {
        return r.default.wrap((function(e) {
          for (;;) switch (e.prev = e.next) {
            case 0:
              return e.prev = 0, n = t({
                key: this.key
              }, n), e.next = 4, c("https://apis.map.qq.com/ws/place/v1/explore", n);
            case 4:
              return e.abrupt("return", e.sent);
            case 7:
              throw e.prev = 7, e.t0 = e.catch(0), e.t0;
            case 10:
            case "end":
              return e.stop()
          }
        }), e, this, [
          [0, 7]
        ])
      }))), function(e) {
        return l.apply(this, arguments)
      })
    }, {
      key: "getSuggestions",
      value: (p = n(r.default.mark((function e(n) {
        return r.default.wrap((function(e) {
          for (;;) switch (e.prev = e.next) {
            case 0:
              return e.prev = 0, n = t({
                key: this.key
              }, n), e.next = 4, c("https://apis.map.qq.com/ws/place/v1/suggestion", n);
            case 4:
              return e.abrupt("return", e.sent);
            case 7:
              throw e.prev = 7, e.t0 = e.catch(0), e.t0;
            case 10:
            case "end":
              return e.stop()
          }
        }), e, this, [
          [0, 7]
        ])
      }))), function(e) {
        return p.apply(this, arguments)
      })
    }, {
      key: "getSearch",
      value: (o = n(r.default.mark((function e(n) {
        return r.default.wrap((function(e) {
          for (;;) switch (e.prev = e.next) {
            case 0:
              return e.prev = 0, n = t({
                key: this.key
              }, n), e.next = 4, c("https://apis.map.qq.com/ws/place/v1/search", n);
            case 4:
              return e.abrupt("return", e.sent);
            case 7:
              throw e.prev = 7, e.t0 = e.catch(0), e.t0;
            case 10:
            case "end":
              return e.stop()
          }
        }), e, this, [
          [0, 7]
        ])
      }))), function(e) {
        return o.apply(this, arguments)
      })
    }, {
      key: "sendPv",
      value: function(e) {
        try {
          var r;
          try {
            r = wx.getAccountInfoSync().miniProgram.appId
          } catch (e) {
            r = ""
          }
          return e = t({
            key: this.key,
            appid: "miniprogram_plugin",
            logid: "choose_location",
            miniappid: r,
            userid: this._getUserId()
          }, e), c("https://pr.map.qq.com/pingd", e)
        } catch (e) {
          throw e
        }
      }
    }, {
      key: "checkAuth",
      value: (s = n(r.default.mark((function e(n) {
        var a, u;
        return r.default.wrap((function(e) {
          for (;;) switch (e.prev = e.next) {
            case 0:
              e.prev = 0;
              try {
                u = wx.getAccountInfoSync(), a = u.miniProgram.appId
              } catch (e) {
                a = ""
              }
              return n = t({
                key: "LMQBZ-NZX33-XDQ36-YDW6A-QUNVT-Q5FFU",
                pid2: a,
                key2: this.key,
                output: "json"
              }, n), e.next = 5, c("https://apikey.map.qq.com/mkey/index.php/mkey/check", n);
            case 5:
              return e.abrupt("return", e.sent);
            case 8:
              throw e.prev = 8, e.t0 = e.catch(0), e.t0;
            case 11:
            case "end":
              return e.stop()
          }
        }), e, this, [
          [0, 8]
        ])
      }))), function(e) {
        return s.apply(this, arguments)
      })
    }, {
      key: "_getUserId",
      value: function() {
        var e = wx.getStorageSync("userid");
        if (!e) {
          var t = this._getRandom();
          return wx.setStorageSync("userid", t), t
        }
        if (e.split("_")[0] === this._getFullDate()) return e;
        var r = this._getRandom();
        return wx.setStorageSync("userid", r), r
      }
    }, {
      key: "_getRandom",
      value: function() {
        var e = +new Date;
        return this._getFullDate(e) + "_" + e.toString(36) + "_" + Math.floor(1e4 * Math.random())
      }
    }, {
      key: "_getFullDate",
      value: function() {
        var e = arguments.length > 0 && void 0 !== arguments[0] ? arguments[0] : +new Date,
          t = new Date(e),
          r = t.getFullYear(),
          n = t.getMonth() + 1,
          a = t.getDate();
        return "".concat(r, "-").concat(n, "-").concat(a)
      }
    }]), e
  }());
exports.default = o;
var p = new o;
exports.requestAPI = p;