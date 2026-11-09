var e = require("../../common/vendor.js"),
  t = require("../../store/index.js"),
  r = require("../../utils/toast.js"),
  o = require("../../utils/phone.js");
require("../../service/user.js"), require("../../utils/constant.js"), require("../../utils/storage.js"), require("../../service/request.js"), require("../../service/params-factory.js"), require("../../utils/common.js"), require("../../utils/format.js"), require("../../service/createXcx.js"), require("../../service/work.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js"), Math || (n + s + i)();
const s = () => "../contact/index.js",
  n = () => "../horitical-item/index.js",
  i = () => "../popup/index.js",
  a = e.defineComponent({
    __name: "index",
    props: {
      isTab: {
        type: Boolean,
        required: !0,
        default: !1
      }
    },
    setup(s) {
      const n = e.ref(!1),
        i = e.computed$1((() => {
          var e;
          return null == (e = t.store.state.showInfo) ? void 0 : e.homeInfo
        }));

      function a() {
        e.index.navigateBack()
      }

      function u() {
        e.index.redirectTo({
          url: "/pages/tab-page/pageIndex?userId=" + t.store.state.userId
        })
      }
      const l = () => {
          var e;
          const {
            contactMobile: r
          } = (null == (e = t.store.state.showInfo) ? void 0 : e.homeInfo) || {};
          o.showPhoneSheet(r)
        },
        c = t => {
          e.index.navigateTo({
            url: `/pages/${t}/index`
          })
        };

      function d() {
        var o;
        const {
          lat: s,
          lon: n,
          address: i
        } = null == (o = t.store.state.showInfo) ? void 0 : o.homeInfo;
        if (!n || !s) return r.Toast("未提供");
        e.index.openLocation({
          latitude: Number(s),
          longitude: Number(n),
          address: i
        })
      }
      return (r, o) => {
        var f, h, p, m, v, w, x, b, g;
        return e.e({
          a: e.unref(t.store).state.isShare
        }, e.unref(t.store).state.isShare ? {
          b: 2 * e.unref(t.store).state.statusBarHeight + "rpx",
          c: e.o(u)
        } : s.isTab ? {} : {
          e: 2 * e.unref(t.store).state.statusBarHeight + "rpx",
          f: e.o(a)
        }, {
          d: !s.isTab,
          g: e.unref(t.store).state.headerHeightPx + "px",
          h: null == (f = e.unref(t.store).state.showInfo) ? void 0 : f.homeInfo.logoUrl,
          i: ![1, 5].includes(null == (h = e.unref(t.store).state.showInfo) ? void 0 : h.memberStatus)
        }, ([1, 5].includes(null == (p = e.unref(t.store).state.showInfo) ? void 0 : p.memberStatus), {}), {
          j: e.t(null == (m = e.unref(t.store).state.showInfo) ? void 0 : m.homeInfo.name),
          k: e.o(l),
          l: e.o((e => n.value = !0)),
          m: e.o(d),
          n: e.o((e => c("sub-schedule/my-appoint"))),
          o: e.p({
            "custom-class": "about-wrap",
            title: "我的订单",
            icon: "/static/show/order-icon.png",
            "hide-input": !0,
            bordered: !0
          }),
          p: e.o((e => c("common/like"))),
          q: e.p({
            "custom-class": "about-wrap",
            title: "我的喜欢",
            icon: "/static/show/like-left.png",
            "hide-input": !0,
            bordered: !0
          }),
          r: e.p({
            "show-contact": !1,
            "is-fixed": !0,
            "class-name": "single-theme about-page"
          }),
          s: e.o((e => n.value = !1)),
          t: e.t((null == (v = e.unref(i)) ? void 0 : v.wechatQrCodeUrl) ? "长按添加微信" : "暂未上传二维码"),
          v: null == (w = e.unref(i)) ? void 0 : w.wechatQrCodeUrl
        }, (null == (x = e.unref(i)) ? void 0 : x.wechatQrCodeUrl) ? {
          w: null == (b = e.unref(i)) ? void 0 : b.wechatQrCodeUrl
        } : {}, {
          x: e.t((null == (g = e.unref(i)) ? void 0 : g.wechatNumber) ? e.unref(i).wechatNumber : "未提供"),
          y: e.o((e => n.value = e)),
          z: e.p({
            visible: n.value
          })
        })
      }
    }
  });
var u = e._export_sfc(a, [
  ["__scopeId", "data-v-7e9adc20"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/about/index.vue"]
]);
wx.createComponent(u);