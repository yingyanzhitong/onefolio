function t() {}
Object.defineProperty(exports, "__esModule", {
  value: !0
}), exports.format = function(t, u, a) {
  var i;
  /^\d+$/.test(t) ? i = new Date(parseInt(t, 10)) : "string" == typeof t ? i = new Date(t.replace(/-/g, "/")) : (f = t, "[object Date]" === e(f) && (i = t));
  var f;
  if (!i || "Invalid Date" === i.toString()) throw new Error("[common.date.format]the input cannot be converted to date object(".concat(t, ")"));
  return u = u || "Y/mm/dd H:i:s", a = a && o(a) ? function(t) {
    var e;
    if (u = t, o(u) && !Object.keys(u).length) return c;
    var u;
    var a = n(c);
    for (e in t) {
      if (1 !== e.length) throw new Error("[common.date._mergePatterns]invalid pattern key, pattern key must be only one char(".concat(e, ")"));
      if (!r(t[e])) throw new Error("[common.date._mergePatterns]pattern value must be function(".concat(e, ")"));
      a[e] = t[e]
    }
    return a
  }(a) : c, u.replace(function(t) {
    var n, e = [];
    for (n in t) e.push(n);
    return e.sort((function(t, n) {
      return n.length - t.length
    })), new RegExp("(".concat(e.join("|"), ")"), "g")
  }(a), (function(t) {
    return r(a[t]) ? a[t](i) : t
  }))
};
var n = Object.create || function(n) {
  return t.prototype = n, new t
};

function e(t) {
  return Object.prototype.toString.call(t)
}

function r(t) {
  return "[object Function]" === e(t)
}

function o(t) {
  return "[object Object]" === e(t)
}
var c = {
  Y: function(t) {
    return t.getFullYear()
  },
  m: function(t) {
    return t.getMonth() + 1
  },
  mm: function(t) {
    return u(t.getMonth() + 1)
  },
  d: function(t) {
    return t.getDate()
  },
  dd: function(t) {
    return u(t.getDate())
  },
  H: function(t) {
    return u(t.getHours())
  },
  i: function(t) {
    return u(t.getMinutes())
  },
  s: function(t) {
    return u(t.getSeconds())
  }
};

function u(t) {
  return t > 9 ? t : "0".concat(t)
}