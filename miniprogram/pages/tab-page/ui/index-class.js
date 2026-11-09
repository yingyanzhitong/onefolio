var e = require("../../../common/vendor.js"),
  t = require("../../../service/show-work.js"),
  o = require("../../../hook/useVisitorDuration.js"),
  n = require("../../../service/user.js"),
  a = require("../../../store/index.js"),
  i = require("../../../utils/toast.js"),
  s = require("../../../hook/get-mobile.js"),
  r = require("../../../service/work.js"),
  l = require("../../../utils/work-detail-route.js"),
  u = require("../../../utils/common.js"),
  f = require("../../../hook/useTitlePosition.js");
require("../../../service/request.js"), require("../../../service/params-factory.js"), require("../../../utils/storage.js"), require("../../../utils/constant.js"), require("../../../service/visitorLog.js"), require("../../../utils/format.js"), require("../../../service/createXcx.js"), require("../../../utils/mUtils.js"), require("../../../service/navigator.js"), Math || (v + c + d)();
const c = () => "../../../components/contact/index.js",
  v = () => "../../../components/m-waterfall/m-waterfall.js",
  d = () => "../../../components/lib-comp/pwd-with-visite/index.js",
  h = e.defineComponent({
    __name: "index-class",
    props: {
      isTab: {
        type: Boolean,
        required: !0,
        default: !1
      },
      theme: {
        type: String,
        required: !0,
        default: ""
      },
      loginFn: {
        type: Function,
        required: !0
      }
    },
    setup(c, {
      expose: v
    }) {
      const d = c;
      e.onReachBottom((() => {
        console.log("more"), k.value && (R += 1, K(p.value || m.value, R, 11, !1))
      }));
      const h = e.ref([]),
        g = e.ref(""),
        p = e.ref(""),
        m = e.ref(+a.store.state.classifyId > -1 && a.store.state.classifyId || ""),
        y = e.ref([]),
        w = e.ref(),
        I = e.ref(),
        x = e.ref(),
        b = e.ref();
      e.ref(null);
      const {
        proxy: C
      } = e.getCurrentInstance(), {
        isNeedGetMobile: j,
        getMobile: S
      } = s.useGetMobile(), {
        hiddeTitle: q,
        titlePosition: T
      } = f.useTitlePosition(), V = e.ref(0);
      let R = e.unref(1);
      const k = e.ref(!0),
        M = e.ref(!1),
        U = e.ref(!1),
        A = e.ref(!1),
        $ = e.ref(!0),
        L = e.ref(0);
      e.ref([]), e.ref(0);
      const O = e.ref(!1),
        B = e.ref(730),
        F = e.computed$1((() => {
          var e;
          return 4 == +(null == (e = a.store.state.showInfo) ? void 0 : e.htSysConfig.configValue)
        }));
      e.computed$1((() => d.isTab ? 2 * a.store.state.safeHeight + 100 : 148));
      const _ = e.computed$1((() => 0 === T.value ? {} : F.value ? {
        marginBottom: 1 === L.value ? "20rpx" : "10rpx"
      } : {
        marginBottom: "10rpx"
      }));

      function N(e) {
        const t = function(e) {
          if ("string" == typeof e && e.includes(":")) {
            const [t, o] = e.split(":").map(Number);
            return t > 0 && o > 0 ? t / o : 0
          }
          return Number(e)
        }(e);
        return !t || t <= 0 ? "480rpx" : `${Math.min(1===L.value?804:1052,Math.round(B.value/t))}rpx`
      }

      function P(e) {
        R = 1, p.value = e, K(e || m.value)
      }
      async function H(e = !1) {
        var t, o, n;
        if (!$.value) return $.value = !0;
        await Q();
        const i = "1" === (null == (o = null == (t = a.store.state.showInfo) ? void 0 : t.opusClassifyShowAll) ? void 0 : o.configValue) && "" === m.value ? null == (n = h.value[0]) ? void 0 : n.id : m.value;
        ee.value = h.value.find((e => e.id === +i)).childList, e ? await K(i, 1, 11 * R) : (R = 1, await K(i)), m.value = i, te()
      }
      e.computed$1((() => {
        var e;
        return (null == (e = a.store.state.showInfo) ? void 0 : e.haveOpenServicePackages) && !d.isTab
      })), e.watch((() => [F.value, L.value, y.value.length]), (() => {
        F.value && e.nextTick((() => {
          e.index.createSelectorQuery().in(C).select(".work-image").boundingClientRect((t => {
            if (!(null == t ? void 0 : t.width)) return;
            const {
              windowWidth: o
            } = e.index.getSystemInfoSync();
            B.value = Math.round(t.width * (750 / o))
          })).exec()
        }))
      })), e.onUnload((() => {
        a.store.commit("setClassifyId", "")
      })), e.onBeforeMount((() => {
        setTimeout((() => {
          var e;
          L.value = +(null == (e = a.store.state.showInfo) ? void 0 : e.classifyStyle.configValue)
        }), 300)
      }));
      const D = async (e, n) => {
        try {
          await t.doLikeOrCancel({
            resourceId: e.id,
            optType: n,
            type: 1
          }), e.manner = n, t.saveVisitorInfo({
            type: 2,
            userId: a.store.state.userId,
            visitOrShareType: 1,
            visitorId: a.store.state.showUserInfo.uuid,
            detailsId: e.id,
            source: o.getSourceByScene()
          }).catch((e => console.error("[访客足迹] 点赞上报失败", e))), te()
        } catch (e) {
          d.loginFn(e)
        }
      }, z = e.ref(""), G = e.ref(""), Q = async () => {
        try {
          const {
            data: o
          } = await t.fetchOpusClassify({
            userId: Y.value,
            needCoverUrl: !1
          });
          h.value = o.filter((e => 1 !== e.isOpen)).map((e => {
            var t;
            return {
              ...e,
              childList: (null == (t = e.childList) ? void 0 : t.filter((e => 1 !== e.isOpen))) || []
            }
          })), h.value.forEach((e => {
            e.id == m.value && (G.value = e.picUrl, z.value = e.name)
          })), setTimeout((() => {
            const t = [".sort-module", ".sort-vertical"][L.value];
            e.index.createSelectorQuery().in(C).select(t).boundingClientRect((e => {
              1 === L.value ? b.value = Math.round(e.height) : 0 === L.value && (I.value = Math.round(e.width))
            })).exec()
          }), 300)
        } catch (e) {
          d.loginFn(e)
        }
      }, W = t => {
        $.value = !1;
        let o = "/pages/common/detail/index?workId=" + ("string" == typeof t ? t : t.id);
        "object" == typeof t && null !== t && (o = l.appendWorkDetailRouteParams(o, t)), e.index.navigateTo({
          url: o
        })
      };
      const K = async (o, s = R, r = 11, l = !0) => {
        var f;
        try {
          A.value || (A.value = !0, await async function() {
            const {
              data: e
            } = await n.getUserVipInfo({
              userId: Y.value
            });
            U.value = 2 === e.memberStatus
          }());
          const c = U.value ? r : 3;
          M.value = !0, i.Toast.loading("加载中"), l && (y.value = []);
          const {
            data: v
          } = await t.fetchOpusListByPage({
            pageIndex: s,
            pageSize: c,
            param: {
              userId: Y.value,
              opusClassifyId: u.toNumberOrNull(o),
              isOpen: 0
            }
          });
          let d = [];
          3 == +(null == (f = a.store.state.showInfo) ? void 0 : f.htSysConfig.configValue) ? d = await E(v.items) : (d = v.items, E(v.items)), k.value = 0 !== v.items.length && U.value, g.value = v.total, l ? (y.value = v.items, e.nextTick((() => {
            (t => {
              if ("" === t) return w.value = 0;
              e.index.createSelectorQuery().in(C).selectAll(".sort-item").boundingClientRect((e => {
                if (!(null == e ? void 0 : e.length)) return;
                const o = e.findIndex((e => e.id === `tab_${t}`));
                if (!(o < 0)) {
                  if (0 === L.value) {
                    const t = e.slice(0, o).reduce(((e, t) => e + t.width + 30), 0) + 13,
                      n = e[o].width / 2;
                    w.value = Math.max(t - I.value / 2 + n, 0)
                  }
                  if (1 === L.value) {
                    const t = e.slice(0, o).reduce(((e, t) => e + 2 * t.height), 0);
                    x.value = Math.max(0, (t + 52) / 2 - 30)
                  }
                }
              })).exec()
            })(o)
          }))) : y.value.push(...d), G.value || (G.value = y.value[0].coverUrl), O.value = 0 == y.value.length, i.Toast.hideLoading(), M.value = !1
        } catch (e) {
          d.loginFn(e)
        }
      };
      async function E(e = []) {
        if (!(null == e ? void 0 : e.length) || e.every((e => e.coverAspectRatio))) return e;
        for (let t = 0; t < e.length; t++) {
          const o = e[t];
          if (!o.coverAspectRatio) {
            const e = await X(o);
            o.coverAspectRatio = e, o.update = !0
          }
        }
        const t = e.filter((e => e.update)).map((e => ({
          id: e.id,
          coverAspectRatio: e.coverAspectRatio
        })));
        return t.length && r.updateOpusAspectRatio(t), e
      }

      function X(t) {
        return new Promise((o => {
          e.index.getImageInfo({
            src: t.coverUrl,
            success({
              width: e,
              height: t
            }) {
              o(Number((e / t).toFixed(2)))
            },
            fail() {
              o(1)
            }
          })
        }))
      }
      const J = e => {
          var t, o;
          if (null == (t = e.opusClassifyInfo) ? void 0 : t.length) return null == (o = e.opusClassifyInfo) ? void 0 : o.map((e => `#${e.opusClassifyName}`)).join(" ")
        },
        Y = e.ref(""),
        Z = e.ref(!1),
        ee = e.ref([]);
      e.onLoad((t => {
        Y.value = t.userId, m.value = t.id, a.store.state.userInfo.uuid == Y.value && (Z.value = !0), async function() {
          e.index.hideHomeButton()
        }(), H()
      })), e.onShareTimeline((() => ({
        title: z.value,
        imageUrl: G.value,
        path: `/pages/tab-page/page-class?id=${m.value}&userId=${Y.value}`
      }))), e.watch(m, (async e => {
        R = 1, K(e)
      }));
      const te = async () => {
        if (a.store.getters.isLogin) try {
          const {
            data: e
          } = await t.fetchlikeTotal();
          V.value = e
        } catch (e) {
          d.loginFn(e)
        }
      };
      return v({
        onFetchData: H,
        tabId: m
      }), (t, o) => {
        var n, i, s, r, l, u, f, c, v;
        return e.e({
          a: e.t(z.value),
          b: e.t(g.value),
          c: G.value,
          d: ee.value.length > 0
        }, ee.value.length > 0 ? {
          e: "" === p.value ? 1 : "",
          f: e.o((e => P(""))),
          g: e.f(ee.value, ((t, o, n) => ({
            a: e.t(t.name),
            b: t.id,
            c: e.o((e => P(t.id)), t.id),
            d: e.n({
              active: t.id === p.value
            })
          })))
        } : {}, {
          h: (null == (n = y.value) ? void 0 : n.length) > 0
        }, (null == (i = y.value) ? void 0 : i.length) > 0 ? e.e({
          i: 3 == +(null == (s = e.unref(a.store).state.showInfo) ? void 0 : s.htSysConfig.configValue)
        }, 3 == +(null == (r = e.unref(a.store).state.showInfo) ? void 0 : r.htSysConfig.configValue) ? {
          j: e.w((({
            item: t
          }, o, n) => {
            var a, i;
            return e.e(0 === e.unref(T) ? e.e({
              a: e.t(t.name),
              b: null == (a = t.opusClassifyInfo) ? void 0 : a.length
            }, (null == (i = t.opusClassifyInfo) ? void 0 : i.length) ? {
              c: e.t(J(t))
            } : {}) : {}, {
              d: n,
              e: o
            })
          }), {
            name: "content",
            path: "j",
            vueId: "2f91f281-0"
          }),
          k: 0 === e.unref(T),
          l: e.w((({
            item: t
          }, o, n) => {
            var a, i;
            return e.e(1 === e.unref(T) ? e.e({
              a: e.t(t.name),
              b: null == (a = t.opusClassifyInfo) ? void 0 : a.length
            }, (null == (i = t.opusClassifyInfo) ? void 0 : i.length) ? {
              c: e.t(J(t))
            } : {}, {
              d: e.s(1 === L.value ? {
                borderRadius: "4rpx 4rpx 0 0"
              } : {
                borderRadius: "6rpx 6rpx 0 0"
              })
            }) : {}, {
              e: n,
              f: o
            })
          }), {
            name: "imgTop",
            path: "l",
            vueId: "2f91f281-0"
          }),
          m: 1 === e.unref(T),
          n: e.o(W),
          o: e.p({
            gap: [1, 2].includes(e.unref(T)) ? 10 : 20,
            paddingHorizontal: 10,
            classifyStyle: L.value,
            list: y.value,
            aspectRatioKey: "coverAspectRatio",
            imgKey: "coverUrl",
            isLimit: !0,
            suffix: "imageMogr2/thumbnail/600x10000>/format/webp",
            "max-height": 1 === L.value ? 414 : 540,
            "min-height": 1 === L.value ? 200 : 244,
            "img-style": 1 === L.value ? {
              borderRadius: "4rpx 4rpx 0 0"
            } : {
              borderRadius: "6rpx 6rpx 0 0"
            }
          })
        } : {
          p: e.f(y.value, ((t, o, n) => {
            var i, s, r, l, u, f, c, v, d, h, g, p;
            return e.e({
              a: !t.onlyHaveVideo
            }, t.onlyHaveVideo ? {} : {
              b: e.t(t.picTotal)
            }, {
              c: `${t.coverUrl||"https://image.toshow.cc/1/homeCover/1703335621_pw2Gc8k9yodWf70e41fc6f5d7e2b07cdfcd188f09f6f.jpg"}${p=null==(i=e.unref(a.store).state.showInfo)?void 0:i.htSysConfig.configValue,"0"==p?"?imageMogr2/thumbnail/1000x10000>/format/webp":"1"==p?"?imageMogr2/thumbnail/600x10000>/format/webp":"2"==p?"?imageMogr2/thumbnail/1000x1000>/format/webp":"?imageMogr2/thumbnail/600x10000>/format/webp"}`,
              d: e.s(e.unref(F) ? {
                height: N(t.coverAspectRatio)
              } : {}),
              e: 1 === e.unref(T) && (!e.unref(q) || (null == (s = t.opusClassifyInfo) ? void 0 : s.length) && ![1, 2].includes(null == (r = e.unref(a.store).state.showInfo) ? void 0 : r.htSysConfig.configValue))
            }, 1 !== e.unref(T) || e.unref(q) && (!(null == (l = t.opusClassifyInfo) ? void 0 : l.length) || [1, 2].includes(null == (u = e.unref(a.store).state.showInfo) ? void 0 : u.htSysConfig.configValue)) ? {} : e.e({
              f: !e.unref(q)
            }, e.unref(q) ? {} : {
              g: e.t(t.name)
            }, {
              h: (null == (f = t.opusClassifyInfo) ? void 0 : f.length) && ![1, 2].includes(+(null == (c = e.unref(a.store).state.showInfo) ? void 0 : c.htSysConfig.configValue))
            }, (null == (v = t.opusClassifyInfo) ? void 0 : v.length) && ![1, 2].includes(+(null == (d = e.unref(a.store).state.showInfo) ? void 0 : d.htSysConfig.configValue)) ? {
              i: e.t(J(t))
            } : {}), e.unref(q) || 0 !== e.unref(T) ? {} : e.e({
              j: e.t(t.name),
              k: 1 === t.manner
            }, 1 === t.manner ? {
              l: e.o((e => D(t, 2)))
            } : e.unref(j) ? {
              n: e.o(((...t) => e.unref(S) && e.unref(S)(...t)))
            } : {
              o: e.o((e => D(t, 1)))
            }, {
              m: e.unref(j),
              p: null == (h = t.opusClassifyInfo) ? void 0 : h.length
            }, (null == (g = t.opusClassifyInfo) ? void 0 : g.length) ? {
              q: e.t(J(t))
            } : {}), {
              r: t.id,
              s: e.o((e => W(t)), t.id)
            })
          })),
          q: !e.unref(q) && 0 === e.unref(T),
          r: e.s(e.unref(_))
        }, {
          s: 1 == +(null == (l = e.unref(a.store).state.showInfo) ? void 0 : l.htSysConfig.configValue) ? 1 : "",
          t: 2 == +(null == (u = e.unref(a.store).state.showInfo) ? void 0 : u.htSysConfig.configValue) ? 1 : "",
          v: 3 == +(null == (f = e.unref(a.store).state.showInfo) ? void 0 : f.htSysConfig.configValue) ? 1 : "",
          w: e.unref(F) ? 1 : ""
        }) : O.value ? {
          y: 1 === L.value ? 1 : ""
        } : {}, {
          x: O.value,
          z: (null == (c = y.value) ? void 0 : c.length) >= 3 && !k.value
        }, (null == (v = y.value) ? void 0 : v.length) >= 3 && !k.value ? {
          A: e.p({
            showSpace: !0,
            showContact: !1,
            "class-name": "single-theme"
          })
        } : {})
      }
    }
  });
var g = e._export_sfc(h, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/tab-page/ui/index-class.vue"]
]);
wx.createComponent(g);