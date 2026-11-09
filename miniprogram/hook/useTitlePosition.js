var o = require("../common/vendor.js"),
  e = require("../store/index.js");
exports.useTitlePosition = function() {
  return {
    hiddeTitle: o.computed$1((() => 2 === Number(e.store.state.showInfo.opusShowPosition))),
    titlePosition: o.computed$1((() => Number(e.store.state.showInfo.opusShowPosition)))
  }
};