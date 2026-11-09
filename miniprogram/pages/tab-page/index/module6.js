var e = require("../../../common/vendor.js"),
  o = require("../../../store/index.js"),
  t = require("../../../service/work.js"),
  r = require("../../../service/index.js"),
  s = require("../../../hook/useVideo.js"),
  n = require("../../../utils/work-detail-route.js"),
  i = require("../../../hook/useTitlePosition.js");
if (require("../../../service/user.js"), require("../../../utils/constant.js"), require("../../../utils/storage.js"), require("../../../service/request.js"), require("../../../utils/toast.js"), require("../../../service/params-factory.js"), require("../../../utils/common.js"), require("../../../utils/format.js"), require("../../../service/createXcx.js"), require("../../../utils/mUtils.js"), require("../../../service/navigator.js"), !Array) {
  e.resolveComponent("sg-image")()
}
Math || (a + l + c + u + d)();
const a = () => "../../../components/m-header/index.js",
  u = () => "../../../components/contact/index.js",
  d = () => "../../../components/tabbar/index.js",
  l = () => "./ui/swiper-fade.js",
  c = () => "../../../components/home-video-section/index.js",
  f = e.defineComponent({
    __name: "module6",
    setup(a) {
      const {
        init: u
      } = s.useVideo({
        videoId: "coverVideo"
      }), {
        hiddeTitle: d,
        titlePosition: l
      } = i.useTitlePosition(), c = e.ref([]), f = e.ref([]), m = e.ref([]), v = e.ref(null), p = e.ref("301rpx"), h = e.getCurrentInstance();
      let g = null;
      const w = e.computed$1((() => {
        var e, t;
        return 2 === o.store.state.indexCoverShowType && (null == (t = null == (e = o.store.state.showInfo) ? void 0 : e.homeCoverVideoVo.homeVideoV2) ? void 0 : t.url)
      }));
      e.onBeforeMount((() => {
        var e;
        c.value = null == (e = o.store.state.showInfo) ? void 0 : e.homeCoverVideoVo.homeCoverInfos.map((e => e.url)), async function() {
          var e;
          const {
            data: r
          } = await t.fetchOpusListByPage({
            pageIndex: 1,
            pageSize: 6,
            param: {
              userId: o.store.state.userId,
              opusClassifyId: null,
              isOpen: 0,
              collectionId: null == (e = o.store.getters.workFixed) ? void 0 : e.collectionId
            }
          });
          f.value = r, b()
        }(), async function() {
          const {
            data: e
          } = await r.fetchServiceComboList({
            pageIndex: 1,
            pageSize: 4,
            param: {
              userId: o.store.state.userId,
              isOpen: 0
            }
          });
          m.value = e.items.map((e => ({
            ...e,
            coverUrl: I(e.servicePackagePics)
          })))
        }(), x()
      })), e.onMounted((() => {
        var o, t;
        w.value && u(), g = () => b(), null == (t = (o = e.index).onWindowResize) || t.call(o, g), b()
      })), e.onBeforeUnmount((() => {
        var o, t;
        g && (null == (t = (o = e.index).offWindowResize) || t.call(o, g), g = null)
      }));
      const x = () => {
        const o = e.index.createAnimation({
          timingFunction: "ease-in-out",
          delay: 0
        });
        o.translateY(10 + .01 * Math.random()).step({
          duration: 400
        }), o.translateY(0).step({
          duration: 600
        }), v.value = o.export(), setTimeout((() => {
          v.value = null, x()
        }), 1e3)
      };

      function I(e) {
        const o = e.find((e => 1 === e.isCover)),
          t = e.find((e => 0 === e.isCover));
        return (null == o ? void 0 : o.url) || (null == t ? void 0 : t.url) || ""
      }

      function j() {
        e.index.navigateTo({
          url: "/pages/tab-page/page-work"
        })
      }

      function b() {
        e.nextTick((() => {
          e.index.createSelectorQuery().in(null == h ? void 0 : h.proxy).select(".work-item").boundingClientRect((e => {
            (null == e ? void 0 : e.width) && (p.value = Math.round(4 * e.width / 3) + "px")
          })).exec()
        }))
      }
      const q = () => {
        e.index.navigateTo({
          url: "/pages/tab-page/page-combo"
        })
      };
      return (t, r) => {
        var s, i, a, u;
        return e.e({
          a: e.p({
            "rounded-arrow-icon": e.unref(o.store).getters.isSelf && !e.unref(o.store).state.isShare,
            "rounded-home-icon": e.unref(o.store).state.isShare && e.unref(o.store).getters.isSelf,
            "hide-back": e.unref(o.store).state.isShare,
            sty: 1
          }),
          b: e.unref(w)
        }, e.unref(w) ? {
          c: null == (i = null == (s = e.unref(o.store).state.showInfo) ? void 0 : s.homeCoverVideoVo.homeVideoV2) ? void 0 : i.url
        } : {
          d: e.p({
            list: c.value
          })
        }, {
          e: e.t(null == (a = e.unref(o.store).state.showInfo) ? void 0 : a.homeInfo.name),
          f: v.value,
          g: f.value.length > 0
        }, f.value.length > 0 ? {
          h: e.t((null == (u = e.unref(o.store).getters.workFixed) ? void 0 : u.name) || "作品"),
          i: e.o(j),
          j: e.f(f.value, ((o, t, r) => e.e({
            a: "dd57846e-2-" + r,
            b: e.p({
              src: o.img || "https://image.toshow.cc/1/homeCover/1703335621_pw2Gc8k9yodWf70e41fc6f5d7e2b07cdfcd188f09f6f.jpg",
              mode: "aspectFill",
              suffix: "?imageView2/0/w/500/q/75",
              styles: {
                width: "100%",
                height: p.value,
                display: "block",
                ...0 === e.unref(l) ? {
                  borderRadius: "8rpx"
                } : {}
              }
            })
          }, e.unref(d) ? {} : {
            c: e.t(o.name)
          }, {
            d: o.id,
            e: e.o((t => (o => {
              let t = "/pages/common/detail/index?workId=" + ("string" == typeof o ? o : o.id) + "&type=2";
              "object" == typeof o && null !== o && (t = n.appendWorkDetailRouteParams(t, o)), e.index.navigateTo({
                url: t
              })
            })(o)), o.id)
          }))),
          k: !e.unref(d),
          l: e.n({
            "top-title": [1, 2].includes(e.unref(l))
          }),
          m: e.o(j)
        } : {}, {
          n: m.value.length > 0
        }, m.value.length > 0 ? {
          o: e.t(e.unref(o.store).state.showInfo.navigationNameInfo.page4Name || "套餐"),
          p: e.o(q),
          q: e.f(m.value, ((o, t, r) => e.e({
            a: "dd57846e-3-" + r,
            b: e.p({
              src: o.coverUrl || "https://image.toshow.cc/1/homeCover/1703335621_pw2Gc8k9yodWf70e41fc6f5d7e2b07cdfcd188f09f6f.jpg",
              mode: "aspectFill",
              suffix: "?imageView2/1/w/800/q/75",
              styles: {
                width: "100%",
                height: "348rpx",
                borderRadius: "2rpx"
              }
            }),
            c: e.t(o.name),
            d: o.amount
          }, (o.amount, {}), {
            e: e.t(o.amount || "价格面议"),
            f: o.id,
            g: e.o((t => {
              return r = o.id, void e.index.navigateTo({
                url: `/pages/sub-index/combo-detail/index?id=${r}`
              });
              var r
            }), o.id)
          }))),
          r: e.o(q)
        } : {}, {
          s: e.unref(o.store).getters.homeVideoUrl
        }, e.unref(o.store).getters.homeVideoUrl ? {
          t: e.p({
            dark: !0,
            flush: !0
          })
        } : {}, {
          v: e.unref(o.store).state.showInfo
        }, e.unref(o.store).state.showInfo ? {
          w: e.unref(o.store).state.showInfo.homeInfo.logoUrl,
          x: e.t(e.unref(o.store).state.showInfo.homeInfo.name),
          y: e.t(e.unref(o.store).state.showInfo.homeInfo.synopsis)
        } : {}, {
          z: e.p({
            active: 0,
            className: "m-module__6-tabbar"
          })
        })
      }
    }
  });
var m = e._export_sfc(f, [
  ["__scopeId", "data-v-dd57846e"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/tab-page/index/module6.vue"]
]);
wx.createComponent(m);