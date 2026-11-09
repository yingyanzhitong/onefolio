var e = require("../../../common/vendor.js"),
  o = require("../../../service/show-work.js"),
  r = require("../../../store/index.js"),
  t = require("../../../service/index.js"),
  n = require("../../../hook/useVideo.js");
if (require("../../../service/request.js"), require("../../../utils/toast.js"), require("../../../service/params-factory.js"), require("../../../utils/common.js"), require("../../../utils/constant.js"), require("../../../utils/storage.js"), require("../../../service/visitorLog.js"), require("../../../service/user.js"), require("../../../utils/format.js"), require("../../../service/createXcx.js"), require("../../../service/work.js"), require("../../../utils/mUtils.js"), require("../../../service/navigator.js"), !Array) {
  e.resolveComponent("sg-image")()
}
Math || (i + a + s + u)();
const s = () => "../../../components/contact/index.js",
  i = () => "../../../components/m-header/index.js",
  u = () => "../../../components/tabbar/index.js",
  a = () => "../../../components/home-video-section/index.js",
  l = e.defineComponent({
    __name: "module3",
    props: {
      loginFn: {
        type: Function,
        required: !0
      }
    },
    setup(s) {
      const i = s,
        {
          init: u
        } = n.useVideo({
          videoId: "coverVideo"
        });
      e.onBeforeMount((() => {
        var e;
        x(), (null == (e = r.store.state.showInfo) ? void 0 : e.haveOpenServicePackages) && async function() {
          const {
            data: e
          } = await t.fetchServiceComboList({
            pageIndex: 1,
            pageSize: 6,
            param: {
              userId: r.store.state.userId,
              isOpen: 0
            }
          });
          d.value = e.items.map((e => ({
            ...e,
            coverUrl: j(e.servicePackagePics)
          }))), b()
        }()
      }));
      const a = e.ref([]),
        l = e.ref(0),
        d = e.ref([]),
        c = e.ref("240rpx"),
        f = e.getCurrentInstance();
      let v = null;
      const m = e.computed$1((() => {
          var e;
          return (null == (e = r.store.state.showInfo) ? void 0 : e.useTemplateInfo.templateId) || 0
        })),
        p = e.computed$1((() => {
          var e, o, t;
          return null == (t = null == (o = null == (e = r.store.state.showInfo) ? void 0 : e.homeCoverVideoVo) ? void 0 : o.homeCoverInfos) ? void 0 : t.map((e => e.url))
        })),
        h = e.computed$1((() => {
          var e, o;
          return 2 === r.store.state.indexCoverShowType && (null == (o = null == (e = r.store.state.showInfo) ? void 0 : e.homeCoverVideoVo.homeVideoV2) ? void 0 : o.url)
        }));

      function g() {
        e.index.navigateTo({
          url: "/pages/tab-page/page-work"
        })
      }
      e.onMounted((() => {
        var o, r;
        h.value && u(), v = () => b(), null == (r = (o = e.index).onWindowResize) || r.call(o, v), b()
      })), e.onBeforeUnmount((() => {
        var o, r;
        v && (null == (r = (o = e.index).offWindowResize) || r.call(o, v), v = null)
      }));
      const w = e => {
          l.value = e.detail.current
        },
        x = async () => {
          var e;
          try {
            const {
              data: t
            } = await o.fetchOpusClassify({
              userId: r.store.state.userId,
              collectionId: null == (e = r.store.getters.workFixed) ? void 0 : e.collectionId
            });
            a.value = t.filter((e => !!e.picUrl && 1 !== e.isOpen))
          } catch (e) {
            i.loginFn(e)
          }
        }, I = o => {
          r.store.commit("setClassifyId", o), e.index.navigateTo({
            url: "/pages/tab-page/page-work"
          })
        };

      function j(e) {
        const o = e.find((e => 1 === e.isCover)),
          r = e.find((e => 0 === e.isCover));
        return (null == o ? void 0 : o.url) || (null == r ? void 0 : r.url) || ""
      }
      const q = () => {
        e.index.navigateTo({
          url: "/pages/tab-page/page-combo"
        })
      };

      function b() {
        e.nextTick((() => {
          e.index.createSelectorQuery().in(null == f ? void 0 : f.proxy).select(".work-list .work-item").boundingClientRect((e => {
            (null == e ? void 0 : e.width) && (c.value = Math.round(120 * e.width / 171) + "px")
          })).exec()
        }))
      }
      return (o, t) => {
        var n, s, i, u, f, v, x, j, b, V, C;
        return e.e({
          a: e.p({
            theme: "dark",
            "hide-back": e.unref(r.store).state.isShare,
            "render-home-icon": e.unref(r.store).state.isShare && e.unref(r.store).getters.isSelf,
            title: null == (n = e.unref(r.store).state.showInfo) ? void 0 : n.homeInfo.name
          }),
          b: e.unref(h)
        }, e.unref(h) ? {
          c: null == (i = null == (s = e.unref(r.store).state.showInfo) ? void 0 : s.homeCoverVideoVo.homeVideoV2) ? void 0 : i.url,
          d: 4 === e.unref(m) ? 1 : ""
        } : {
          e: e.f(e.unref(p), ((o, r, t) => ({
            a: "27dc16ca-1-" + t,
            b: e.p({
              src: o,
              mode: "aspectFill",
              suffix: "?imageMogr2/thumbnail/1400x10000>/format/webp"
            }),
            c: r
          }))),
          f: 4 === e.unref(m) ? 1 : "",
          g: e.o(w),
          h: e.f(null == (u = e.unref(p)) ? void 0 : u.length, ((e, o, r) => ({
            a: e,
            b: l.value === e - 1 ? 1 : ""
          })))
        }, {
          i: e.unref(r.store).state.headerHeightPx + "px",
          j: e.t((null == (f = e.unref(r.store).getters.workFixed) ? void 0 : f.name) || "作品"),
          k: 4 === e.unref(m)
        }, (e.unref(m), {}), {
          l: a.value.length
        }, a.value.length ? e.e({
          m: e.f(a.value, ((o, r, t) => ({
            a: "27dc16ca-2-" + t,
            b: e.p({
              src: o.picUrl,
              mode: "aspectFill",
              suffix: 4 === e.unref(m) ? "?imageView2/2/w/500/q/85" : "?imageView2/2/w/1400/q/85"
            }),
            c: e.t(o.name),
            d: o.id,
            e: e.o((e => I(o.id)), o.id)
          }))),
          n: a.value.length % 2 != 0 && 4 === e.unref(m)
        }, a.value.length % 2 != 0 && 4 === e.unref(m) ? {
          o: e.o(g)
        } : {}) : {
          p: e.o((e => I("")))
        }, {
          q: d.value.length
        }, d.value.length ? e.e({
          r: 4 === e.unref(m)
        }, (e.unref(m), {}), {
          s: e.t(e.unref(r.store).state.showInfo.navigationNameInfo.page4Name || "套餐"),
          t: 4 === e.unref(m)
        }, (e.unref(m), {}), {
          v: e.f(d.value, ((o, r, t) => e.e({
            a: "27dc16ca-3-" + t,
            b: e.p({
              src: o.coverUrl || "https://image.toshow.cc/1/homeCover/1703335621_pw2Gc8k9yodWf70e41fc6f5d7e2b07cdfcd188f09f6f.jpg",
              mode: "aspectFill",
              suffix: "?imageView2/2/w/600/q/75",
              styles: {
                width: "100%",
                height: c.value
              }
            }),
            c: e.t(o.name),
            d: o.amount
          }, (o.amount, {}), {
            e: e.t(o.amount || "价格面议"),
            f: o.id,
            g: e.o((r => {
              return t = o.id, void e.index.navigateTo({
                url: `/pages/sub-index/combo-detail/index?id=${t}`
              });
              var t
            }), o.id)
          }))),
          w: e.t(4 === e.unref(m) ? "查看更多" : "MORE"),
          x: e.o(q)
        }) : {}, {
          y: e.unref(r.store).getters.homeVideoUrl
        }, e.unref(r.store).getters.homeVideoUrl ? e.e({
          z: 4 === e.unref(m)
        }, (e.unref(m), {}), {
          A: 4 === e.unref(m)
        }, (e.unref(m), {})) : {}, {
          B: e.n(`template-${e.unref(m)}`),
          C: 4 === e.unref(m) && e.unref(r.store).state.showInfo
        }, 4 === e.unref(m) && e.unref(r.store).state.showInfo ? {
          D: null == (x = null == (v = e.unref(r.store).state.showInfo) ? void 0 : v.homeInfo) ? void 0 : x.logoUrl,
          E: e.t(null == (b = null == (j = e.unref(r.store).state.showInfo) ? void 0 : j.homeInfo) ? void 0 : b.name),
          F: e.t(null == (C = null == (V = e.unref(r.store).state.showInfo) ? void 0 : V.homeInfo) ? void 0 : C.synopsis)
        } : {}, {
          G: e.p({
            showSpace: 4 !== e.unref(m)
          }),
          H: e.p({
            active: 0,
            bordered: !0
          }),
          I: 2 * e.unref(r.store).state.safeBottom + 100 + "rpx"
        })
      }
    }
  });
var d = e._export_sfc(l, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/tab-page/index/module3.vue"]
]);
wx.createComponent(d);