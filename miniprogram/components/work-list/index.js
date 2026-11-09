var e = require("../../common/vendor.js"),
  n = require("../../service/show-work.js"),
  t = require("../../service/user.js"),
  a = require("../../service/work.js"),
  o = require("../../store/index.js"),
  r = require("../../utils/toast.js"),
  i = require("../../utils/constant.js"),
  u = require("../../utils/mUtils.js"),
  l = require("../../hook/get-mobile.js"),
  s = require("../../utils/phone.js"),
  d = require("../../utils/work-detail-route.js"),
  f = require("../../utils/common.js"),
  c = require("../../hook/useWorkSet.js");
require("../../service/request.js"), require("../../service/params-factory.js"), require("../../utils/storage.js"), require("../../service/visitorLog.js"), require("../../utils/format.js"), require("../../service/createXcx.js"), require("../../service/navigator.js"), Math || (v + m + g + h + p)();
const v = () => "../m-header/index.js",
  g = () => "../contact/index.js",
  p = () => "../tabbar/index.js",
  h = () => "./service-combo.js",
  m = () => "../m-waterfall/m-waterfall.js",
  x = e.defineComponent({
    __name: "index",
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
      },
      needLogin: {
        type: Boolean,
        required: !0,
        default: !1
      },
      collectId: {
        type: String,
        required: !0
      },
      collapseOnScroll: {
        type: Boolean,
        required: !1,
        default: !1
      }
    },
    setup(v, {
      expose: g
    }) {
      const p = v;
      e.onUnload((() => {
        o.store.commit("setClassifyId", "")
      }));
      const h = e.ref([]),
        m = e.ref(+o.store.state.classifyId > -1 && o.store.state.classifyId || ""),
        x = e.ref([]),
        b = e.ref(),
        w = e.ref(),
        I = e.ref(),
        y = e.ref();
      e.ref(null);
      const {
        proxy: T
      } = e.getCurrentInstance(), {
        isNeedGetMobile: C,
        getMobile: j
      } = l.useGetMobile(), {
        classifyStyle: q,
        initWorkSet: $,
        hiddeTitle: L,
        titlePosition: k,
        htSysConfig: S,
        opusClassifyShowAll: F
      } = c.useWorkSet();
      let M = e.unref(1);
      const R = e.ref(!0),
        N = e.ref(!1),
        _ = e.ref(!1),
        A = e.ref(!1),
        P = e.ref(!0);
      e.ref([]);
      const B = e.ref(0),
        H = e.ref(!1),
        O = e.ref(""),
        U = e.ref(730),
        D = e.ref(!1),
        W = e.computed$1((() => {
          const e = 1 === q.value ? (Z.value ? 80 : 0) + (V.value.length > 0 ? 94 : 0) : 24 + (h.value.length > 0 ? 82 : 0) + (Z.value ? 100 : -16) + (V.value.length > 0 ? 84 : 0);
          return {
            paddingTop: `calc(${o.store.state.headerHeightPx}px + ${e}rpx)`
          }
        })),
        G = e.computed$1((() => 4 == +S.value)),
        V = e.computed$1((() => {
          var e;
          return (null == (e = h.value.find((e => e.id == m.value))) ? void 0 : e.childList) || []
        })),
        z = e.computed$1((() => {
          var e;
          return (null == (e = o.store.state.showInfo) ? void 0 : e.useTemplateInfo.templateId) || 0
        })),
        E = e.computed$1((() => [1, 6, 8, 10].includes(z.value))),
        K = e.computed$1((() => p.isTab && ![6, 10, 1].includes(z.value) ? "/static/show/search-icon.png" : "/static/show/search-icon__white.png")),
        Q = e.computed$1((() => p.isTab && ![6, 10, 1].includes(z.value) ? "is-white-theme" : "is-dark-theme")),
        J = e.computed$1((() => {
          var e, n;
          const t = o.store.state.menuButtonInfo || {},
            a = o.store.state.statusBarHeight || 0;
          return {
            top: `${(null!=(e=t.top)?e:a+7)+(null!=(n=t.height)?n:32)/2}px`
          }
        })),
        X = e.computed$1((() => p.isTab ? 2 * o.store.state.safeHeight + 100 : [8].includes(z.value) ? 0 : 148)),
        Y = e.computed$1((() => 0 === k.value ? {} : G.value ? {
          marginBottom: 1 === q.value ? "20rpx" : "24rpx"
        } : {
          marginBottom: "10rpx"
        })),
        Z = e.computed$1((() => {
          var e;
          return (null == (e = o.store.state.showInfo) ? void 0 : e.haveOpenServicePackages) && !p.isTab && ![8].includes(z.value)
        })),
        ee = e.ref(!1);
      let ne = 0;

      function te(e) {
        if (p.collapseOnScroll) {
          if (e <= 0) ee.value = !1;
          else if (e - ne > 10) ee.value = !0;
          else {
            if (!(ne - e > 10)) return;
            ee.value = !1
          }
          ne = e
        }
      }
      let ae = 0,
        oe = 0;

      function re(e) {
        ae = Date.now(), te(e.detail.scrollTop)
      }

      function ie() {
        e.nextTick((() => {
          e.index.createSelectorQuery().in(T).select(".work-image").boundingClientRect((n => {
            if (!(null == n ? void 0 : n.width)) return;
            const {
              windowWidth: t
            } = e.index.getSystemInfoSync();
            U.value = Math.round(n.width * (750 / t))
          })).exec()
        }))
      }

      function ue(e) {
        const n = function(e) {
          if ("string" == typeof e && e.includes(":")) {
            const [n, t] = e.split(":").map(Number);
            return n > 0 && t > 0 ? n / t : 0
          }
          return Number(e)
        }(e);
        return !n || n <= 0 ? "480rpx" : `${Math.min(1===q.value?804:1052,Math.round(U.value/n))}rpx`
      }

      function le() {
        p.needLogin ? p.loginFn() : (o.store.getters.isLogin || o.store.getters.showIsLogin) && e.index.navigateTo({
          url: "/pages/sub-schedule/add-appoint/index"
        })
      }

      function se(e) {
        return [0, 1].includes(+S.value) ? e.cutUrl || e.coverUrl || "https://image.toshow.cc/1/homeCover/1703335621_pw2Gc8k9yodWf70e41fc6f5d7e2b07cdfcd188f09f6f.jpg" : e.coverUrl || "https://image.toshow.cc/1/homeCover/1703335621_pw2Gc8k9yodWf70e41fc6f5d7e2b07cdfcd188f09f6f.jpg"
      }
      async function de(e = !1) {
        var n;
        if (!P.value) return P.value = !0;
        await xe();
        const t = "1" === F.value && "" === m.value ? null == (n = h.value[0]) ? void 0 : n.id : m.value;
        e ? await we(t, 1, 15 * M) : (M = 1, await we(t)), m.value = t
      }

      function fe() {
        R.value && !N.value && (M += 1, we(O.value || m.value, M, 15, !1))
      }
      e.onBeforeMount((() => {
        de(), $({
          _userId: o.store.state.userId,
          _cid: p.collectId
        })
      })), e.onMounted((() => {
        ie()
      })), e.watch((() => [G.value, q.value, x.value.length]), (() => {
        G.value && ie()
      }));
      const ce = () => {
          p.needLogin ? p.loginFn() : (o.store.getters.isLogin || o.store.getters.showIsLogin) && e.index.navigateTo({
            url: `/pages/module-1/about?userId=${o.store.state.userId}`
          })
        },
        ve = async (e, t) => {
          try {
            await n.doLikeOrCancel({
              resourceId: e.id,
              optType: t,
              type: 1
            }), e.manner = t
          } catch (e) {
            console.error("[点赞失败]", e), p.loginFn(e), (!(null == e ? void 0 : e.code) || (null == e ? void 0 : e.code) < 10001 || (null == e ? void 0 : e.code) > 10007) && r.Toast("操作失败，请重试")
          }
        }, ge = (n = "") => {
          p.needLogin ? p.loginFn() : (D.value = !1, m.value = n, O.value = "", o.store.commit("setClassifyId", n), e.index.pageScrollTo({
            scrollTop: 0,
            duration: 300
          }))
        };

      function pe() {
        D.value = !D.value
      }

      function he() {
        D.value = !1
      }

      function me(e) {
        p.needLogin ? p.loginFn() : (O.value = e.id, M = 1, we(e.id || m.value))
      }
      const xe = async () => {
        try {
          const {
            data: t
          } = await n.fetchOpusClassify({
            userId: o.store.state.userId,
            needCoverUrl: !1,
            collectionId: p.collectId
          });
          h.value = t.filter((e => 1 !== e.isOpen)).map((e => {
            var n;
            return {
              ...e,
              childList: (null == (n = e.childList) ? void 0 : n.filter((e => 1 !== e.isOpen))) || []
            }
          })), setTimeout((() => {
            const n = [".sort-module", ".sort-vertical"][q.value];
            e.index.createSelectorQuery().in(T).select(n).boundingClientRect((e => {
              1 === q.value ? y.value = Math.round(e.height) : 0 === q.value && (w.value = Math.round(e.width))
            })).exec()
          }), 300)
        } catch (e) {
          p.loginFn(e)
        }
      }, be = n => {
        if (Date.now() - ae < 200) return;
        if (Date.now() - oe < 300) return;
        if (p.needLogin) return;
        P.value = !1;
        let t = "/pages/common/detail/index?workId=" + ("string" == typeof n ? n : n.id) + "&type=2";
        "object" == typeof n && null !== n && (t = d.appendWorkDetailRouteParams(t, n)), e.index.navigateTo({
          url: t
        })
      }, we = async (i, u = M, l = 15, s = !0) => {
        try {
          A.value || (A.value = !0, await async function() {
            const {
              data: e
            } = await t.getUserVipInfo({
              userId: o.store.state.userId
            });
            _.value = 2 === e.memberStatus
          }());
          const d = _.value ? l : 3;
          N.value = !0, r.Toast.loading("加载中"), s && (x.value = []);
          const {
            data: c
          } = await n.fetchOpusListByPage({
            pageIndex: u,
            pageSize: d,
            param: {
              userId: o.store.state.userId,
              opusClassifyId: f.toNumberOrNull(i),
              collectionId: p.collectId,
              isOpen: 0
            }
          }), v = await async function(e = []) {
            if (!(null == e ? void 0 : e.length) || e.every((e => e.coverAspectRatio))) return e;
            for (let n = 0; n < e.length; n++) {
              const t = e[n];
              if (!t.coverAspectRatio) {
                const e = await Ie(t);
                t.coverAspectRatio = e, t.update = !0
              }
            }
            const n = e.filter((e => e.update)).map((e => ({
              id: e.id,
              coverAspectRatio: e.coverAspectRatio
            })));
            n.length && a.updateOpusAspectRatio(n);
            return e
          }(c.items);
          R.value = 0 !== v.length && _.value, s ? (x.value = v, e.nextTick((() => {
            (n => {
              if ("" === n) return b.value = 0;
              e.index.createSelectorQuery().in(T).selectAll(".sort-item").boundingClientRect((e => {
                if (!(null == e ? void 0 : e.length)) return;
                const t = e.findIndex((e => e.id === `tab_${n}`));
                if (!(t < 0)) {
                  if (0 === q.value) {
                    const n = e.slice(0, t).reduce(((e, n) => e + n.width + 30), 0) + 13,
                      a = e[t].width / 2;
                    b.value = Math.max(n - w.value / 2 + a, 0)
                  }
                  if (1 === q.value) {
                    const n = e.slice(0, t).reduce(((e, n) => e + 2 * n.height), 0);
                    I.value = Math.max(0, (n + 52) / 2 - 30)
                  }
                }
              })).exec()
            })(i)
          }))) : x.value.push(...v), H.value = 0 == x.value.length, oe = Date.now(), r.Toast.hideLoading(), N.value = !1
        } catch (e) {
          N.value = !1, p.loginFn(e)
        }
      };

      function Ie(n) {
        return new Promise((t => {
          e.index.getImageInfo({
            src: n.coverUrl,
            success({
              width: e,
              height: n
            }) {
              t(Number((e / n).toFixed(2)))
            },
            fail() {
              t(1)
            }
          })
        }))
      }
      const ye = () => {
          p.needLogin ? p.loginFn() : e.index.redirectTo({
            url: "/pages/tab-page/page-about"
          })
        },
        Te = () => {
          p.needLogin ? p.loginFn() : B.value = 0
        },
        Ce = () => {
          p.needLogin ? p.loginFn() : B.value = 1
        };
      const je = () => {
          p.needLogin ? p.loginFn() : 1 !== B.value ? u.jumpPage(i.ROUTNAME.SEARCH, "1") : e.index.navigateTo({
            url: "/pages/common/search/index?type=combo"
          })
        },
        qe = e => {
          var n, t;
          if (null == (n = e.opusClassifyInfo) ? void 0 : n.length) return null == (t = e.opusClassifyInfo) ? void 0 : t.map((e => `#${e.opusClassifyName}`)).join(" ")
        };
      e.onShow((() => {
        var n;
        "-1" !== o.store.state.classifyId && (m.value = o.store.state.classifyId);
        const t = null == (n = o.store.state.showInfo) ? void 0 : n.useTemplateInfo.templateId,
          a = [1, 6, 8, 10].includes(t);
        console.log("update color"), e.index.setNavigationBarColor({
          frontColor: a ? "#ffffff" : "#000000",
          backgroundColor: a ? "#111111" : "#ffffff"
        })
      })), e.watch(m, (async e => {
        M = 1, we(e)
      }));
      const $e = () => {
        var n;
        if (p.needLogin) return void p.loginFn();
        const t = ["微信联系（点击复制）"],
          {
            contactMobile: a,
            wechatNumber: i
          } = (null == (n = o.store.state.showInfo) ? void 0 : n.homeInfo) || {};
        a && t.push("电话联系"), e.index.showActionSheet({
          title: "选择联系方式",
          itemList: t,
          success(n) {
            if (0 === n.tapIndex) {
              if (!i) return r.Toast("未提供");
              e.index.setClipboardData({
                data: i,
                success: () => {
                  r.Toast("复制成功")
                }
              })
            } else 1 === n.tapIndex && s.showPhoneSheet(a)
          }
        })
      };
      return g({
        onFetchData: de,
        refreshPage: function() {
          M = 1, we(O.value || m.value)
        },
        tabId: m,
        tab: B
      }), (n, t) => {
        var a, r, i, u, l, s, d, f, c;
        return e.e({
          a: e.p({
            theme: v.isTab && 6 !== e.unref(z) ? "dark" : "white",
            mode: "left",
            "hide-back": !0,
            "need-login": v.needLogin,
            "login-fn": v.loginFn
          }),
          b: e.unref(K),
          c: e.n(e.unref(Q)),
          d: e.s(e.unref(J)),
          e: e.o(je),
          f: e.unref(Z)
        }, e.unref(Z) ? {
          g: e.t((null == (a = e.unref(o.store).getters.workFixed) ? void 0 : a.name) || "作品"),
          h: 0 === B.value ? 1 : "",
          i: e.o(Te),
          j: e.t(e.unref(o.store).state.showInfo.navigationNameInfo.page4Name || "套餐"),
          k: 1 === B.value ? 1 : "",
          l: e.o(Ce),
          m: e.unref(o.store).state.headerHeightPx + "px"
        } : {}, {
          n: 0 === B.value
        }, 0 === B.value ? e.e({
          o: 0 === e.unref(q) && D.value
        }, 0 === e.unref(q) && D.value ? {
          p: e.o(he)
        } : {}, {
          q: 0 === e.unref(q) && h.value.length
        }, 0 === e.unref(q) && h.value.length ? e.e({
          r: "1" !== e.unref(F)
        }, "1" !== e.unref(F) ? {
          s: "" === m.value ? 1 : "",
          t: e.o((e => ge()))
        } : {}, {
          v: e.f(h.value, ((n, t, a) => ({
            a: e.t(n.name),
            b: m.value === n.id ? 1 : "",
            c: n.id,
            d: `tab_${n.id}`,
            e: e.o((e => ge(n.id)), n.id)
          }))),
          w: e.s(!e.unref(Z) && {
            paddingTop: 0
          }),
          x: b.value,
          y: D.value ? 1 : "",
          z: e.o(pe),
          A: D.value
        }, D.value ? e.e({
          B: "1" !== e.unref(F)
        }, "1" !== e.unref(F) ? {
          C: "" === m.value ? 1 : "",
          D: e.o((e => ge()))
        } : {}, {
          E: e.f(h.value, ((n, t, a) => ({
            a: e.t(n.name),
            b: n.id,
            c: m.value === n.id ? 1 : "",
            d: e.o((e => ge(n.id)), n.id)
          })))
        }) : {}, {
          F: e.unref(V).length > 0
        }, e.unref(V).length > 0 ? {
          G: "" === O.value ? 1 : "",
          H: e.o((e => me({
            id: ""
          }))),
          I: e.f(e.unref(V), ((n, t, a) => ({
            a: e.t(n.name),
            b: n.id,
            c: e.n({
              active: n.id === O.value
            }),
            d: e.o((e => me(n)), n.id)
          }))),
          J: e.unref(Z) ? "20rpx" : "10rpx"
        } : {}, {
          K: `calc(${e.unref(o.store).state.headerHeightPx}px + ${e.unref(Z)?98:0}rpx)`,
          L: D.value ? 1 : "",
          M: e.unref(E) ? 1 : ""
        }) : 1 === e.unref(q) ? e.e({
          O: "1" !== e.unref(F)
        }, "1" !== e.unref(F) ? {
          P: "" === m.value ? 1 : "",
          Q: e.o((e => ge()))
        } : {}, {
          R: e.f(h.value, ((n, t, a) => ({
            a: e.t(n.name),
            b: m.value === n.id ? 1 : "",
            c: n.id,
            d: `tab_${n.id}`,
            e: e.o((e => ge(n.id)), n.id)
          }))),
          S: I.value,
          T: `calc(${e.unref(o.store).state.headerHeightPx}px + ${e.unref(Z)?80:0}rpx)`,
          U: `${e.unref(X)}rpx`
        }) : {}, {
          N: 1 === e.unref(q),
          V: e.unref(V).length > 0 && 1 === e.unref(q)
        }, e.unref(V).length > 0 && 1 === e.unref(q) ? {
          W: "" === O.value ? 1 : "",
          X: e.o((e => me({
            id: ""
          }))),
          Y: e.f(e.unref(V), ((n, t, a) => ({
            a: e.t(n.name),
            b: n.id,
            c: e.n({
              active: n.id === O.value
            }),
            d: e.o((e => me(n)), n.id)
          }))),
          Z: `calc(${e.unref(o.store).state.headerHeightPx}px + ${e.unref(Z)?80:0}rpx)`
        } : {}, {
          aa: (null == (r = x.value) ? void 0 : r.length) > 0
        }, (null == (i = x.value) ? void 0 : i.length) > 0 ? e.e({
          ab: 3 == +e.unref(S)
        }, 3 == +e.unref(S) ? {
          ac: e.w((({
            item: n
          }, t, a) => {
            var o, r;
            return e.e(0 === e.unref(k) ? e.e({
              a: e.t(n.name),
              b: null == (o = n.opusClassifyInfo) ? void 0 : o.length
            }, (null == (r = n.opusClassifyInfo) ? void 0 : r.length) ? {
              c: e.t(qe(n))
            } : {}) : {}, {
              d: a,
              e: t
            })
          }), {
            name: "content",
            path: "ac",
            vueId: "09c2ca92-1"
          }),
          ad: 0 === e.unref(k),
          ae: e.w((({
            item: n
          }, t, a) => {
            var o, r;
            return e.e(1 === e.unref(k) ? e.e({
              a: e.t(n.name),
              b: null == (o = n.opusClassifyInfo) ? void 0 : o.length
            }, (null == (r = n.opusClassifyInfo) ? void 0 : r.length) ? {
              c: e.t(qe(n))
            } : {}, {
              d: e.s(1 === e.unref(q) ? {
                borderRadius: "4rpx 4rpx 0 0"
              } : {
                borderRadius: "6rpx 6rpx 0 0"
              })
            }) : {}, {
              e: a,
              f: t
            })
          }), {
            name: "imgTop",
            path: "ae",
            vueId: "09c2ca92-1"
          }),
          af: 1 === e.unref(k),
          ag: e.o(be),
          ah: e.p({
            gap: [1, 2].includes(e.unref(k)) ? 10 : 20,
            paddingHorizontal: 10,
            classifyStyle: e.unref(q),
            list: x.value,
            aspectRatioKey: "coverAspectRatio",
            imgKey: "coverUrl",
            isLimit: !0,
            suffix: "imageMogr2/thumbnail/600x10000>/format/webp",
            "max-height": 1 === e.unref(q) ? 414 : 540,
            "min-height": 1 === e.unref(q) ? 200 : 244,
            "img-style": 1 === e.unref(q) ? {
              borderRadius: "4rpx 4rpx 0 0"
            } : {
              borderRadius: "6rpx 6rpx 0 0"
            }
          })
        } : {
          ai: e.f(x.value, ((n, t, a) => {
            var o, r, i, u, l, s, d;
            return e.e({
              a: !n.onlyHaveVideo
            }, n.onlyHaveVideo ? {} : {
              b: e.t(n.picTotal)
            }, {
              c: `${se(n)}${d=e.unref(S)+"","0"==d?"?imageMogr2/thumbnail/1000x10000>/format/webp":"1"==d?"?imageMogr2/thumbnail/600x10000>/format/webp":"2"==d?"?imageMogr2/thumbnail/1000x1000>/format/webp":"4"==d?"?imageView2/2/w/1000/q/75":"?imageMogr2/thumbnail/600x10000>/format/webp"}`,
              d: e.s(e.unref(G) ? {
                height: ue(n.coverAspectRatio)
              } : {}),
              e: 1 === e.unref(k) && (!e.unref(L) || (null == (o = n.opusClassifyInfo) ? void 0 : o.length) && ![1, 2].includes(+e.unref(S)))
            }, 1 !== e.unref(k) || e.unref(L) && (!(null == (r = n.opusClassifyInfo) ? void 0 : r.length) || [1, 2].includes(+e.unref(S))) ? {} : e.e({
              f: !e.unref(L)
            }, e.unref(L) ? {} : {
              g: e.t(n.name)
            }, {
              h: (null == (i = n.opusClassifyInfo) ? void 0 : i.length) && ![1, 2].includes(+e.unref(S))
            }, (null == (u = n.opusClassifyInfo) ? void 0 : u.length) && ![1, 2].includes(+e.unref(S)) ? {
              i: e.t(qe(n))
            } : {}), {
              j: e.o((e => be(n)))
            }, e.unref(L) || 0 !== e.unref(k) ? {} : e.e({
              k: e.t(n.name),
              l: 1 === n.manner
            }, 1 === n.manner ? {
              m: e.o((e => ve(n, 2)))
            } : e.unref(C) ? {
              o: e.o(((...n) => e.unref(j) && e.unref(j)(...n)))
            } : {
              p: e.o((e => ve(n, 1)))
            }, {
              n: e.unref(C),
              q: null == (l = n.opusClassifyInfo) ? void 0 : l.length
            }, (null == (s = n.opusClassifyInfo) ? void 0 : s.length) ? {
              r: e.t(qe(n))
            } : {}), {
              s: n.id
            })
          })),
          aj: !e.unref(L) && 0 === e.unref(k),
          ak: e.s(e.unref(Y))
        }) : H.value ? {
          am: 1 === e.unref(q) ? 1 : ""
        } : {}, {
          al: H.value,
          an: (null == (u = x.value) ? void 0 : u.length) >= 3 && !R.value
        }, (null == (l = x.value) ? void 0 : l.length) >= 3 && !R.value ? {
          ao: e.p({
            showSpace: !0,
            showContact: !1,
            "class-name": "single-theme"
          })
        } : {}, {
          ap: v.isTab
        }, v.isTab ? {
          aq: "" + ([1, 6, 10].includes(e.unref(z)) ? "72px" : e.unref(o.store).state.safeHeight + 50 + "px")
        } : {}, {
          ar: !p.isTab
        }, (p.isTab, {}), {
          as: e.s(e.unref(W)),
          at: 1 === e.unref(q) ? 1 : "",
          av: 1 == +e.unref(S) ? 1 : "",
          aw: 2 == +e.unref(S) ? 1 : "",
          ax: 3 == +e.unref(S) ? 1 : "",
          ay: e.unref(G) ? 1 : "",
          az: e.o(fe),
          aA: e.o(re),
          aB: !p.isTab && ![8].includes(e.unref(z))
        }, p.isTab || [8].includes(e.unref(z)) ? {} : {
          aC: null == (d = null == (s = e.unref(o.store).state.showInfo) ? void 0 : s.homeInfo) ? void 0 : d.logoUrl,
          aD: e.t(e.unref(o.store).state.showInfo.navigationNameInfo.page3Name || "关于"),
          aE: e.o(ye),
          aF: e.o($e)
        }, {
          aG: 1 === (null == (f = e.unref(o.store).state.showInfo) ? void 0 : f.onlineBooking)
        }, 1 === (null == (c = e.unref(o.store).state.showInfo) ? void 0 : c.onlineBooking) ? {
          aH: ee.value ? 1 : "",
          aI: e.o(le)
        } : {}) : 1 === B.value ? {
          aK: e.o(te),
          aL: e.p({
            "is-tab": v.isTab,
            "need-login": v.needLogin,
            "login-fn": v.loginFn,
            "hide-search": !0
          })
        } : {}, {
          aJ: 1 === B.value,
          aM: ee.value ? 1 : "",
          aN: e.o(ce),
          aO: v.isTab
        }, v.isTab ? {
          aP: e.p({
            active: 1,
            bordered: ![6, 10, 1].includes(e.unref(z)),
            className: `m-module__${[6,10,1].includes(e.unref(z))?6:e.unref(z)}-tabbar`,
            "need-login": v.needLogin,
            "login-fn": v.loginFn
          })
        } : {})
      }
    }
  });
var b = e._export_sfc(x, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/work-list/index.vue"]
]);
wx.createComponent(b);