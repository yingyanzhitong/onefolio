var e = require("../../common/vendor.js"),
  a = require("../../store/index.js"),
  t = require("../../service/user.js"),
  n = require("../../utils/customer-service.js"),
  u = require("../../utils/constant.js"),
  i = require("../../utils/storage.js"),
  o = require("../../utils/dialog.js"),
  r = require("../../service/createXcx.js");
require("../../service/request.js");
var l = require("../../utils/common.js");
if (require("../../service/work.js"), require("../../utils/format.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js"), require("../../utils/toast.js"), require("../../service/params-factory.js"), !Array) {
  (e.resolveComponent("sg-image") + e.resolveComponent("u-subsection"))()
}
Math || (s + p + d + v + c + (() => "../../uni_modules/uview-plus/components/u-subsection/u-subsection.js") + f)();
const s = () => "../../components/vip-icon/index.js",
  v = () => "../../components/popup/index.js",
  d = () => "./components/left-content.js",
  c = () => "../../components/pc-guide/index.js",
  f = () => "../../components/tabbar-custom/index.js",
  p = () => "../../components/video-player/index.js",
  g = e.defineComponent({
    __name: "index",
    setup(s) {
      const v = e.computed$1((() => ({
          marginTop: 2 * a.store.state.statusBarHeight + "rpx"
        }))),
        d = e.computed$1((() => a.store.state.indexInfo)),
        c = e.ref({});
      e.ref(!0);
      const f = e.ref(!1),
        p = e.ref(1),
        g = e.ref([]),
        x = e.ref(""),
        m = e.ref(!1),
        I = e.ref(!1),
        h = e.ref(!1),
        b = e.ref(!1),
        T = e.ref(!1),
        w = e.ref(!Boolean(i.storage.get(u.OPEN_APP_DOT_READ))),
        A = () => {
          w.value && (w.value = !1, i.storage.set(u.OPEN_APP_DOT_READ, 1)), T.value = !0
        },
        P = () => {
          n.openCustomerService()
        },
        E = e.ref(""),
        _ = e.ref(""),
        L = e.ref(!Boolean(i.storage.get(u.IS_FIRST_ENTER))),
        S = e.ref(!1),
        D = e.ref(!1),
        V = e.ref(!1),
        N = e.ref(!1),
        y = e.ref(""),
        C = e.ref(!1),
        q = e.ref(0),
        R = e.ref(!1),
        M = e.computed$1((() => a.store.state.isTmpUser)),
        O = e.computed$1((() => a.store.getters.isLogin)),
        j = e.ref(!1),
        z = e.ref({}),
        B = () => {
          j.value = !1
        };
      e.onHide((() => {
        $.value = !1
      })), e.onPageScroll((e => {
        R.value = e.scrollTop > 10
      }));
      const U = e.ref(["通用主页", "专属主页"]),
        F = e.ref(0),
        H = e => {
          Z(e)
        },
        $ = e.ref(!1),
        G = () => {
          if (!O.value) return Ve();
          console.log("current.value", F.value), e.index.navigateTo({
            url: "/pages/sub-index/index-card/index?current=" + F.value
          })
        };

      function k() {
        if (!O.value) return Ve();
        e.index.navigateTo({
          url: "/pages/sub-index/index-info/index"
        })
      }

      function W() {
        if (!O.value) return Ve();
        e.index.navigateTo({
          url: "/pages/sub-index/share-timeline/index?type=" + F.value
        })
      }

      function X() {
        if (!O.value) return Ve();
        e.index.navigateTo({
          url: "/pages/sub-schedule/online-appoint/index"
        })
      }
      const K = e.computed$1((() => ![u.VIPLEVELIDMAP.DATELINE, u.VIPLEVELIDMAP.UNOPEN].includes(a.store.state.vipInfo))),
        J = e.computed$1((() => c.value.homePageCompletion < 80));

      function Q() {
        e.index.navigateTo({
          url: "/pages/common/user-guide/index"
        })
      }

      function Y() {
        e.index.navigateTo({
          url: "/pages/sub-index/index-cover/index"
        })
      }
      const Z = async t => {
        var n, u, i, r;
        const {
          vipInfo: l
        } = a.store.state;
        if ([3, 4].includes(l) && 1 === t || 0 === t)
          if (0 === t) F.value = t, ne.value = "", ue.value = "片刻留光";
          else {
            let a = null == (n = re.value.data) ? void 0 : n.items[0];
            if (2 == (null == a ? void 0 : a.codeReviewStatus) && 1 == (null == a ? void 0 : a.releaseStatus)) F.value = t, ne.value = null == (i = null == (u = ee.value) ? void 0 : u.head_image_info) ? void 0 : i.head_image_url, ue.value = null == (r = ee.value) ? void 0 : r.nickname;
            else {
              if (1 == (null == a ? void 0 : a.codeReviewStatus) || 2 == (null == a ? void 0 : a.codeReviewStatus) || 3 == (null == a ? void 0 : a.codeReviewStatus)) return await o.dialog.confirm({
                title: "小程序注册中",
                message: "专属小程序注册中，请先完成注册",
                cancelButtonText: "取消",
                confirmButtonText: "查看进度"
              }), e.index.navigateTo({
                url: "/pages/sub-index/index-exclusive/xcxData?current=1&authorizerAppId=" + a.authorizerAppId
              });
              if (0 == re.value.data.total) return await o.dialog.confirm({
                title: "未注册小程序",
                message: "您还未注册专属小程序，请先完成注册",
                cancelButtonText: "取消",
                confirmButtonText: "立即注册"
              }), e.index.navigateTo({
                url: "/pages/sub-index/index-exclusive/liberal"
              });
              if ("0" === (null == a ? void 0 : a.status) && 0 == (null == a ? void 0 : a.codeReviewStatus)) return await o.dialog.confirm({
                title: "小程序注册中",
                message: "专属小程序注册中，请先完成注册",
                cancelButtonText: "取消",
                confirmButtonText: "查看进度"
              }), e.index.navigateTo({
                url: "/pages/sub-index/index-exclusive/xcxData?authorizerAppId=" + a.authorizerAppId
              });
              if ("0" != (null == a ? void 0 : a.status)) return await o.dialog.confirm({
                title: "小程序注册中",
                message: "专属小程序注册中，请先完成注册",
                cancelButtonText: "取消",
                confirmButtonText: "查看进度"
              }), e.index.navigateTo({
                url: "/pages/sub-index/index-exclusive/regForm?isCreate=2"
              })
            }
          }
        else e.index.navigateTo({
          url: "/pages/sub-index/index-exclusive/index?isCreate=1"
        })
      }, ee = e.ref({}), ae = async () => {
        var e;
        $.value = !0;
        let t = null == (e = re.value.data) ? void 0 : e.items[0];
        if (null == t ? void 0 : t.authorizerAppId) {
          const e = await r.getAccountBasicInfo({
            authorizerAppId: t.authorizerAppId
          });
          ee.value = e.data
        }
        if (2 == (null == t ? void 0 : t.codeReviewStatus) && 1 == (null == t ? void 0 : t.releaseStatus)) {
          const {
            vipInfo: e
          } = a.store.state;
          [3, 4].includes(e) && Z(1)
        }
      }, te = e.ref({}), ne = e.ref(""), ue = e.ref("片刻留光");
      e.onShow((async () => {
        if (C.value && M.value) return l.doLogout(), void a.store.commit("setIsTmpUser", !1);
        if (await Ee(), !O.value) return void(c.value = {});
        const {
          data: e
        } = await t.fetchCardInfo();
        te.value = e, ye(),
          function() {
            if (i.storage.get(u.USER_GUIDE)) return;
            S.value = !0
          }(), le(), async function() {
            const {
              data: e
            } = await t.queryShareLinkCover();
            (null == e ? void 0 : e.configValue) && (y.value = e.configValue || "")
          }(), async function() {
            const {
              data: e
            } = await t.fetchOrderNumber();
            q.value = e
          }()
      })), e.onBeforeMount((() => {
        console.log(a.store.state.menuButtonInfo, "store.state.menuButtonInfo"), L.value && (L.value = !1, i.storage.set(u.IS_FIRST_ENTER, 1), e.index.redirectTo({
          url: "/pages/common/introduce/index"
        })), async function() {
          const {
            data: e
          } = await t.queryCaseReferralList({
            pageSize: 10,
            pageIndex: 1,
            param: {}
          });
          g.value = e.items
        }(), async function() {
            const {
              data: e
            } = await t.queryNoviceVideoTutorial();
            x.value = e
          }(),
          function() {
            if (i.storage.get(u.ADDMINIPROGRAMFLAG)) return;
            const e = i.storage.get(u.ADDMINIPOPDATE),
              a = (new Date).toISOString().slice(0, 10);
            m.value = e !== a, i.storage.set(u.ADDMINIPOPDATE, a)
          }()
      }));
      const ie = () => {
          var e;
          let a = null == (e = re.value.data) ? void 0 : e.items[0];
          wx.navigateToMiniProgram({
            appId: null == a ? void 0 : a.authorizerAppId,
            path: ""
          })
        },
        oe = e.ref(""),
        re = e.ref({}),
        le = () => {
          r.myCreateXcx({
            pageIndex: 1,
            pageSize: 10,
            param: {}
          }).then((a => {
            var t, n, u, i;
            re.value = a, (null == (n = null == (t = re.value.data) ? void 0 : t.items[0]) ? void 0 : n.authorizerAppId) && r.getIcpEntranceInfo({
              authorizerAppId: null == (i = null == (u = re.value.data) ? void 0 : u.items[0]) ? void 0 : i.authorizerAppId
            }).then((a => {
              var t;
              e.index.hideLoading(), console.log(a), oe.value = null == (t = a.data.info) ? void 0 : t.status, console.log("baStatus", oe.value)
            }))
          }))
        },
        se = async () => {
          var t, n, u, i;
          const {
            vipInfo: o
          } = a.store.state;
          if (!O.value) return Ve();
          if (![3, 4].includes(o)) return e.index.redirectTo({
            url: "/pages/sub-index/index-exclusive/index"
          });
          let l = null == (t = re.value.data) ? void 0 : t.items[0];
          if (null == (null == l ? void 0 : l.legalPersonaWechat) && (null == (n = re.value.data) ? void 0 : n.items) && (null == (u = re.value.data) ? void 0 : u.items.length) > 0) {
            let a = !1,
              t = await r.getAuthMsg({
                authorizerAppId: null == l ? void 0 : l.authorizerAppId
              });
            if ((null == (i = t.data.authorization_info) ? void 0 : i.func_info) && t.data.authorization_info.func_info.forEach((e => {
                18 == e.funcscope_category.id && (a = !0)
              })), !a) return e.index.navigateTo({
              url: "/pages/sub-index/index-exclusive/index?isCreate=1"
            })
          }
          return 1 == (null == l ? void 0 : l.releaseStatus) ? e.index.navigateTo({
            url: "/pages/sub-index/index-exclusive/xcxShow"
          }) : "2" == oe.value || "3" == oe.value || "4" == oe.value || "5" == oe.value || "6" == oe.value || 1 == (null == l ? void 0 : l.codeReviewStatus) || 2 == (null == l ? void 0 : l.codeReviewStatus) || 3 == (null == l ? void 0 : l.codeReviewStatus) ? e.index.navigateTo({
            url: "/pages/sub-index/index-exclusive/xcxData?current=1&authorizerAppId=" + l.authorizerAppId
          }) : "0" === (null == l ? void 0 : l.status) ? e.index.navigateTo({
            url: "/pages/sub-index/index-exclusive/xcxData?authorizerAppId=" + l.authorizerAppId
          }) : void(0 == re.value.data.total ? e.index.navigateTo({
            url: "/pages/sub-index/index-exclusive/index?isCreate=1"
          }) : re.value.data.total > 0 && e.index.navigateTo({
            url: "/pages/sub-index/index-exclusive/regForm?isCreate=2"
          }))
        };

      function ve() {
        V.value = !1, i.storage.set("GIFT__POPUP", !0)
      }
      async function de() {
        if (!O.value) return Ve();
        D.value = !0
      }

      function ce() {
        e.index.navigateTo({
          url: `/pages/common/webview/index?url=${encodeURIComponent("https://mp.weixin.qq.com/s?__biz=Mzg3Mzg0OTA1OA==&mid=2247483658&idx=1&sn=636a745367012ca90ff39541fbabc5a7&chksm=ced88887f9af01913b92cfbd954be185440d188ce5f0648faf352682b581fa46acab1ee6d2f7#rd")}`
        })
      }

      function fe() {
        if (!O.value) return Ve();
        e.index.navigateTo({
          url: "/pages/common/no-public/index"
        })
      }

      function pe() {
        if (!O.value) return Ve();
        e.index.navigateTo({
          url: "/pages/sub-index/people-manage/index"
        })
      }

      function ge() {
        var a, t, n;
        if (!O.value) return Ve();
        const i = y.value || (null == (n = null == (t = null == (a = c.value.homeCoverVideoVo) ? void 0 : a.homeCoverInfos) ? void 0 : t[0]) ? void 0 : n.url) || u.defaultIndexShare;
        e.index.navigateTo({
          url: "/pages/common/photo-date/index?shareUrlCover=" + i
        })
      }

      function xe() {
        if (j.value = !1, !O.value) return Ve();
        3 === a.store.state.vipInfo ? e.index.navigateTo({
          url: "/pages/sub-msg/vip-center/index?top=2"
        }) : 2 === a.store.state.vipInfo ? e.index.navigateTo({
          url: "/pages/sub-msg/vip-center/index?top=1"
        }) : 1 === a.store.state.vipInfo ? e.index.navigateTo({
          url: "/pages/sub-msg/vip-center/index?top=0"
        }) : e.index.navigateTo({
          url: "/pages/sub-msg/vip-center/index?top=1"
        })
      }

      function me() {
        if (!O.value) return Ve();
        e.index.navigateTo({
          url: "/pages/sub-work/work-content/index"
        })
      }

      function Ie() {
        if (!O.value) return Ve();
        e.index.navigateTo({
          url: "/pages/sub-index/service-combo/index"
        })
      }

      function he() {
        if (!O.value) return Ve();
        e.index.navigateTo({
          url: "/pages/sub-schedule/index"
        })
      }

      function be() {
        i.storage.set(u.ADDMINIPROGRAMFLAG, "true"), m.value = !1
      }
      const Te = async () => {
        if (!O.value) return Ve();
        e.index.navigateTo({
          url: `/pages/tab-page/pageIndex?userId=${a.store.state.userInfo.uuid}&origin=manage`
        })
      };

      function we() {
        var t;
        e.index.navigateTo({
          url: "/pages/sub-msg/vip-center/index?type=" + ((null == (t = a.store.state.vipDetailInfo) ? void 0 : t.vipLevelId) - 1)
        }), b.value = !1
      }

      function Ae() {
        const t = a.store.state.vipInfo,
          n = t === u.VIPLEVELIDMAP.SELF || t === u.VIPLEVELIDMAP.SELF_MONTH ? 1 : t - 1;
        e.index.navigateTo({
          url: "/pages/sub-msg/vip-center/index?top=" + n
        }), h.value = !1
      }

      function Pe() {
        i.storage.set(u.WILL_DATELINEPOP_NOREMAIN, !0), h.value = !1
      }
      const Ee = async () => {
        var t;
        if (i.storage.get(u.TOKEN_STR) && await a.store.dispatch("fetchUserInfo")) {
          if (!await a.store.dispatch("fetchIndexInfo")) return e.index.redirectTo({
            url: "/pages/common/base-info/index"
          });
          a.store.dispatch("getNewsCount"), await a.store.dispatch("memberGetCurrentLogin");
          const n = (new Date).toISOString().slice(0, 10);
          a.store.state.vipInfo === u.VIPLEVELIDMAP.DATELINE && (i.storage.set(u.DATELINE_POP, n), E.value = "会员已到期", _.value = `您的${u.VIPLEVELIDMAPTXT[null==(t=a.store.state.vipDetailInfo)?void 0:t.vipLevelId]}已过期，相关权益已失效，请前往会员中心续费`, b.value = !0);
          const {
            memberStatus: o,
            dueDays: r,
            duePopShow: l,
            invitePopShow: s = !1
          } = a.store.state.vipDetailInfo;
          2 === o && l && i.storage.get(u.WILL_DATELINEPOP) !== n && !i.storage.get(u.WILL_DATELINEPOP_NOREMAIN) && (i.storage.set(u.WILL_DATELINEPOP, n), E.value = "会员即将到期", _.value = `您的${u.VIPLEVELIDMAPTXT[a.store.state.vipInfo]}还有${r}天到期，为避免影响使用，请及时续费`, h.value = !0), !i.storage.get("GIFT__POPUP") && s && (V.value = s)
        }
      }, _e = () => {
        if (!O.value) return Ve();
        e.index.navigateTo({
          url: "/pages/sub-index/overview/index"
        })
      }, Le = () => {
        if (!O.value) return Ve();
        e.index.navigateTo({
          url: "/pages/sub-index/index-card/index"
        })
      }, Se = () => {
        if (!O.value) return Ve();
        e.index.navigateTo({
          url: "/pages/visite/index"
        })
      }, De = () => {
        if (!O.value) return Ve();
        e.index.navigateTo({
          url: "/pages/sub-index/edit-index/index"
        })
      };

      function Ve() {
        e.index.navigateTo({
          url: "/pages/common/login-select/index"
        })
      }
      const Ne = async a => {
        e.index.navigateTo({
          url: a
        })
      }, ye = async () => {
        const [e, n, u, i] = await Promise.all([t.fetchHomeChild1(), t.fetchHomeChild3(), t.fetchHomeChild4(), t.fetchHomeChild2()]);
        c.value = Object.assign({}, e.data, n.data, u.data, i.data), a.store.dispatch("_fetchShowInfo", a.store.state.userInfo.uuid)
      };

      function Ce() {
        i.storage.set(u.USER_GUIDE, !0), S.value = !1
      }

      function qe() {
        if (!O.value) return Ve();
        e.index.navigateTo({
          url: "/pages/sub-index/invite/index"
        })
      }
      return e.onShareAppMessage((e => {
        var t, n, i, o, r, l;
        return a.store.state.userInfo.uuid ? {
          title: c.value.homeName,
          imageUrl: (y.value || (null == (i = null == (n = null == (t = c.value.homeCoverVideoVo) ? void 0 : t.homeCoverInfos) ? void 0 : n[0]) ? void 0 : i.url) || u.defaultIndexShare) + "?imageView2/1/w/500/h/400/q/85",
          path: `/pages/tab-page/pageIndex?userId=${a.store.state.userInfo.uuid}&isShare=1`
        } : {
          title: c.value.homeName,
          imageUrl: (y.value || (null == (l = null == (r = null == (o = c.value.homeCoverVideoVo) ? void 0 : o.homeCoverInfos) ? void 0 : r[0]) ? void 0 : l.url) || u.defaultIndexShare) + "?imageView2/1/w/600/h/480/q/85",
          path: "/pages/index/index"
        }
      })), (t, n) => {
        var i, o, r, l;
        return e.e({
          a: 2 * e.unref(a.store).state.statusBarHeight + 520 + "rpx",
          b: e.o((e => I.value = !0)),
          c: e.o(P),
          d: w.value
        }, (w.value, {}), {
          e: e.o(A),
          f: R.value ? 1 : "",
          g: e.unref(a.store).state.menuButtonInfo.top + "px",
          h: e.unref(a.store).state.menuButtonInfo.height + "px",
          i: e.unref(a.store).state.menuButtonInfo.width + 20 + "px",
          j: e.s(e.unref(v)),
          k: e.unref(O)
        }, e.unref(O) ? {
          l: e.unref(d).logoUrl + "?imageView2/1/w/200/q/75",
          m: e.o(k)
        } : {}, {
          n: e.unref(O)
        }, e.unref(O) ? {
          o: e.t(e.unref(d).indexName)
        } : {}, {
          p: e.p({
            styleInfo: {
              width: "30rpx",
              height: "30rpx",
              marginRight: "6rpx"
            }
          }),
          q: e.t(e.unref(u.VIPLEVELIDMAPTXT)[e.unref(a.store).state.vipInfo]),
          r: e.o(xe),
          s: e.t(e.unref(O) ? "概览" : "点击登录"),
          t: e.o(_e),
          v: e.o(Se),
          w: e.o(me),
          x: e.o(Le),
          y: e.unref(O)
        }, e.unref(O) ? {
          z: e.o(Te),
          A: e.o(ae)
        } : {
          B: e.o(Ve)
        }, {
          C: e.unref(J)
        }, e.unref(J) ? {
          D: e.unref(u.newUserGuideImg),
          E: e.o(Q)
        } : {}, {
          F: e.o(De),
          G: e.o(me),
          H: e.o(Ie),
          I: e.o(Se),
          J: e.o(he),
          K: q.value > 0
        }, q.value > 0 ? {
          L: e.t(q.value)
        } : {}, {
          M: e.o(X),
          N: e.o(de),
          O: e.o(se),
          P: e.o(de),
          Q: e.o(ce),
          R: e.o(fe),
          S: e.o(pe),
          T: e.o(ge),
          U: e.unref(K)
        }, e.unref(K) ? {
          V: e.o(qe)
        } : {}, {
          W: e.o((e => Ne("/pages/sub-index/user-example/index"))),
          X: e.f(g.value, ((a, t, n) => ({
            a: "83826468-1-" + n,
            b: e.p({
              src: a.logoUrl,
              suffix: "?imageView2/1/w/500/h/280/q/85",
              mode: "aspectFill"
            }),
            c: e.t(a.homeName),
            d: t,
            e: e.o((e => function(e) {
              C.value = !0, Ne(`/pages/tab-page/pageIndex?userId=${e.userId}`)
            }(a)), t)
          }))),
          Y: f.value
        }, f.value ? {
          Z: e.p({
            src: x.value,
            modid: "newuser",
            "auto-play": !0
          }),
          aa: e.o((e => f.value = !1))
        } : {}, {
          ab: m.value
        }, m.value ? {
          ac: e.o((e => m.value = !1)),
          ad: e.o(be),
          ae: `${e.unref(a.store).state.menuButtonInfo.bottom+5}px`
        } : {}, {
          af: e.o((e => I.value = e)),
          ag: e.p({
            type: "left",
            visible: I.value
          }),
          ah: b.value
        }, b.value ? {
          ai: e.t(E.value),
          aj: e.t(_.value),
          ak: e.o(we),
          al: e.o((e => b.value = !1))
        } : {}, {
          am: h.value
        }, h.value ? {
          an: e.t(E.value),
          ao: e.t(_.value),
          ap: e.o(Pe),
          aq: e.o(Ae),
          ar: e.o((e => h.value = !1))
        } : {}, {
          as: S.value && e.unref(O)
        }, S.value && e.unref(O) ? e.e({
          at: 1 === p.value
        }, 1 === p.value ? {
          av: 2 * e.unref(a.store).state.statusBarHeight + 634 + (e.unref(J) ? 120 : 0) + "rpx",
          aw: e.o((e => p.value = 2))
        } : {}, {
          ax: 2 === p.value
        }, 2 === p.value ? {
          ay: 2 * e.unref(a.store).state.statusBarHeight + 642 + (e.unref(J) ? 120 : 0) + "rpx",
          az: e.o((e => p.value = 3))
        } : {}, {
          aA: 3 === p.value
        }, 3 === p.value ? {
          aB: 2 * e.unref(a.store).state.statusBarHeight + 342 + "rpx",
          aC: e.o(Ce)
        } : {}) : {}, {
          aD: e.o((e => D.value = !1)),
          aE: e.o((e => D.value = e)),
          aF: e.p({
            type: "center",
            visible: D.value
          }),
          aG: V.value
        }, V.value ? {
          aH: e.o(qe),
          aI: e.o(ve),
          aJ: e.o(ve),
          aK: e.o((e => V.value = e)),
          aL: e.p({
            type: "center",
            visible: V.value
          })
        } : {}, {
          aM: $.value
        }, $.value ? e.e({
          aN: !ne.value
        }, ne.value ? {
          aO: ne.value
        } : {}, {
          aP: e.t(ue.value),
          aQ: e.t(null == (i = te.value) ? void 0 : i.name),
          aR: e.o(Y),
          aS: e.p({
            mode: "widthFix",
            src: y.value || (null == (l = null == (r = null == (o = c.value.homeCoverVideoVo) ? void 0 : o.homeCoverInfos) ? void 0 : r[0]) ? void 0 : l.url) || e.unref(u.defaultIndexShare),
            suffix: "?imageView2/1/w/600/h/480/q/85"
          }),
          aT: e.o((e => $.value = !0)),
          aU: e.o((e => $.value = !1))
        }) : {}, {
          aV: $.value
        }, $.value ? e.e({
          aW: e.o(H),
          aX: e.p({
            list: U.value,
            current: F.value
          }),
          aY: 1 == F.value
        }, 1 == F.value ? {
          aZ: e.o(ie)
        } : {}, {
          ba: e.o(G),
          bb: e.o(W),
          bc: e.o((e => $.value = !1)),
          bd: e.n($.value ? "show-bot show" : "show-bot")
        }) : {}, {
          be: j.value
        }, j.value ? {
          bf: e.o(xe),
          bg: z.value.marketPicUrl,
          bh: e.o(B)
        } : {}, {
          bi: !$.value
        }, $.value ? {} : {
          bj: e.p({
            current: "0",
            unreadMsg: e.unref(a.store).state.unReadMsgNum
          })
        }, {
          bk: N.value
        }, N.value ? {
          bl: e.o((e => N.value = !1)),
          bm: e.o((e => N.value = !1)),
          bn: e.o((e => N.value = e)),
          bo: e.p({
            visible: N.value
          })
        } : {}, {
          bp: T.value
        }, T.value ? {
          bq: e.o((e => T.value = !1)),
          br: e.o((e => T.value = !1)),
          bs: e.o((e => T.value = e)),
          bt: e.p({
            type: "center",
            visible: T.value
          })
        } : {})
      }
    }
  });
var x = e._export_sfc(g, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/index/index.vue"]
]);
g.__runtimeHooks = 3, wx.createPage(x);