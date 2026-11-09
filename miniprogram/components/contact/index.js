var e = require("../../common/vendor.js"),
  r = require("../../store/index.js"),
  o = require("../../utils/toast.js"),
  n = require("../../utils/phone.js");
require("../../service/user.js"), require("../../utils/constant.js"), require("../../utils/storage.js"), require("../../service/request.js"), require("../../service/params-factory.js"), require("../../utils/common.js"), require("../../utils/format.js"), require("../../service/createXcx.js"), require("../../service/work.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js"), Math || (u + t)();
const u = () => "../popup/index.js",
  t = () => "../qr-popup/index.js",
  l = e.defineComponent({
    __name: "index",
    props: {
      showContact: {
        type: Boolean,
        required: !1,
        default: !0
      },
      showSpace: {
        type: Boolean,
        required: !1,
        default: !1
      },
      isFixed: {
        type: Boolean,
        required: !1,
        default: !1
      },
      className: {
        type: String,
        required: !1
      },
      ready: {
        type: Boolean,
        required: !1,
        default: !0
      }
    },
    setup(u) {
      const t = u,
        l = e.ref(!1),
        s = e.ref(!1),
        i = e.ref(!1),
        a = e.computed$1((() => {
          var e, r;
          return (null == (e = v.value) ? void 0 : e.regionName) ? null == (r = v.value) ? void 0 : r.regionName.split(",").join("-") : "未提供"
        })),
        c = e.computed$1((() => {
          var e;
          return (null == (e = v.value) ? void 0 : e.contactMobile) ? v.value.contactMobile.split(",").filter((e => e.trim())).map((e => e.trim())) : []
        })),
        d = e.computed$1((() => {
          var e, o, n;
          const u = (null == (n = null == (o = null == (e = r.store.state.showInfo) ? void 0 : e.homeCoverVideoVo) ? void 0 : o.homeCoverInfos[0]) ? void 0 : n.url) || "";
          return u ? {
            backgroundImage: `url(${u})`,
            backgroundColor: "rgba(1, 1, 1, 0.85)"
          } : null
        })),
        v = e.computed$1((() => {
          var e;
          return null == (e = r.store.state.showInfo) ? void 0 : e.homeInfo
        })),
        f = () => {
          if (!v.value.redBookPicUrl) return o.Toast("未提供");
          s.value = !0
        },
        m = () => {
          if (!v.value.dyUrl) return o.Toast("未提供");
          i.value = !0
        };

      function p() {
        n.showPhoneSheet(v.value.contactMobile)
      }
      const h = () => {
          var r;
          const n = null == (r = v.value) ? void 0 : r.sphId;
          if (!n) return o.Toast("未提供");
          e.index.openChannelsUserProfile({
            finderUserName: n,
            success: () => {
              console.log("打开视频号成功")
            },
            fail: e => {
              var r;
              console.log("打开视频号失败", e), (null == (r = null == e ? void 0 : e.errMsg) ? void 0 : r.includes("cancel")) || -1 === (null == e ? void 0 : e.errCode) || o.Toast("视频号ID有误")
            }
          })
        },
        q = () => {
          e.index.navigateTo({
            url: "/pages/index/index"
          })
        };

      function w() {
        e.index.redirectTo({
          url: "/pages/common/visite/index"
        })
      }
      return (o, n) => {
        var g, j, x, b, U, C, y, I, N, _;
        return e.e({
          a: t.showSpace
        }, (t.showSpace, {}), {
          b: e.o(w),
          c: t.showContact
        }, t.showContact ? e.e({
          d: e.t((null == (g = e.unref(v)) ? void 0 : g.wechatNumber) || "未提供"),
          e: null == (j = e.unref(v)) ? void 0 : j.wechatQrCodeUrl
        }, (null == (x = e.unref(v)) ? void 0 : x.wechatQrCodeUrl) ? {
          f: e.o((e => l.value = !0))
        } : {}, {
          g: e.unref(c).length > 0
        }, e.unref(c).length > 0 ? {
          h: e.f(e.unref(c), ((r, o, n) => ({
            a: e.t(r),
            b: o
          })))
        } : {}, {
          i: e.t(e.unref(a)),
          j: e.t((null == (b = e.unref(v)) ? void 0 : b.address) || "未提供"),
          k: e.o(p),
          l: e.o((e => l.value = !0)),
          m: e.o(f),
          n: e.o(m),
          o: e.o(h),
          p: e.s(e.unref(d))
        }) : {}, {
          q: 6 !== (null == (U = e.unref(r.store).state.showInfo) ? void 0 : U.memberStatus)
        }, 6 !== (null == (C = e.unref(r.store).state.showInfo) ? void 0 : C.memberStatus) ? {
          r: t.ready ? "" : 1,
          s: e.o(q)
        } : {}, {
          t: e.n({
            "m-contact": u.isFixed || e.unref(r.store).state.isUselessUser
          }),
          v: e.n(u.className),
          w: e.o((e => l.value = !1)),
          x: null == (y = e.unref(v)) ? void 0 : y.wechatQrCodeUrl,
          y: e.t((null == (I = e.unref(v)) ? void 0 : I.wechatNumber) ? e.unref(v).wechatNumber : "未提供"),
          z: e.o((e => l.value = e)),
          A: e.p({
            visible: l.value
          }),
          B: e.o((e => i.value = e)),
          C: e.p({
            imageUrl: null == (N = e.unref(v)) ? void 0 : N.dyUrl,
            visible: i.value
          }),
          D: e.o((e => s.value = e)),
          E: e.p({
            imageUrl: null == (_ = e.unref(v)) ? void 0 : _.redBookPicUrl,
            visible: s.value
          })
        })
      }
    }
  });
var s = e._export_sfc(l, [
  ["__scopeId", "data-v-249074c3"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/contact/index.vue"]
]);
wx.createComponent(s);