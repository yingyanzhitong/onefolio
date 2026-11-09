var e = require("../../../@babel/runtime/helpers/typeof");
module.exports = function(t) {
  var n = {};

  function r(e) {
    if (n[e]) return n[e].exports;
    var o = n[e] = {
      i: e,
      l: !1,
      exports: {}
    };
    return t[e].call(o.exports, o, o.exports, r), o.l = !0, o.exports
  }
  return r.m = t, r.c = n, r.d = function(e, t, n) {
    r.o(e, t) || Object.defineProperty(e, t, {
      enumerable: !0,
      get: n
    })
  }, r.r = function(e) {
    "undefined" != typeof Symbol && Symbol.toStringTag && Object.defineProperty(e, Symbol.toStringTag, {
      value: "Module"
    }), Object.defineProperty(e, "__esModule", {
      value: !0
    })
  }, r.t = function(t, n) {
    if (1 & n && (t = r(t)), 8 & n) return t;
    if (4 & n && "object" === e(t) && t && t.__esModule) return t;
    var o = Object.create(null);
    if (r.r(o), Object.defineProperty(o, "default", {
        enumerable: !0,
        value: t
      }), 2 & n && "string" != typeof t)
      for (var a in t) r.d(o, a, function(e) {
        return t[e]
      }.bind(null, a));
    return o
  }, r.n = function(e) {
    var t = e && e.__esModule ? function() {
      return e.default
    } : function() {
      return e
    };
    return r.d(t, "a", t), t
  }, r.o = function(e, t) {
    return Object.prototype.hasOwnProperty.call(e, t)
  }, r.p = "", r(r.s = 1)
}([, function(e, t, n) {
  Component({
    options: {
      multipleSlots: !0,
      addGlobalClass: !0
    },
    properties: {
      title: {
        type: String,
        value: ""
      },
      showCancel: {
        type: Boolean,
        value: !0
      },
      cancelText: {
        type: String,
        value: "取消"
      },
      maskClass: {
        type: String,
        value: ""
      },
      extClass: {
        type: String,
        value: ""
      },
      maskClosable: {
        type: Boolean,
        value: !0
      },
      mask: {
        type: Boolean,
        value: !0
      },
      show: {
        type: Boolean,
        value: !1
      },
      actions: {
        type: Array,
        value: [],
        observer: "_groupChange"
      }
    },
    methods: {
      _groupChange: function(e) {
        e.length > 0 && "string" != typeof e[0] && !(e[0] instanceof Array) && this.setData({
          actions: [this.data.actions]
        })
      },
      buttonTap: function(e) {
        var t = e.currentTarget.dataset,
          n = t.value,
          r = t.groupindex,
          o = t.index;
        this.triggerEvent("actiontap", {
          value: n,
          groupindex: r,
          index: o
        })
      },
      closeActionSheet: function(e) {
        var t = e.currentTarget.dataset.type;
        (this.data.maskClosable || t) && (this.setData({
          show: !1
        }), this.triggerEvent("close"))
      }
    }
  })
}]);