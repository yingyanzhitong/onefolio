var e = require("../../../common/vendor.js"),
  o = require("../../../service/show-work.js"),
  t = require("../../../store/index.js"),
  r = require("../../../service/index.js"),
  i = require("../../../service/work.js"),
  s = require("../../../hook/useVideo.js"),
  n = require("../../../utils/work-detail-route.js"),
  a = require("../../../hook/useTitlePosition.js");
if (require("../../../service/request.js"), require("../../../utils/toast.js"), require("../../../service/params-factory.js"), require("../../../utils/common.js"), require("../../../utils/constant.js"), require("../../../utils/storage.js"), require("../../../service/visitorLog.js"), require("../../../service/user.js"), require("../../../utils/format.js"), require("../../../service/createXcx.js"), require("../../../utils/mUtils.js"), require("../../../service/navigator.js"), !Array) {
  e.resolveComponent("sg-image")()
}
Math || (u + c + l + d)();
const l = () => "../../../components/contact/index.js",
  u = () => "../../../components/m-header/index.js",
  d = () => "../../../components/tabbar/index.js",
  c = () => "../../../components/home-video-section/index.js",
  f = e.defineComponent({
    __name: "module7",
    props: {
      loginFn: {
        type: Function,
        required: !0
      }
    },
    setup(l) {
      const u = l,
        {
          init: d
        } = s.useVideo({
          videoId: "coverVideo"
        }),
        {
          hiddeTitle: c,
          titlePosition: f
        } = a.useTitlePosition();
      e.onBeforeMount((() => {
        var e;
        F(), async function() {
          var e;
          const {
            data: o
          } = await i.fetchOpusListByPage({
            pageIndex: 1,
            pageSize: 6,
            param: {
              userId: t.store.state.userId,
              opusClassifyId: null,
              isOpen: 0,
              collectionId: null == (e = t.store.getters.workFixed) ? void 0 : e.collectionId
            }
          });
          h.value = o, y(), console.log(h.value, 22222)
        }(), (null == (e = t.store.state.showInfo) ? void 0 : e.haveOpenServicePackages) && async function() {
          const {
            data: e
          } = await r.fetchServiceComboList({
            pageIndex: 1,
            pageSize: 4,
            param: {
              userId: t.store.state.userId,
              isOpen: 0
            }
          });
          m.value = e.items.map((e => ({
            ...e,
            coverUrl: C(e.servicePackagePics)
          })))
        }()
      }));
      const v = e.ref([]),
        p = e.ref(0),
        m = e.ref([]),
        h = e.ref([]),
        g = e.ref("301rpx"),
        x = e.getCurrentInstance();
      let w = null;
      const b = e.computed$1((() => {
          var e;
          return (null == (e = t.store.state.showInfo) ? void 0 : e.useTemplateInfo.templateId) || 0
        })),
        I = e.computed$1((() => {
          var e, o, r;
          return null == (r = null == (o = null == (e = t.store.state.showInfo) ? void 0 : e.homeCoverVideoVo) ? void 0 : o.homeCoverInfos) ? void 0 : r.map((e => e.url))
        })),
        j = e.computed$1((() => {
          var e, o, r;
          return 2 === t.store.state.indexCoverShowType && (null == (r = null == (o = null == (e = t.store.state.showInfo) ? void 0 : e.homeCoverVideoVo) ? void 0 : o.homeVideoV2) ? void 0 : r.url)
        }));
      e.onMounted((() => {
        var o, t;
        j.value && d(), w = () => y(), null == (t = (o = e.index).onWindowResize) || t.call(o, w), y()
      })), e.onBeforeUnmount((() => {
        var o, t;
        w && (null == (t = (o = e.index).offWindowResize) || t.call(o, w), w = null)
      }));

      function q() {
        e.index.navigateTo({
          url: "/pages/tab-page/page-work"
        })
      }

      function y() {
        e.nextTick((() => {
          e.index.createSelectorQuery().in(null == x ? void 0 : x.proxy).select(".list-wrap .work-item").boundingClientRect((e => {
            (null == e ? void 0 : e.width) && (g.value = Math.round(4 * e.width / 3) + "px")
          })).exec()
        }))
      }
      const k = e => {
          p.value = e.detail.current
        },
        F = async () => {
          var e;
          try {
            const {
              data: r
            } = await o.fetchOpusClassify({
              userId: t.store.state.userId,
              collectionId: null == (e = t.store.getters.workFixed) ? void 0 : e.collectionId
            });
            v.value = r.filter((e => !!e.picUrl && 1 !== e.isOpen))
          } catch (e) {
            u.loginFn(e)
          }
        }, V = o => {
          t.store.commit("setClassifyId", o), e.index.navigateTo({
            url: "/pages/tab-page/page-work"
          })
        };

      function C(e) {
        const o = e.find((e => 1 === e.isCover)),
          t = e.find((e => 0 === e.isCover));
        return (null == o ? void 0 : o.url) || (null == t ? void 0 : t.url) || ""
      }
      const U = () => {
        e.index.navigateTo({
          url: "/pages/tab-page/page-combo"
        })
      };
      return (o, r) => {
        var i, s, a, l, u, d, x, w, y, F, C;
        return e.e({
          a: e.p({
            theme: "dark",
            "hide-back": e.unref(t.store).state.isShare,
            "render-home-icon": e.unref(t.store).state.isShare && e.unref(t.store).getters.isSelf,
            title: null == (i = e.unref(t.store).state.showInfo) ? void 0 : i.homeInfo.name
          }),
          b: e.unref(j)
        }, e.unref(j) ? {
          c: null == (a = null == (s = e.unref(t.store).state.showInfo) ? void 0 : s.homeCoverVideoVo.homeVideoV2) ? void 0 : a.url,
          d: e.unref(t.store).state.headerHeightPx + "px"
        } : {
          e: e.f(e.unref(I), ((o, t, r) => ({
            a: "276b5ac2-1-" + r,
            b: e.p({
              src: o,
              mode: "aspectFill",
              suffix: "?imageMogr2/thumbnail/1400x10000>/format/webp"
            }),
            c: t
          }))),
          f: e.unref(t.store).state.headerHeightPx + "px",
          g: e.o(k),
          h: e.f(null == (l = e.unref(I)) ? void 0 : l.length, ((e, o, t) => ({
            a: e,
            b: p.value === e - 1 ? 1 : ""
          })))
        }, {
          i: v.value.length
        }, v.value.length ? e.e({
          j: 2 === v.value.length
        }, 2 === v.value.length ? {
          k: e.p({
            src: v.value[0].picUrl,
            mode: "aspectFill",
            suffix: "?imageView2/2/w/500/q/85",
            styles: {
              width: "100rpx",
              height: "100rpx",
              borderRadius: "50%",
              border: "12rpx solid #F5F5F5"
            }
          }),
          l: e.t(v.value[0].name),
          m: e.o((e => V(v.value[0].id))),
          n: e.p({
            src: v.value[1].picUrl,
            mode: "aspectFill",
            suffix: "?imageView2/2/w/500/q/85",
            styles: {
              width: "100rpx",
              height: "100rpx",
              borderRadius: "50%",
              border: "12rpx solid #F5F5F5"
            }
          }),
          o: e.t(v.value[1].name),
          p: e.o((e => V(v.value[1].id)))
        } : {
          q: e.f(v.value, ((o, t, r) => ({
            a: "276b5ac2-4-" + r,
            b: e.p({
              src: o.picUrl,
              mode: "aspectFill",
              suffix: "?imageView2/2/w/500/q/85",
              styles: {
                width: "100rpx",
                height: "100rpx",
                borderRadius: "50%",
                border: "12rpx solid #F5F5F5"
              }
            }),
            c: e.t(o.name),
            d: o.id,
            e: e.o((e => V(o.id)), o.id)
          })))
        }, {
          r: v.value.length <= 5 ? 1 : "",
          s: v.value.length > 5 ? 1 : ""
        }) : {}, {
          t: e.t((null == (u = e.unref(t.store).getters.workFixed) ? void 0 : u.name) || "作品"),
          v: e.o(q),
          w: e.f(h.value, ((o, t, r) => e.e({
            a: "276b5ac2-5-" + r,
            b: e.p({
              src: o.img || "https://image.toshow.cc/1/homeCover/1703335621_pw2Gc8k9yodWf70e41fc6f5d7e2b07cdfcd188f09f6f.jpg",
              mode: "aspectFill",
              suffix: "?imageView2/0/w/500/q/75",
              styles: {
                width: "100%",
                height: g.value,
                display: "block",
                ...0 === e.unref(f) ? {
                  borderRadius: "8rpx"
                } : {}
              }
            })
          }, e.unref(c) ? {} : {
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
          x: !e.unref(c),
          y: e.n({
            "top-title": [1, 2].includes(e.unref(f))
          }),
          z: e.o(q),
          A: m.value.length
        }, m.value.length ? {
          B: e.t(e.unref(t.store).state.showInfo.navigationNameInfo.page4Name || "套餐"),
          C: e.o(U),
          D: e.f(m.value, ((o, t, r) => e.e({
            a: "276b5ac2-6-" + r,
            b: e.p({
              src: o.coverUrl || "https://image.toshow.cc/1/homeCover/1703335621_pw2Gc8k9yodWf70e41fc6f5d7e2b07cdfcd188f09f6f.jpg",
              mode: "aspectFill",
              suffix: "?imageView2/1/w/800/q/75",
              styles: {
                width: "348rpx",
                height: "348rpx"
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
          E: e.o(U)
        } : {}, {
          F: e.unref(t.store).getters.homeVideoUrl
        }, (e.unref(t.store).getters.homeVideoUrl, {}), {
          G: null == (x = null == (d = e.unref(t.store).state.showInfo) ? void 0 : d.homeInfo) ? void 0 : x.logoUrl,
          H: e.t(null == (y = null == (w = e.unref(t.store).state.showInfo) ? void 0 : w.homeInfo) ? void 0 : y.name),
          I: e.t(null == (C = null == (F = e.unref(t.store).state.showInfo) ? void 0 : F.homeInfo) ? void 0 : C.synopsis),
          J: e.p({
            showSpace: 4 !== e.unref(b)
          }),
          K: e.p({
            active: 0,
            bordered: !0
          }),
          L: 2 * e.unref(t.store).state.safeBottom + 100 + "rpx"
        })
      }
    }
  });
var v = e._export_sfc(f, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/tab-page/index/module7.vue"]
]);
wx.createComponent(v);