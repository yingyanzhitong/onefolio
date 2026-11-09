var e = require("../../../common/vendor.js"),
  o = require("../../../store/index.js"),
  t = require("../../../service/show-work.js"),
  i = require("../../../service/index.js"),
  r = require("../../../utils/toast.js"),
  s = require("../../../hook/useVideo.js"),
  n = require("../../../utils/work-detail-route.js"),
  l = require("../../../utils/common.js"),
  a = require("../../../hook/useTitlePosition.js");
if (require("../../../service/user.js"), require("../../../utils/constant.js"), require("../../../utils/storage.js"), require("../../../service/request.js"), require("../../../service/params-factory.js"), require("../../../utils/format.js"), require("../../../service/createXcx.js"), require("../../../service/work.js"), require("../../../utils/mUtils.js"), require("../../../service/navigator.js"), require("../../../service/visitorLog.js"), !Array) {
  e.resolveComponent("sg-image")()
}
Math || (c + f + u + d)();
const u = () => "../../../components/contact/index.js",
  d = () => "./ui/module8-left.js",
  c = () => "../../../components/m-header/index.js",
  f = () => "../../../components/home-video-section/index.js",
  v = e.defineComponent({
    __name: "module8",
    emits: ["contentScroll"],
    setup(u, {
      emit: d
    }) {
      const c = e.ref(!1),
        f = e.ref(0),
        v = e.ref([]),
        m = e.computed$1((() => (v.value || []).filter((e => 1 !== e.isOpen)))),
        h = e.ref([]),
        p = e.ref(""),
        g = e.ref([]),
        w = e.ref(!1),
        x = e.ref([]);

      function I(e) {
        d("contentScroll", e.detail.scrollTop)
      }
      const y = e.ref(0),
        b = e.ref(0),
        j = e.ref("237rpx"),
        {
          hiddeTitle: C,
          titlePosition: k
        } = a.useTitlePosition(),
        {
          proxy: q
        } = e.getCurrentInstance(),
        {
          init: V
        } = s.useVideo({
          videoId: "coverVideo"
        });
      let P = null;
      const T = e.computed$1((() => {
          var e, t, i;
          return null == (i = null == (t = null == (e = o.store.state.showInfo) ? void 0 : e.homeCoverVideoVo) ? void 0 : t.homeCoverInfos) ? void 0 : i.map((e => e.url))
        })),
        S = e.computed$1((() => {
          var e, t, i;
          return 2 === o.store.state.indexCoverShowType && (null == (i = null == (t = null == (e = o.store.state.showInfo) ? void 0 : e.homeCoverVideoVo) ? void 0 : t.homeVideoV2) ? void 0 : i.url)
        }));
      e.onMounted((() => {
        var o, t;
        S.value && V(), P = () => A(), null == (t = (o = e.index).onWindowResize) || t.call(o, P), A()
      })), e.onBeforeUnmount((() => {
        var o, t;
        P && (null == (t = (o = e.index).offWindowResize) || t.call(o, P), P = null)
      })), e.onBeforeMount((async () => {
        var t, s, n;
        r.Toast.loading(), await L(), setTimeout((() => {
          e.index.createSelectorQuery().in(q).select(".classify-wrap").boundingClientRect((e => {
            b.value = Math.round(e.width), console.log(b.value)
          })).exec()
        }), 300), p.value = "1" !== (null == (s = null == (t = o.store.state.showInfo) ? void 0 : t.opusClassifyShowAll) ? void 0 : s.configValue) ? "" : null == (n = m.value[0]) ? void 0 : n.id, await O(p.value), await async function() {
          const {
            data: e
          } = await i.fetchServiceComboList({
            pageIndex: 1,
            pageSize: 8,
            param: {
              userId: o.store.state.userId,
              isOpen: 0
            }
          });
          g.value = e.items.map((e => {
            const o = e.servicePackagePics.find((e => 1 === e.isCover)),
              t = e.servicePackagePics.length > 0 ? e.servicePackagePics.find((e => 0 === e.isCover)) || e.servicePackagePics[0] : null;
            return {
              ...e,
              coverUrl: (null == o ? void 0 : o.url) || (null == t ? void 0 : t.url) || ""
            }
          }))
        }(), c.value = !0, r.Toast.hideLoading()
      }));
      const U = e => {
        f.value = e.detail.current
      };
      async function _(e) {
        r.Toast.loading(), p.value = e, await O(e), $(e), r.Toast.hideLoading()
      }
      const $ = o => {
        if ("" === o) return y.value = 0;
        e.index.createSelectorQuery().in(q).selectAll(".sort-item").boundingClientRect((e => {
          if (!(null == e ? void 0 : e.length)) return;
          const t = e.findIndex((e => e.id === `tab_${o}`));
          if (t < 0) return;
          const i = e.slice(0, t).reduce(((e, o) => e + o.width), 0),
            r = e[t].width / 2;
          y.value = Math.max(i - b.value / 2 + r, 0), console.log(y.value)
        })).exec()
      };

      function F() {
        o.store.commit("setClassifyId", p.value), e.index.navigateTo({
          url: "/pages/tab-page/page-work"
        })
      }
      const L = async () => {
        var e;
        const i = await Promise.all(o.store.state.menuList.filter((e => 2 === e.menuType)).map((e => async function(e) {
          return new Promise((async i => {
            const {
              data: r
            } = await t.fetchOpusClassify({
              userId: o.store.state.userId,
              needCoverUrl: !1,
              collectionId: e
            });
            i({
              cid: e,
              list: r.filter((e => 1 !== e.isOpen))
            })
          }))
        }(e.collectionId))));
        x.value = i, v.value = null == (e = i.find((e => {
          var t;
          return e.cid === (null == (t = o.store.getters.workFixed) ? void 0 : t.collectionId)
        }))) ? void 0 : e.list
      }, M = () => {
        e.index.navigateTo({
          url: "/pages/tab-page/page-combo"
        })
      };
      async function O(e) {
        var i;
        const {
          data: r
        } = await t.fetchOpusListByPage({
          pageIndex: 1,
          pageSize: 8,
          param: {
            userId: o.store.state.userId,
            opusClassifyId: l.toNumberOrNull(e),
            isOpen: 0,
            collectionId: null == (i = o.store.getters.workFixed) ? void 0 : i.collectionId
          }
        });
        h.value = r.items, A()
      }

      function A() {
        e.nextTick((() => {
          e.index.createSelectorQuery().in(q).select(".work-list .work-item").boundingClientRect((e => {
            (null == e ? void 0 : e.width) && (j.value = Math.round(117 * e.width / 175) + "px")
          })).exec()
        }))
      }
      return (t, i) => {
        var r, s, l, a, u, d, v, b, q, V, P, $, L, O, A;
        return e.e({
          a: e.p({
            "hide-back": e.unref(o.store).state.isShare,
            "render-home-icon": e.unref(o.store).state.isShare && e.unref(o.store).getters.isSelf
          }),
          b: e.o((e => w.value = !w.value)),
          c: e.t(null == (r = e.unref(o.store).state.showInfo) ? void 0 : r.homeInfo.name),
          d: e.unref(o.store).state.headerHeightPx + "px",
          e: `calc(${e.unref(o.store).state.headerHeightPx}px + 64rpx)`,
          f: e.unref(S)
        }, e.unref(S) ? {
          g: null == (l = null == (s = e.unref(o.store).state.showInfo) ? void 0 : s.homeCoverVideoVo.homeVideoV2) ? void 0 : l.url
        } : {
          h: e.f(e.unref(T), ((o, t, i) => ({
            a: "274f2bc0-1-" + i,
            b: e.p({
              src: o,
              mode: "aspectFill",
              suffix: "?imageMogr2/thumbnail/1400x10000>/format/webp"
            }),
            c: t
          }))),
          i: e.o(U),
          j: e.f(null == (a = e.unref(T)) ? void 0 : a.length, ((e, o, t) => ({
            a: e,
            b: f.value === e - 1 ? 1 : ""
          })))
        }, {
          k: e.t((null == (u = e.unref(o.store).getters.workFixed) ? void 0 : u.name) || "作品"),
          l: "1" !== (null == (v = null == (d = e.unref(o.store).state.showInfo) ? void 0 : d.opusClassifyShowAll) ? void 0 : v.configValue)
        }, "1" !== (null == (q = null == (b = e.unref(o.store).state.showInfo) ? void 0 : b.opusClassifyShowAll) ? void 0 : q.configValue) ? {
          m: "" === p.value ? 1 : "",
          n: e.o((e => _("")))
        } : {}, {
          o: e.f(e.unref(m), ((o, t, i) => ({
            a: e.t(o.name),
            b: p.value === o.id ? 1 : "",
            c: o.id,
            d: `tab_${o.id}`,
            e: e.o((e => o.id && _(o.id)), o.id)
          }))),
          p: y.value,
          q: h.value.length > 0
        }, h.value.length > 0 ? {
          r: e.f(h.value, ((o, t, i) => e.e({
            a: "274f2bc0-2-" + i,
            b: e.p({
              src: o.cutUrl || o.coverUrl || "https://image.toshow.cc/1/homeCover/1703335621_pw2Gc8k9yodWf70e41fc6f5d7e2b07cdfcd188f09f6f.jpg",
              mode: "aspectFill",
              suffix: "?imageView2/2/w/600/q/75",
              styles: {
                width: "100%",
                height: j.value,
                display: "block"
              }
            })
          }, e.unref(C) ? {} : {
            c: e.t(o.name)
          }, {
            d: `tab_${o.id}`,
            e: o.id,
            f: e.o((t => (o => {
              let t = "/pages/common/detail/index?workId=" + ("string" == typeof o ? o : o.id) + "&type=2";
              "object" == typeof o && null !== o && (t = n.appendWorkDetailRouteParams(t, o)), e.index.navigateTo({
                url: t
              })
            })(o)), o.id)
          }))),
          s: !e.unref(C),
          t: e.n({
            "top-title": [1, 2].includes(e.unref(k))
          })
        } : {}, {
          v: e.o(F),
          w: g.value.length > 0
        }, g.value.length > 0 ? {
          x: e.t(e.unref(o.store).state.showInfo.navigationNameInfo.page4Name || "套餐"),
          y: e.f(g.value, ((o, t, i) => e.e({
            a: "274f2bc0-3-" + i,
            b: e.p({
              src: o.coverUrl || "https://image.toshow.cc/1/homeCover/1703335621_pw2Gc8k9yodWf70e41fc6f5d7e2b07cdfcd188f09f6f.jpg",
              mode: "aspectFill",
              suffix: "?imageView2/2/w/600/q/75",
              styles: {
                width: "100%",
                height: j.value
              }
            }),
            c: e.t(o.name),
            d: o.amount
          }, (o.amount, {}), {
            e: e.t(o.amount || "价格面议"),
            f: o.id,
            g: e.o((t => {
              return i = o.id, void e.index.navigateTo({
                url: `/pages/sub-index/combo-detail/index?id=${i}`
              });
              var i
            }), o.id)
          }))),
          z: e.o(M)
        } : {}, {
          A: e.unref(o.store).getters.homeVideoUrl
        }, e.unref(o.store).getters.homeVideoUrl ? {
          B: e.p({
            dark: !0,
            flush: !0
          })
        } : {}, {
          C: e.unref(o.store).state.showInfo
        }, e.unref(o.store).state.showInfo ? {
          D: null == (P = null == (V = e.unref(o.store).state.showInfo) ? void 0 : V.homeInfo) ? void 0 : P.logoUrl,
          E: e.t(null == (L = null == ($ = e.unref(o.store).state.showInfo) ? void 0 : $.homeInfo) ? void 0 : L.name),
          F: e.t(null == (A = null == (O = e.unref(o.store).state.showInfo) ? void 0 : O.homeInfo) ? void 0 : A.synopsis)
        } : {}, {
          G: e.o((e => w.value = e)),
          H: e.p({
            type: "left",
            classifyList: x.value,
            hasCombo: g.value.length > 0,
            visible: w.value
          }),
          I: c.value ? "1" : 0,
          J: e.o(I)
        })
      }
    }
  });
var m = e._export_sfc(v, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/tab-page/index/module8.vue"]
]);
wx.createComponent(m);