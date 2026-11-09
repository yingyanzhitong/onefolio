var e = require("../../common/vendor.js"),
  i = require("../../store/index.js"),
  t = require("../../service/user.js"),
  o = require("../../utils/toast.js"),
  r = require("../../utils/dialog.js");
if (require("../../service/createXcx.js"), require("../../utils/constant.js"), require("../../utils/storage.js"), require("../../service/request.js"), require("../../service/params-factory.js"), require("../../utils/common.js"), require("../../service/work.js"), require("../../utils/format.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js"), !Array) {
  e.resolveComponent("zb-tooltip")()
}
Math || ((() => "../../uni_modules/zb-tooltip/components/zb-tooltip/zb-tooltip.js") + a + s)();
const a = () => "../../components/m-header/index.js",
  s = () => "../../components/popover/index.js",
  u = e.defineComponent({
    __name: "index",
    setup(a) {
      const s = "https://image.toshow.cc/qiniu/v_home/1/homeCover/e50063fd52144e098dc6a6206a7a7cb8.png",
        u = e.ref(0),
        l = e.ref(0),
        n = e.ref(0),
        v = e.ref(!1),
        c = e.ref(!1),
        d = () => {
          c.value = !1
        },
        p = e.ref(!1),
        f = () => {
          c.value = !0
        },
        m = e.ref(1),
        h = e.ref(!0),
        g = e.ref([]),
        x = e.ref(!1),
        V = e.ref(0),
        b = e.ref(0),
        j = e.ref(0),
        q = e.ref(0),
        S = e.ref(0),
        T = e.ref(0),
        y = e.ref(0),
        w = e.ref(!1);
      let k = !1;
      e.onLoad((i => {
        e.index.getStorageSync("tipVisite") ? p.value = !1 : (e.index.setStorageSync("tipVisite", !0), p.value = !0, setTimeout((() => {
          p.value = !1
        }), 3e3)), w.value = 1 == +i.isShare
      }));
      const I = e => {
        var i;
        for (const t of g.value) null == (i = t.visitorRecordInfos) || i.forEach((i => {
          String(i.visitorId) === String(e.visitorId) && (i.visitorVo.isBlack = e.isBlack)
        }))
      };
      e.index.$on("visitorBlackChange", I), e.onUnload((() => {
        e.index.$off("visitorBlackChange", I)
      })), e.onShow((() => {
        v.value ? n.value > 0 && (u.value = n.value + 1, setTimeout((() => {
          u.value = n.value, n.value = 0
        }), 50)) : (v.value = !0, m.value = 1, h.value = !0, B(1, 10, !0))
      }));
      const $ = e.computed$1((() => {
          const {
            left: e,
            height: t,
            top: o
          } = i.store.state.menuButtonInfo;
          return {
            left: e - t - 8 + "px",
            width: t + "px",
            height: t + "px",
            top: o + "px"
          }
        })),
        R = e => {
          const {
            type: i,
            visitOrShareTypeName: t,
            visitOrShareType: o
          } = e;
          return 1 === i || 2 === i ? `${["访问","分享","点赞"][i]||"访问"}了${t||"主页"}` : "访问了主页"
        },
        B = async (e, i = 10, r = !1) => {
          try {
            o.Toast.loading(), k = !0;
            const a = {
                pageIndex: e,
                pageSize: i
              },
              {
                data: s
              } = await t.getvisitorRecord(a),
              u = s.visitorRecordResultVo.timeGroupVisitorRecordVos || [];
            if (r) g.value = u;
            else if (u.length)
              if (g.value.length) {
                const [e, ...i] = u, t = g.value.length - 1, o = g.value[t];
                e.dateTime === o.dateTime ? (o.visitorRecordInfos.push(...e.visitorRecordInfos), g.value.push(...i)) : g.value.push(...u)
              } else g.value.push(...u);
            r && (x.value = s.isMember, V.value = s.totalVisits, b.value = s.totalShares, j.value = s.todayVisits, q.value = s.addVisits, S.value = s.todayNewVisitor, T.value = s.todaySeeVisitor, y.value = s.visitorTotal || 0), h.value = u.length > 0
          } catch (e) {
            console.error("[visite] 请求异常", e), h.value = !1
          } finally {
            o.Toast.hideLoading(), k = !1
          }
        }, _ = () => {
          k || h.value && (m.value++, B(m.value))
        }, C = e => {
          l.value = e.detail.scrollTop
        }, z = () => {
          n.value = l.value, p.value = !1, e.index.navigateTo({
            url: "/pages/common/visite-config/index"
          })
        };
      return (t, a) => e.e({
        a: e.s(e.unref($)),
        b: e.o(z),
        c: e.s(e.unref($)),
        d: e.p({
          tip: !0,
          visible: p.value,
          content: "点击查看访客设置",
          placement: "bottom"
        }),
        e: e.p({
          title: "访客数据",
          mode: "left",
          "bg-image": `url(${s})`,
          "render-home-icon": w.value
        }),
        f: `url(${s})`,
        g: e.unref(i.store).state.headerHeightPx + 120 + "px",
        h: e.t(V.value),
        i: e.t(T.value),
        j: S.value > 0
      }, S.value > 0 ? {
        k: e.t(S.value)
      } : {}, {
        l: e.t(j.value),
        m: q.value > 0
      }, q.value > 0 ? {
        n: e.t(q.value)
      } : {}, {
        o: e.unref(i.store).state.headerHeightPx + "px",
        p: e.f(g.value, ((i, t, a) => ({
          a: e.t(i.dateTime),
          b: e.f(i.visitorRecordInfos, ((i, t, s) => e.e({
            a: i.visitorVo.avatarUrl,
            b: i.visitorVo.phone
          }, (i.visitorVo.phone, {}), {
            c: e.t(i.visitorVo.phone),
            d: e.o((t => {
              return r = i.visitorVo.phone, void e.index.setClipboardData({
                data: r,
                success() {
                  o.Toast("复制成功")
                }
              });
              var r
            })),
            e: e.o((t => async function(i) {
              !x.value && i && (await r.dialog.confirm({
                title: "开通会员",
                message: "查看手机号为会员特权，请开通会员后使用",
                confirmButtonText: "开通会员"
              }), e.index.navigateTo({
                url: "/pages/sub-msg/vip-center/index"
              }))
            }(i.visitorVo.phone))),
            f: "7bade296-2-" + a + "-" + s,
            g: e.p({
              disabled: !i.visitorVo.phone || !x.value
            }),
            h: e.t(i.visitorVo.nickName),
            i: 0 === i.visitorSource
          }, 0 === i.visitorSource ? {
            j: e.o(f),
            k: "7bade296-3-" + a + "-" + s,
            l: e.p({
              tShow: c.value,
              content: "通用小程序访客",
              placement: "bottom"
            })
          } : {}, {
            m: i.visitorVo.isBlack
          }, (i.visitorVo.isBlack, {}), {
            n: e.t(R(i)),
            o: e.t(i.visitTime2),
            p: e.t(i.visitorVo.total),
            q: i.id,
            r: e.o((t => function(i) {
              n.value = l.value;
              const {
                visitorId: t,
                visitorVo: o
              } = i;
              x.value ? e.index.navigateTo({
                url: `/pages/sub-work/visitor-detail/index?id=${t}&userInfo=${encodeURIComponent(JSON.stringify(o))}&isShow=${0==i.visitorSource?"1":"2"}`
              }) : e.index.navigateTo({
                url: "/pages/sub-work/visitor-detail/not-vip"
              })
            }(i)), i.id)
          }))),
          c: i.dateTime
        }))),
        q: e.o(_),
        r: e.o(C),
        s: u.value,
        t: e.o(d)
      })
    }
  });
var l = e._export_sfc(u, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/visite/index.vue"]
]);
wx.createPage(l);