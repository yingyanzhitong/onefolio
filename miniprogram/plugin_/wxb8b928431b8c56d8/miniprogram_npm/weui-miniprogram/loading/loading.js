var t = require("../../../@babel/runtime/helpers/typeof");
module.exports = function(e) {
  var n = {};

  function a(t) {
    if (n[t]) return n[t].exports;
    var i = n[t] = {
      i: t,
      l: !1,
      exports: {}
    };
    return e[t].call(i.exports, i, i.exports, a), i.l = !0, i.exports
  }
  return a.m = e, a.c = n, a.d = function(t, e, n) {
    a.o(t, e) || Object.defineProperty(t, e, {
      enumerable: !0,
      get: n
    })
  }, a.r = function(t) {
    "undefined" != typeof Symbol && Symbol.toStringTag && Object.defineProperty(t, Symbol.toStringTag, {
      value: "Module"
    }), Object.defineProperty(t, "__esModule", {
      value: !0
    })
  }, a.t = function(e, n) {
    if (1 & n && (e = a(e)), 8 & n) return e;
    if (4 & n && "object" === t(e) && e && e.__esModule) return e;
    var i = Object.create(null);
    if (a.r(i), Object.defineProperty(i, "default", {
        enumerable: !0,
        value: e
      }), 2 & n && "string" != typeof e)
      for (var o in e) a.d(i, o, function(t) {
        return e[t]
      }.bind(null, o));
    return i
  }, a.n = function(t) {
    var e = t && t.__esModule ? function() {
      return t.default
    } : function() {
      return t
    };
    return a.d(e, "a", e), e
  }, a.o = function(t, e) {
    return Object.prototype.hasOwnProperty.call(t, e)
  }, a.p = "", a(a.s = 14)
}({
  14: function(t, e, n) {
    Component({
      options: {
        addGlobalClass: !0
      },
      properties: {
        extClass: {
          type: String,
          value: ""
        },
        show: {
          type: Boolean,
          value: !0,
          observer: function(t) {
            this._computedStyle(t, this.data.animated)
          }
        },
        animated: {
          type: Boolean,
          value: !1,
          observer: function(t) {
            this._computedStyle(this.data.show, t)
          }
        },
        duration: {
          type: Number,
          value: 350
        },
        type: {
          type: String,
          value: "dot-gray"
        },
        tips: {
          type: String,
          value: "加载中"
        }
      },
      data: {
        animationData: {},
        animationInstance: {},
        displayStyle: "none"
      },
      methods: {
        _computedStyle: function(t, e) {
          t ? this.setData({
            displayStyle: ""
          }) : e ? this._startAnimation() : this.setData({
            displayStyle: "none"
          })
        },
        _startAnimation: function() {
          var t = this;
          setTimeout((function() {
            var e = t.data.animationInstance;
            e.height(0).step(), t.setData({
              animationData: e.export()
            })
          }), 0)
        }
      },
      lifetimes: {
        attached: function() {
          var t = this.data,
            e = wx.createAnimation({
              duration: t.duration,
              timingFunction: "ease"
            });
          this.setData({
            animationInstance: e
          }), this._computedStyle(this.data.show, this.data.animated)
        }
      }
    })
  }
});