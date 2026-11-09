var e = require("../../../@babel/runtime/helpers/typeof");
module.exports = function(t) {
  var r = {};

  function n(e) {
    if (r[e]) return r[e].exports;
    var l = r[e] = {
      i: e,
      l: !1,
      exports: {}
    };
    return t[e].call(l.exports, l, l.exports, n), l.l = !0, l.exports
  }
  return n.m = t, n.c = r, n.d = function(e, t, r) {
    n.o(e, t) || Object.defineProperty(e, t, {
      enumerable: !0,
      get: r
    })
  }, n.r = function(e) {
    "undefined" != typeof Symbol && Symbol.toStringTag && Object.defineProperty(e, Symbol.toStringTag, {
      value: "Module"
    }), Object.defineProperty(e, "__esModule", {
      value: !0
    })
  }, n.t = function(t, r) {
    if (1 & r && (t = n(t)), 8 & r) return t;
    if (4 & r && "object" === e(t) && t && t.__esModule) return t;
    var l = Object.create(null);
    if (n.r(l), Object.defineProperty(l, "default", {
        enumerable: !0,
        value: t
      }), 2 & r && "string" != typeof t)
      for (var u in t) n.d(l, u, function(e) {
        return t[e]
      }.bind(null, u));
    return l
  }, n.n = function(e) {
    var t = e && e.__esModule ? function() {
      return e.default
    } : function() {
      return e
    };
    return n.d(t, "a", t), t
  }, n.o = function(e, t) {
    return Object.prototype.hasOwnProperty.call(e, t)
  }, n.p = "", n(n.s = 2)
}({
  2: function(e, t, r) {
    Component({
      options: {
        addGlobalClass: !0,
        multipleSlots: !0
      },
      properties: {
        title: {
          type: String,
          value: ""
        },
        subtitle: {
          type: String,
          value: ""
        }
      },
      relations: {
        "../cells/cells": {
          type: "descendant",
          linked: function(e) {
            this.data.firstItem || (this.data.firstItem = e), e.setOuterClass("weui-cells__group weui-cells__group_form weui-cells_form"), e !== this.data.firstItem && e.setOuterClass("weui-cells__group_wxss weui-cells__group weui-cells__group_form weui-cells_form")
          }
        }
      },
      data: {
        firstItem: null
      }
    })
  }
});