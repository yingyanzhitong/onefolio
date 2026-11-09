exports.throttle = function(t, e) {
  let n;
  return function(...o) {
    const s = this;
    n || (t.apply(s, o), n = setTimeout((() => {
      n = null
    }), e))
  }
};