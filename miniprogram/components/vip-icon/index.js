var e = require("../../common/vendor.js"),
  r = require("../../store/index.js"),
  s = require("../../utils/constant.js");
require("../../service/user.js"), require("../../service/request.js"), require("../../utils/toast.js"), require("../../service/params-factory.js"), require("../../utils/common.js"), require("../../utils/storage.js"), require("../../utils/format.js"), require("../../service/createXcx.js"), require("../../service/work.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js");
const n = e.defineComponent({
  __name: "index",
  props: {
    styleInfo: {
      type: null,
      required: !1
    },
    levelId: {
      type: null,
      required: !1
    }
  },
  setup(n) {
    const u = n,
      t = e.computed$1((() => u.levelId || r.store.state.vipInfo));
    return (r, n) => e.e({
      a: [e.unref(s.VIPLEVELIDMAP).SELF, e.unref(s.VIPLEVELIDMAP).SELF_MONTH].includes(e.unref(t))
    }, [e.unref(s.VIPLEVELIDMAP).SELF, e.unref(s.VIPLEVELIDMAP).SELF_MONTH].includes(e.unref(t)) ? {
      b: e.s(u.styleInfo)
    } : e.unref(t) === e.unref(s.VIPLEVELIDMAP).BUSINESS ? {
      d: e.s(u.styleInfo)
    } : e.unref(t) === e.unref(s.VIPLEVELIDMAP).SELFPRO ? {
      f: e.s(u.styleInfo)
    } : e.unref(t) === e.unref(s.VIPLEVELIDMAP).UNOPEN ? {
      h: e.s(u.styleInfo)
    } : e.unref(t) === e.unref(s.VIPLEVELIDMAP).TEAM ? {
      j: e.s(u.styleInfo)
    } : e.unref(t) === e.unref(s.VIPLEVELIDMAP).DATELINE ? {
      l: e.s(u.styleInfo)
    } : {}, {
      c: e.unref(t) === e.unref(s.VIPLEVELIDMAP).BUSINESS,
      e: e.unref(t) === e.unref(s.VIPLEVELIDMAP).SELFPRO,
      g: e.unref(t) === e.unref(s.VIPLEVELIDMAP).UNOPEN,
      i: e.unref(t) === e.unref(s.VIPLEVELIDMAP).TEAM,
      k: e.unref(t) === e.unref(s.VIPLEVELIDMAP).DATELINE
    })
  }
});
var u = e._export_sfc(n, [
  ["__scopeId", "data-v-03cfc77c"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/vip-icon/index.vue"]
]);
wx.createComponent(u);