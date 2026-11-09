var e = require("../../../../common/vendor.js"),
  r = require("../../../../service/show-work.js"),
  s = require("../../../../store/index.js"),
  i = require("../../../../utils/work-detail-route.js"),
  t = require("../../../../utils/format.js"),
  o = require("../../../../utils/common.js"),
  a = require("../../../../hook/useTitlePosition.js");
if (require("../../../../service/request.js"), require("../../../../utils/toast.js"), require("../../../../service/params-factory.js"), require("../../../../utils/storage.js"), require("../../../../utils/constant.js"), require("../../../../service/visitorLog.js"), require("../../../../service/user.js"), require("../../../../service/createXcx.js"), require("../../../../service/work.js"), require("../../../../utils/mUtils.js"), require("../../../../service/navigator.js"), !Array) {
  e.resolveComponent("sg-image")()
}
const u = e.defineComponent({
  __name: "module5-work",
  props: {
    classify: {
      type: null,
      required: !0
    }
  },
  setup(u) {
    const n = u,
      l = e.ref([]),
      {
        hiddeTitle: c,
        titlePosition: d
      } = a.useTitlePosition(),
      p = e.computed$1((() => {
        var e;
        return n.classify.picUrl || (null == (e = l.value[0]) ? void 0 : e.coverUrl) || ""
      })),
      f = e.computed$1((() => l.value.map((e => ({
        ...e,
        displayName: t.truncateText(e.name, 10)
      })))));

    function m() {
      s.store.commit("setClassifyId", n.classify.id), e.index.navigateTo({
        url: "/pages/tab-page/page-work"
      })
    }
    e.onBeforeMount((() => {
      g(n.classify.id)
    }));
    const g = async e => {
      var i;
      try {
        const {
          data: t
        } = await r.fetchOpusListByPage({
          pageIndex: 1,
          pageSize: 8,
          param: {
            userId: s.store.state.userId,
            opusClassifyId: o.toNumberOrNull(e),
            isOpen: 0,
            collectionId: null == (i = s.store.getters.workFixed) ? void 0 : i.collectionId
          }
        });
        l.value = (null == t ? void 0 : t.items.slice(0, 8)) || []
      } catch (e) {}
    };
    return (r, s) => e.e({
      a: u.classify.name && e.unref(p)
    }, u.classify.name && e.unref(p) ? {
      b: e.t(u.classify.name)
    } : {}, {
      c: e.unref(p)
    }, e.unref(p) ? {
      d: e.o(m),
      e: e.p({
        src: e.unref(p),
        styles: {
          marginTop: "24rpx",
          width: "100%",
          height: "500rpx"
        },
        mode: "aspectFill",
        suffix: "?imageView2/2/w/1400/q/85"
      })
    } : {}, {
      f: e.unref(f).length > 0
    }, e.unref(f).length > 0 ? {
      g: e.f(e.unref(f), ((r, s, t) => e.e({
        a: "2027772f-1-" + t,
        b: e.p({
          styles: {
            width: "286rpx",
            height: "382rpx",
            display: "block",
            boxShadow: "0rpx 5rpx 8rpx 0rpx rgba(0, 0, 0, 0.1)",
            ...0 === e.unref(d) ? {
              borderRadius: "6rpx"
            } : {}
          },
          mode: "aspectFill",
          src: r.coverUrl,
          suffix: "?imageView2/2/w/700/q/75"
        })
      }, e.unref(c) ? {} : {
        c: e.t(r.displayName)
      }, {
        d: r.id,
        e: e.o((s => (r => {
          let s = "/pages/common/detail/index?workId=" + ("string" == typeof r ? r : r.id);
          "object" == typeof r && null !== r && (s = i.appendWorkDetailRouteParams(s, r)), e.index.navigateTo({
            url: s
          })
        })(r)), r.id)
      }))),
      h: !e.unref(c),
      i: e.n({
        "top-title": 1 === e.unref(d)
      })
    } : {}, {
      j: e.unref(f).length > 0
    }, e.unref(f).length > 0 ? {
      k: e.t(u.classify.name ? " - " + u.classify.name : ""),
      l: e.o(m)
    } : {})
  }
});
var n = e._export_sfc(u, [
  ["__scopeId", "data-v-2027772f"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/tab-page/index/ui/module5-work.vue"]
]);
wx.createComponent(n);