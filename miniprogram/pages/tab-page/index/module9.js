var e = require("../../../common/vendor.js"),
  t = require("../../../store/index.js"),
  r = require("../../../service/work.js");
require("../../../utils/constant.js"), require("../../../service/request.js");
var o = require("../../../service/index.js"),
  s = require("../../../utils/work-detail-route.js"),
  a = require("../../../hook/useTitlePosition.js");
if (require("../../../service/user.js"), require("../../../utils/format.js"), require("../../../service/createXcx.js"), require("../../../utils/mUtils.js"), require("../../../utils/storage.js"), require("../../../service/navigator.js"), require("../../../utils/toast.js"), require("../../../service/params-factory.js"), require("../../../utils/common.js"), !Array) {
  e.resolveComponent("sg-image")()
}
Math || (i + l + n + u)();
const i = () => "../../../components/m-header/index.js",
  n = () => "../../../components/contact/index.js",
  u = () => "../../../components/tabbar/index.js",
  l = () => "../../../components/home-video-section/index.js",
  c = e.defineComponent({
    __name: "module9",
    setup(i) {
      const n = e.ref([]);
      e.ref(!1);
      const u = e.ref([]),
        l = e.ref([]),
        c = e.ref(!1),
        {
          hiddeTitle: d,
          titlePosition: f
        } = a.useTitlePosition();
      e.computed$1((() => `calc(100vh - ${t.store.state.headerHeightPx+2*t.store.state.safeBottom+26}px)`)), e.onBeforeMount((async () => {
        v(), await m(), await async function() {
          const {
            data: e
          } = await o.fetchServiceComboList({
            pageIndex: 1,
            pageSize: 4,
            param: {
              userId: t.store.state.userId,
              isOpen: 0
            }
          });
          l.value = e.items.map((e => ({
            ...e,
            coverUrl: g(e.servicePackagePics)
          })))
        }(), c.value = !0
      }));
      const v = async () => {
        var e;
        try {
          const {
            data: o
          } = await r.fetchOpusClassify({
            userId: t.store.state.userId,
            collectionId: null == (e = t.store.getters.workFixed) ? void 0 : e.collectionId
          });
          n.value = o.filter((e => 1 !== e.isOpen && !!e.picUrl))
        } catch (e) {}
      };

      function p() {
        e.index.navigateTo({
          url: "/pages/tab-page/page-work"
        })
      }
      const m = async () => {
        var e;
        try {
          const {
            data: o
          } = await r.fetchOpusListByPage({
            pageIndex: 1,
            pageSize: 6,
            param: {
              userId: t.store.state.userId,
              isOpen: 0,
              collectionId: null == (e = t.store.getters.workFixed) ? void 0 : e.collectionId
            }
          });
          u.value = (null == o ? void 0 : o.slice(0, 6)) || []
        } catch (e) {
          console.log(e)
        }
      };

      function g(e) {
        const t = e.find((e => 1 === e.isCover)),
          r = e.find((e => 0 === e.isCover));
        return (null == t ? void 0 : t.url) || (null == r ? void 0 : r.url) || ""
      }
      const h = () => {
        e.index.navigateTo({
          url: "/pages/tab-page/page-combo"
        })
      };
      return (r, o) => {
        var a, i;
        return e.e({
          a: e.p({
            "hide-back": e.unref(t.store).state.isShare,
            title: null == (a = e.unref(t.store).state.showInfo) ? void 0 : a.homeInfo.name,
            theme: "dark",
            "render-home-icon": e.unref(t.store).state.isShare && e.unref(t.store).getters.isSelf
          }),
          b: n.value.length > 0
        }, n.value.length > 0 ? {
          c: e.f(n.value, ((r, o, s) => ({
            a: r.picUrl,
            b: e.t(r.name),
            c: r.id,
            d: e.o((o => {
              return s = r.id, t.store.commit("setClassifyId", s), void e.index.navigateTo({
                url: "/pages/tab-page/page-work"
              });
              var s
            }), r.id)
          })))
        } : {}, {
          d: e.t((null == (i = e.unref(t.store).getters.workFixed) ? void 0 : i.name) || "作品"),
          e: e.o(p),
          f: u.value.length > 0
        }, u.value.length > 0 ? {
          g: e.f(u.value, ((t, r, o) => e.e({
            a: "2732fcbe-1-" + o,
            b: e.p({
              src: t.img || "https://image.toshow.cc/1/homeCover/1703335621_pw2Gc8k9yodWf70e41fc6f5d7e2b07cdfcd188f09f6f.jpg",
              mode: "aspectFill",
              suffix: "?imageView2/0/w/1000/q/75",
              styles: {
                width: "100%",
                height: "474rpx",
                display: "block"
              }
            })
          }, e.unref(d) ? {} : {
            c: e.t(t.name)
          }, {
            d: t.id,
            e: e.o((r => (t => {
              let r = "/pages/common/detail/index?workId=" + ("string" == typeof t ? t : t.id) + "&type=2";
              "object" == typeof t && null !== t && (r = s.appendWorkDetailRouteParams(r, t)), e.index.navigateTo({
                url: r
              })
            })(t)), t.id)
          }))),
          h: !e.unref(d),
          i: e.n({
            "top-title": [1, 2].includes(e.unref(f))
          }),
          j: e.o(p)
        } : (c.value, {}), {
          k: c.value,
          l: c.value
        }, (c.value, {}), {
          m: l.value.length && c.value
        }, l.value.length && c.value ? {
          n: e.t(e.unref(t.store).state.showInfo.navigationNameInfo.page4Name || "套餐"),
          o: e.o(h),
          p: e.f(l.value, ((t, r, o) => e.e({
            a: "2732fcbe-2-" + o,
            b: e.p({
              src: t.coverUrl || "https://image.toshow.cc/1/homeCover/1703335621_pw2Gc8k9yodWf70e41fc6f5d7e2b07cdfcd188f09f6f.jpg",
              mode: "aspectFill",
              suffix: "?imageView2/1/w/800/q/75",
              styles: {
                width: "100%",
                height: "358rpx"
              }
            }),
            c: e.t(t.name),
            d: t.amount
          }, (t.amount, {}), {
            e: e.t(t.amount || "价格面议"),
            f: t.id,
            g: e.o((r => {
              return o = t.id, void e.index.navigateTo({
                url: `/pages/sub-index/combo-detail/index?id=${o}`
              });
              var o
            }), t.id)
          }))),
          q: e.o(h)
        } : {}, {
          r: e.unref(t.store).getters.homeVideoUrl
        }, e.unref(t.store).getters.homeVideoUrl ? e.e({
          s: c.value
        }, (c.value, {})) : {}, {
          t: c.value
        }, (c.value, {}), {
          v: `${e.unref(t.store).state.headerHeightPx}px`,
          w: e.p({
            active: 0,
            bordered: !0
          }),
          x: 2 * e.unref(t.store).state.safeBottom + 100 + "rpx"
        })
      }
    }
  });
var d = e._export_sfc(c, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/tab-page/index/module9.vue"]
]);
wx.createComponent(d);