Object.defineProperty(exports, "__esModule", {
  value: !0
}), exports.calculateDistance = void 0, exports.compareVersion = function(t, e) {
  t = t.split("."), e = e.split(".");
  var r = Math.max(t.length, e.length);
  for (; t.length < r;) t.push("0");
  for (; e.length < r;) e.push("0");
  for (var n = 0; n < r; n++) {
    var o = parseInt(t[n]),
      i = parseInt(e[n]);
    if (o > i) return 1;
    if (o < i) return -1
  }
  return 0
}, exports.deepClone = function t(e) {
  var i = e;
  if (o(i)) {
    if (!(i.length > 0)) return i;
    i = i.map((function(e) {
      return t(e)
    }))
  } else n(i) && (i = "function" == typeof i.clone ? i.clone() : r(i));
  return i
}, exports.formatMinuteTime = function(t) {
  if (t >= 60) return Math.floor(t / 60) + "小时" + (t % 60 > 0 ? t % 60 + "分" : "");
  return t + "分"
}, exports.getBounds = function(t) {
  for (var e = {}, r = {}, n = 0; n < t.length; n++) {
    var o = t[n],
      i = o.latitude || o.lat,
      u = o.longitude || o.lng;
    (!e.latitude || e.latitude > i) && (e.latitude = i), (!e.longitude || e.longitude > u) && (e.longitude = u), (!r.latitude || r.latitude < i) && (r.latitude = i), (!r.longitude || r.longitude < u) && (r.longitude = u)
  }
  return [e, r]
}, exports.getDecryptedLbsPoints = function(t) {
  if (!t) return null;
  t = e(t);
  for (var r = 2; r < t.length; r++) t[r] = t[r - 2] + t[r] / 1e6;
  return t
}, exports.hashCode = function(t) {
  var e, r, n = 0;
  if (0 === t.length) return n;
  for (e = 0; e < t.length; e++) r = t.charCodeAt(e), n = (n << 5) - n + r, n |= 0;
  return n
}, exports.isArray = void 0, exports.isObject = n, exports.isPlainObject = function(t) {
  return "[object Object]" === Object.prototype.toString.call(t)
}, exports.isValidLatlon = function() {
  var t = arguments.length > 0 && void 0 !== arguments[0] ? arguments[0] : {},
    e = t.latitude,
    r = t.longitude;
  return !(!e || !r) && (!(e <= -90 || e >= 90) && !(r >= 180 || r <= -180))
}, exports.lbsPolyline2LatLngs = function(t) {
  var e = [],
    r = 0;
  for (; r < t.length;) e.push({
    latitude: t[r++],
    longitude: t[r++]
  });
  return e
}, exports.obj2params = function(t) {
  var e = "";
  for (var r in t) t[r] && (e += "".concat(r, "=").concat(t[r], "&"));
  return e
}, exports.objectClone = void 0;
var t = require("../@babel/runtime/helpers/typeof"),
  e = require("../@babel/runtime/helpers/toConsumableArray");
var r = function e(r) {
  if ("object" !== t(r) || null === r) return r;
  if (r instanceof Array) return [].concat(r);
  var n = new Object;
  for (var o in r) r.hasOwnProperty(o) && (n[o] = e(r[o]));
  return n
};

function n(e) {
  return "object" === t(e) && !!e
}
exports.objectClone = r;
var o = Array.isArray || function(t) {
  return "[object Array]" === Object.prototype.toString.call(t)
};
exports.isArray = o;
exports.calculateDistance = function(t, e) {
  var r = Math.abs(t.latitude - e.latitude),
    n = Math.abs(t.longitude - e.longitude);
  return Math.pow(r * r + n * n, .5)
};