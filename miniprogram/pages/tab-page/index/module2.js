var e = require("../../../common/vendor.js"),
  o = require("../../../store/index.js"),
  t = require("../../../utils/toast.js"),
  r = require("../../../service/show-work.js"),
  s = require("../../../service/user.js"),
  n = require("../../../service/index.js"),
  i = require("../../../hook/useVideo.js"),
  a = require("../../../utils/phone.js"),
  l = require("../../../utils/work-detail-route.js"),
  u = require("../../../utils/common.js"),
  d = require("../../../hook/useTitlePosition.js");
if (require("../../../service/createXcx.js"), require("../../../utils/constant.js"), require("../../../utils/storage.js"), require("../../../service/request.js"), require("../../../service/params-factory.js"), require("../../../service/work.js"), require("../../../utils/format.js"), require("../../../utils/mUtils.js"), require("../../../service/navigator.js"), require("../../../service/visitorLog.js"), !Array) {
  e.resolveComponent("sg-image")()
}
Math || (c + m + f + v + h)();
const c = () => "../../../components/m-header/index.js",
  v = () => "../../../components/tabbar/index.js",
  f = () => "../../../components/contact/index.js",
  h = () => "../../../components/popup/index.js",
  m = () => "../../../components/home-video-section/index.js",
  p = e.defineComponent({
    __name: "module2",
    props: {
      loginFn: {
        type: Function,
        required: !0
      }
    },
    setup(c, {
      expose: v
    }) {
      const f = c,
        {
          proxy: h
        } = e.getCurrentInstance(),
        {
          init: m
        } = i.useVideo({
          videoId: "coverVideo"
        }),
        {
          hiddeTitle: p,
          titlePosition: g
        } = d.useTitlePosition(),
        w = e.ref(0),
        I = e.ref([]),
        x = e.ref(""),
        b = e.ref([]),
        y = e.ref(),
        j = e.ref(),
        C = e.ref(!1),
        q = e.ref(!1),
        V = e.ref(!1),
        k = e.ref([]),
        S = e.computed$1((() => {
          var e, t, r;
          return null == (r = null == (t = null == (e = o.store.state.showInfo) ? void 0 : e.homeCoverVideoVo) ? void 0 : t.homeCoverInfos) ? void 0 : r.map((e => e.url))
        })),
        T = e.computed$1((() => {
          var e, t, r;
          return 2 === o.store.state.indexCoverShowType && (null == (r = null == (t = null == (e = o.store.state.showInfo) ? void 0 : e.homeCoverVideoVo) ? void 0 : t.homeVideoV2) ? void 0 : r.url)
        })),
        U = e.computed$1((() => {
          var e;
          return null == (e = o.store.state.showInfo) ? void 0 : e.homeInfo
        }));
      e.onBeforeMount((async () => {
        var e, t, r, s;
        await P(), "1" === (null == (t = null == (e = o.store.state.showInfo) ? void 0 : e.opusClassifyShowAll) ? void 0 : t.configValue) && "" === x.value && (x.value = null == (r = I.value[0]) ? void 0 : r.id), (null == (s = o.store.state.showInfo) ? void 0 : s.haveOpenServicePackages) && async function() {
          const {
            data: e
          } = await n.fetchServiceComboList({
            pageIndex: 1,
            pageSize: 6,
            param: {
              userId: o.store.state.userId,
              isOpen: 0
            }
          });
          k.value = e.items.map((e => ({
            ...e,
            coverUrl: L(e.servicePackagePics)
          })))
        }()
      })), e.onMounted((() => {
        T.value && m()
      }));
      const _ = (o, t = "") => {
          if (x.value = t, "" === t) return y.value = 0;
          let r = 0;
          e.index.createSelectorQuery().in(h).select(`#tab_${t}`).boundingClientRect((e => {
            if (!e) return;
            r = e.width / 2;
            const t = o.currentTarget.offsetLeft;
            y.value = Math.max(t - j.value / 2 + r, 0)
          })).exec()
        },
        F = e => {
          w.value = e.detail.current
        },
        P = async () => {
          var t;
          try {
            const {
              data: s
            } = await r.fetchOpusClassify({
              userId: o.store.state.userId,
              collectionId: null == (t = o.store.getters.workFixed) ? void 0 : t.collectionId
            });
            I.value = s.filter((e => 1 !== e.isOpen)), console.log("classifyList.value", I.value), e.nextTick((() => {
              e.index.createSelectorQuery().in(h).select(".classify-list").boundingClientRect((e => {
                e && (j.value = Math.round(e.width))
              })).exec()
            }))
          } catch (e) {
            f.loginFn(e)
          }
        };

      function L(e) {
        const o = e.find((e => 1 === e.isCover)),
          t = e.find((e => 0 === e.isCover));
        return (null == o ? void 0 : o.url) || (null == t ? void 0 : t.url) || ""
      }
      const N = () => {
          o.store.commit("setClassifyId", x.value), e.index.navigateTo({
            url: "/pages/tab-page/page-work"
          })
        },
        O = () => {
          e.index.navigateTo({
            url: "/pages/tab-page/page-combo"
          })
        };
      const M = () => {
        var e;
        const {
          contactMobile: t
        } = (null == (e = o.store.state.showInfo) ? void 0 : e.homeInfo) || {};
        a.showPhoneSheet(t)
      };

      function A() {
        var r;
        const {
          lat: s,
          lon: n,
          address: i
        } = null == (r = o.store.state.showInfo) ? void 0 : r.homeInfo;
        if (!n || !s) return t.Toast("未提供");
        e.index.openLocation({
          latitude: Number(s),
          longitude: Number(n),
          address: i
        })
      }
      return e.watch(x, (async e => {
        var n, i;
        "" === x.value && "1" === (null == (i = null == (n = o.store.state.showInfo) ? void 0 : n.opusClassifyShowAll) ? void 0 : i.configValue) || (q.value || (q.value = !0, await async function() {
          const {
            data: e
          } = await s.getUserVipInfo({
            userId: o.store.state.userId
          });
          C.value = 2 === e.memberStatus
        }()), await (async e => {
          var s;
          t.Toast.loading("加载中");
          try {
            const n = C.value ? 8 : 3,
              {
                data: i
              } = await r.fetchOpusListByPage({
                pageIndex: 1,
                pageSize: n,
                param: {
                  userId: o.store.state.userId,
                  opusClassifyId: u.toNumberOrNull(e),
                  isOpen: 0,
                  collectionId: null == (s = o.store.getters.workFixed) ? void 0 : s.collectionId
                }
              });
            t.Toast.hideLoading(), b.value = (null == i ? void 0 : i.items.slice(0, 8)) || []
          } catch (e) {
            t.Toast.hideLoading(), f.loginFn(e)
          }
        })(e))
      }), {
        immediate: !0
      }), v({
        _fetchOpusClassify: P
      }), (t, r) => {
        var s, n, i, a, u, d, c, v, f, h, m, w, j, C, q, P, L, Q, $, B;
        return e.e({
          a: e.unref(o.store).state.headerHeightPx + "px",
          b: e.p({
            theme: "dark",
            "hide-back": e.unref(o.store).state.isShare,
            "render-home-icon": e.unref(o.store).state.isShare && e.unref(o.store).getters.isSelf,
            title: null == (n = null == (s = e.unref(o.store).state.showInfo) ? void 0 : s.homeInfo) ? void 0 : n.name
          }),
          c: e.unref(T)
        }, e.unref(T) ? {
          d: null == (u = null == (a = null == (i = e.unref(o.store).state.showInfo) ? void 0 : i.homeCoverVideoVo) ? void 0 : a.homeVideoV2) ? void 0 : u.url
        } : {
          e: e.f(e.unref(S), ((o, t, r) => ({
            a: "ddc84076-1-" + r,
            b: e.p({
              src: o,
              mode: "aspectFill",
              suffix: "?imageMogr2/thumbnail/1400x10000>/format/webp"
            }),
            c: t
          }))),
          f: e.o(F)
        }, {
          g: (null == (c = null == (d = e.unref(o.store).state.showInfo) ? void 0 : d.homeInfo) ? void 0 : c.logoUrl) + "?imageView2/1/w/200/q/75",
          h: e.t(null == (f = null == (v = e.unref(o.store).state.showInfo) ? void 0 : v.homeInfo) ? void 0 : f.name),
          i: e.t(null == (m = null == (h = e.unref(o.store).state.showInfo) ? void 0 : h.homeInfo) ? void 0 : m.synopsis),
          j: e.o(M),
          k: e.o((e => V.value = !0)),
          l: e.o(A),
          m: e.t((null == (w = e.unref(o.store).getters.workFixed) ? void 0 : w.name) || "作品"),
          n: I.value.length
        }, I.value.length ? e.e({
          o: "1" !== (null == (C = null == (j = e.unref(o.store).state.showInfo) ? void 0 : j.opusClassifyShowAll) ? void 0 : C.configValue)
        }, "1" !== (null == (P = null == (q = e.unref(o.store).state.showInfo) ? void 0 : q.opusClassifyShowAll) ? void 0 : P.configValue) ? {
          p: "" === x.value ? 1 : "",
          q: e.o((e => _(e)))
        } : {}, {
          r: e.f(I.value, ((o, t, r) => ({
            a: e.t(o.name),
            b: t,
            c: `tab_${o.id}`,
            d: x.value === o.id ? 1 : "",
            e: e.o((e => _(e, o.id)), t)
          }))),
          s: y.value
        }) : {}, {
          t: b.value.length
        }, b.value.length ? {
          v: e.f(b.value, ((o, t, r) => e.e({
            a: o.cutUrl || o.coverUrl || "https://image.toshow.cc/1/homeCover/1703335621_pw2Gc8k9yodWf70e41fc6f5d7e2b07cdfcd188f09f6f.jpg?imageView2/2/w/600/q/75"
          }, e.unref(p) ? {} : {
            b: e.t(o.name)
          }, {
            c: o.id,
            d: e.o((t => (o => {
              let t = "/pages/common/detail/index?workId=" + ("string" == typeof o ? o : o.id);
              "object" == typeof o && null !== o && (t = l.appendWorkDetailRouteParams(t, o)), e.index.navigateTo({
                url: t
              })
            })(o)), o.id)
          }))),
          w: !e.unref(p),
          x: e.n({
            "top-title": [1, 2].includes(e.unref(g))
          })
        } : {}, {
          y: b.value.length
        }, b.value.length ? {
          z: e.o(N)
        } : {}, {
          A: k.value.length
        }, (k.value.length, {}), {
          B: k.value.length
        }, k.value.length ? {
          C: e.t(e.unref(o.store).state.showInfo.navigationNameInfo.page4Name || "套餐"),
          D: e.f(k.value, ((o, t, r) => e.e({
            a: "ddc84076-2-" + r,
            b: e.p({
              src: o.coverUrl || "https://image.toshow.cc/1/homeCover/1703335621_pw2Gc8k9yodWf70e41fc6f5d7e2b07cdfcd188f09f6f.jpg",
              mode: "aspectFill",
              suffix: "?imageView2/2/w/600/q/75"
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
          E: e.o(O)
        } : {}, {
          F: e.unref(o.store).getters.homeVideoUrl
        }, (e.unref(o.store).getters.homeVideoUrl, {}), {
          G: e.p({
            bordered: !0,
            active: 0
          }),
          H: 2 * e.unref(o.store).state.safeBottom + 100 + "rpx",
          I: e.o((e => V.value = !1)),
          J: e.t((null == (L = e.unref(U)) ? void 0 : L.wechatQrCodeUrl) ? "长按添加微信" : "暂未上传二维码"),
          K: null == (Q = e.unref(U)) ? void 0 : Q.wechatQrCodeUrl
        }, (null == ($ = e.unref(U)) ? void 0 : $.wechatQrCodeUrl) ? {
          L: e.unref(U).wechatQrCodeUrl
        } : {}, {
          M: e.t((null == (B = e.unref(U)) ? void 0 : B.wechatNumber) ? e.unref(U).wechatNumber : "未提供"),
          N: e.o((e => V.value = e)),
          O: e.p({
            visible: V.value
          })
        })
      }
    }
  });
var g = e._export_sfc(p, [
  ["__scopeId", "data-v-ddc84076"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/tab-page/index/module2.vue"]
]);
wx.createComponent(g);