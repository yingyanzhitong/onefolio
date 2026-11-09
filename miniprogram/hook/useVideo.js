var e = require("../common/vendor.js");
exports.useVideo = function({
  videoId: n
}) {
  const t = e.ref(null);
  let o = null;
  return e.onHide((() => {
    var e;
    null == (e = t.value) || e.pause()
  })), e.onBeforeUnmount((() => {
    var e;
    null == o || o.disconnect(), null == (e = t.value) || e.pause(), t.value = null
  })), {
    init: function() {
      const u = e.getCurrentInstance();
      setTimeout((() => {
        t.value = e.index.createVideoContext(n, u), o = e.index.createIntersectionObserver(u, {}).relativeToViewport({
          bottom: 50
        }), o.observe("#" + n, (e => {
          var n, o;
          e.intersectionRatio > 0 ? null == (n = t.value) || n.play() : null == (o = t.value) || o.pause()
        }))
      }), 500)
    },
    videoContext: t
  }
};