exports.appendWorkDetailRouteParams = function(e, o) {
  return o && "object" == typeof o ? (void 0 !== o.picLayout && (e += "&picLayout=" + o.picLayout), e += "&onlyHaveVideo=" + (function(e) {
    var o;
    const t = e.opusDetailsInfos || [];
    if (t.length > 0) {
      const e = t.some((e => 0 === e.type)),
        o = t.some((e => 1 === e.type || 2 === e.type)),
        n = t.length <= 1;
      return o && !e && n
    }
    if (!0 === e.onlyHaveVideo || 1 === e.onlyHaveVideo) return !0;
    if (null === e.onlyHaveVideo || !1 === e.onlyHaveVideo || 0 === e.onlyHaveVideo) return !1;
    const n = 0 === e.haveVideo,
      i = 0 === e.haveSphVideo,
      a = Number(null != (o = e.picTotal) ? o : 0);
    return !(a > 0 || !n && !i || 0 !== a)
  }(o) ? "1" : "0")) : e
};