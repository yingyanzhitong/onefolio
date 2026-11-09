var e = require("../../../@babel/runtime/helpers/typeof");
module.exports = function(t) {
  var r = {};

  function n(e) {
    if (r[e]) return r[e].exports;
    var a = r[e] = {
      i: e,
      l: !1,
      exports: {}
    };
    return t[e].call(a.exports, a, a.exports, n), a.l = !0, a.exports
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
    var a = Object.create(null);
    if (n.r(a), Object.defineProperty(a, "default", {
        enumerable: !0,
        value: t
      }), 2 & r && "string" != typeof t)
      for (var o in t) n.d(a, o, function(e) {
        return t[e]
      }.bind(null, o));
    return a
  }, n.n = function(e) {
    var t = e && e.__esModule ? function() {
      return e.default
    } : function() {
      return e
    };
    return n.d(t, "a", t), t
  }, n.o = function(e, t) {
    return Object.prototype.hasOwnProperty.call(e, t)
  }, n.p = "", n(n.s = 25)
}({
  25: function(e, t, r) {
    Component({
      options: {
        addGlobalClass: !0,
        multipleSlots: !0
      },
      properties: {
        multi: {
          type: Boolean,
          value: !0
        },
        checked: {
          type: Boolean,
          value: !1
        },
        value: {
          type: String,
          value: ""
        },
        label: {
          type: String,
          value: "label"
        },
        extClass: {
          type: String,
          value: ""
        }
      },
      data: {},
      relations: {
        "../checkbox-group/checkbox-group": {
          type: "ancestor",
          linked: function(e) {
            this.data.group = e
          },
          unlinked: function() {
            this.data.group = null
          }
        }
      },
      methods: {
        setMulti: function(e) {
          this.setData({
            multi: e
          })
        },
        setOuterClass: function(e) {
          this.setData({
            outerClass: e
          })
        },
        checkedChange: function() {
          if (this.data.multi) {
            var e = !this.data.checked;
            this.setData({
              checked: e
            }), this.data.group && this.data.group.checkedChange(e, this)
          } else {
            var t = this.data.checked;
            if (t) return;
            this.setData({
              checked: !0
            }), this.data.group && this.data.group.checkedChange(t, this)
          }
          this.triggerEvent("change", {
            value: this.data.value,
            checked: this.data.checked
          })
        }
      }
    })
  }
});