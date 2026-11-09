var i = require("../../common/vendor.js"),
  e = require("./libs/mixin/mixin.js"),
  r = require("./libs/mixin/mpMixin.js"),
  n = require("./libs/util/route.js"),
  o = require("./libs/function/test.js"),
  s = require("./libs/function/index.js"),
  t = require("./libs/config/config.js"),
  l = require("./libs/config/props.js"),
  u = require("./libs/config/zIndex.js"),
  c = require("./libs/config/color.js"),
  x = require("./libs/function/platform.js");
const m = {
  route: n.route,
  date: s.index.timeFormat,
  test: o.test,
  config: t.config,
  zIndex: u.zIndex,
  mixin: e.mixin,
  mpMixin: r.mpMixin,
  props: l.defprops,
  ...s.index,
  color: c.color,
  platform: x.platform
};
i.index.$u = m;
var f = {
  install: i => {
    i.config.globalProperties.$u = m, i.config.globalProperties.$nextTick = i => {
      i()
    }, i.mixin(e.mixin)
  }
};
exports.uviewPlus = f;