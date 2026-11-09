var e = require("../../../common/vendor.js"),
  r = require("../../../utils/common.js");
require("../../../store/index.js"), require("../../../service/user.js"), require("../../../utils/constant.js"), require("../../../utils/storage.js"), require("../../../service/request.js"), require("../../../utils/toast.js"), require("../../../service/params-factory.js"), require("../../../utils/format.js"), require("../../../service/createXcx.js"), require("../../../service/work.js"), require("../../../utils/mUtils.js"), require("../../../service/navigator.js");
const s = e.defineComponent({
  __name: "index",
  props: {
    suffix: {
      type: String,
      required: !1
    },
    info: {
      type: Object,
      required: !0
    },
    styles: {
      type: Object,
      required: !1
    }
  },
  setup(s) {
    const i = s;

    function t() {
      i.info.spId && r.openChannelsActivity(i.info.spId)
    }
    return console.log(i.info, "323232323"), (r, o) => ({
      a: s.info.picZipUrl + `?${i.suffix||"?imageMogr2/thumbnail/1500x844>/format/webp"}`,
      b: e.o(t)
    })
  }
});
var i = e._export_sfc(s, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/lib-comp/play-spvideo/index.vue"]
]);
wx.createComponent(i);