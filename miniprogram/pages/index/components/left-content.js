var e = require("../../../common/vendor.js"),
  t = require("../../../store/index.js"),
  i = require("../../../utils/constant.js"),
  n = require("../../../utils/customer-service.js");
require("../../../service/user.js"), require("../../../service/request.js"), require("../../../utils/toast.js"), require("../../../service/params-factory.js"), require("../../../utils/common.js"), require("../../../utils/storage.js"), require("../../../utils/format.js"), require("../../../service/createXcx.js"), require("../../../service/work.js"), require("../../../utils/mUtils.js"), require("../../../service/navigator.js"), Math || s();
const s = () => "../../../components/horitical-item/index.js",
  o = e.defineComponent({
    __name: "left-content",
    setup(s) {
      const o = e.computed$1((() => t.store.getters.isLogin)),
        r = e.computed$1((() => t.store.state.indexInfo)),
        u = e.computed$1((() => ![i.VIPLEVELIDMAP.DATELINE, i.VIPLEVELIDMAP.UNOPEN].includes(t.store.state.vipInfo))),
        c = (i, n = !1) => {
          if (n && !t.store.getters.isLogin) return p();
          "vip-center" == i ? 3 === t.store.state.vipInfo ? e.index.navigateTo({
            url: "/pages/sub-msg/vip-center/index?top=2"
          }) : 2 === t.store.state.vipInfo ? e.index.navigateTo({
            url: "/pages/sub-msg/vip-center/index?top=1"
          }) : 1 === t.store.state.vipInfo ? e.index.navigateTo({
            url: "/pages/sub-msg/vip-center/index?top=0"
          }) : e.index.navigateTo({
            url: "/pages/sub-msg/vip-center/index?top=1"
          }) : e.index.navigateTo({
            url: `/pages/sub-msg/${i}/index`
          })
        },
        a = () => {
          if (!o.value) return p();
          e.index.navigateTo({
            url: "/pages/sub-index/overview/index"
          })
        };

      function p() {
        t.store.getters.isLogin || e.index.navigateTo({
          url: "/pages/common/login-select/index"
        })
      }

      function d() {
        if (!o.value) return p();
        e.index.navigateTo({
          url: "/pages/sub-index/invite/index"
        })
      }
      const g = e => {
        n.openCustomerService()
      };
      return (n, s) => e.e({
        a: e.unref(o)
      }, e.unref(o) ? {
        b: e.unref(r).logoUrl
      } : {}, {
        c: e.unref(o)
      }, e.unref(o) ? {
        d: e.t(e.unref(r).indexName)
      } : {}, {
        e: !e.unref(o)
      }, (e.unref(o), {}), {
        f: e.o(a),
        g: e.t(e.unref(i.VIPLEVELIDMAPTXT)[e.unref(t.store).state.vipInfo]),
        h: e.unref(t.store).state.vipDetailInfo.endTime
      }, e.unref(t.store).state.vipDetailInfo.endTime ? {
        i: e.t(e.unref(t.store).state.vipDetailInfo.endTime.split(" ")[0])
      } : {}, {
        j: e.o((e => c("vip-center", !0))),
        k: e.o((e => c("account", !0))),
        l: e.p({
          title: "账号管理",
          disabled: !0,
          "hide-input": !0,
          icon: "https://image.toshow.cc/config/static/common/user-icon.png"
        }),
        m: e.o((e => c("help-center"))),
        n: e.p({
          title: "帮助中心",
          disabled: !0,
          "hide-input": !0,
          icon: "/static/common/help-icon.png"
        }),
        o: e.o(g),
        p: e.p({
          disabled: !0,
          "hide-input": !0
        }),
        q: e.unref(u)
      }, e.unref(u) ? {
        r: e.o(d),
        s: e.p({
          title: "推荐好友",
          "hide-input": !0,
          icon: "https://image.toshow.cc/config/static/common/invite-icon.png"
        })
      } : {}, {
        t: e.o((e => c("about-us"))),
        v: e.p({
          title: "关于片刻留光",
          "hide-input": !0,
          icon: "https://image.toshow.cc/config/static/common/about-icon.png"
        })
      })
    }
  });
var r = e._export_sfc(o, [
  ["__scopeId", "data-v-6dcafd7b"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/index/components/left-content.vue"]
]);
wx.createComponent(r);