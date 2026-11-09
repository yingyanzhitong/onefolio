var e = require("../common/vendor.js"),
  o = require("../store/index.js");
exports.useWorkSet = function() {
  const u = e.ref(""),
    t = e.ref(""),
    r = e.computed$1((() => o.store.state.workDisplayConfig || {})),
    i = e.computed$1((() => {
      var e;
      return +(null == (e = r.value) ? void 0 : e.classifyStyle)
    }));
  return {
    hiddeTitle: e.computed$1((() => {
      var e;
      return 2 === Number(null == (e = r.value) ? void 0 : e.opusShowPosition)
    })),
    titlePosition: e.computed$1((() => Number(r.value.opusShowPosition))),
    initWorkSet: function({
      _userId: e,
      _cid: o
    }) {
      u.value = e, t.value = o
    },
    classifyStyle: i,
    htSysConfig: e.computed$1((() => r.value.layoutType)),
    opusClassifyShowAll: e.computed$1((() => {
      var e;
      return null == (e = r.value) ? void 0 : e.opusClassifyShowAll
    }))
  }
};