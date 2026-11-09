var e = require("../../common/vendor.js"),
  r = require("../../service/index.js"),
  i = require("../../utils/dialog.js");
require("../../utils/constant.js"), require("../../utils/storage.js"), require("../../service/request.js"), require("../../utils/toast.js"), require("../../service/params-factory.js"), require("../../utils/common.js"), require("../../store/index.js"), require("../../service/user.js"), require("../../utils/format.js"), require("../../service/createXcx.js"), require("../../service/work.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js"), Math || (s + t)();
const s = () => "./item.js",
  t = () => "../popover/index.js",
  o = e.defineComponent({
    __name: "list",
    props: {
      list: {
        type: Array,
        required: !0
      }
    },
    emits: ["edit"],
    setup(s, {
      emit: t
    }) {
      const o = s;
      return (u, a) => ({
        a: e.f(s.list, ((s, u, a) => ({
          a: "6f468f0f-0-" + a,
          b: e.p({
            info: s
          }),
          c: e.f(3, ((e, r, i) => ({
            a: e
          }))),
          d: e.o((e => async function(e) {
            await i.dialog.confirm({
              title: "是否确认删除套餐？"
            }), await r.delCombo({
              id: o.list[e].id
            }), o.list.splice(e, 1)
          }(u))),
          e: "6f468f0f-1-" + a,
          f: e.o((r => {
            return t("edit", (i = s).id), void e.index.navigateTo({
              url: "/pages/sub-index/create-combo/index?id=" + i.id
            });
            var i
          })),
          g: s,
          h: u
        })))
      })
    }
  });
var u = e._export_sfc(o, [
  ["__scopeId", "data-v-6f468f0f"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/combo/list.vue"]
]);
wx.createComponent(u);