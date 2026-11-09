var e = require("../../common/vendor.js"),
  r = require("../../store/index.js"),
  t = require("../../utils/toast.js"),
  o = require("../../utils/phone.js");
require("../../service/user.js"), require("../../utils/constant.js"), require("../../utils/storage.js"), require("../../service/request.js"), require("../../service/params-factory.js"), require("../../utils/common.js"), require("../../utils/format.js"), require("../../service/createXcx.js"), require("../../service/work.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js"), Math || (n + u + s + i)();
const n = () => "../m-header/index.js",
  s = () => "../tabbar/index.js",
  u = () => "../contact/index.js",
  i = () => "../popup/index.js",
  a = e.defineComponent({
    __name: "profile",
    setup(n) {
      const s = e.ref(!1),
        u = e.computed$1((() => {
          var e;
          return Number((null == (e = r.store.state.showInfo) ? void 0 : e.useTemplateInfo.templateId) || 0)
        })),
        i = e.computed$1((() => [1, 6, 8, 10].includes(u.value))),
        a = e.computed$1((() => ![8].includes(u.value))),
        c = e.computed$1((() => i.value ? 144 : 2 * r.store.state.safeHeight + 100)),
        l = e.computed$1((() => {
          var e;
          return (null == (e = r.store.state.showInfo) ? void 0 : e.homeInfo) || {}
        })),
        f = e.computed$1((() => {
          var e;
          return (null == (e = r.store.state.showInfo) ? void 0 : e.imageTextInfo) || {}
        })),
        d = e.computed$1((() => {
          var e, t;
          return (null == (t = null == (e = r.store.state.showInfo) ? void 0 : e.navigationNameInfo) ? void 0 : t.page3Name) || "关于"
        })),
        m = e.computed$1((() => {
          if (!l.value.regionName) return "";
          const e = l.value.regionName.split(",").filter(Boolean).map((e => e.trim())).filter((e => !["北京城区", "市辖区"].includes(e))),
            r = e.filter(((r, t) => e.indexOf(r) === t));
          return (3 === r.length ? r.slice(1, 3) : r).map((e => e.replace("市", "").replace("区", ""))).join(" ")
        }));
      e.computed$1((() => {
        var e;
        const r = f.value;
        return Boolean(r.id || r.coverImage || r.coverUrl || r.title || r.synopsis || (null == (e = r.imageTextDetailsInfos) ? void 0 : e.length))
      }));
      const p = () => o.showPhoneSheet(l.value.contactMobile),
        v = () => {
          const {
            lat: r,
            lon: o,
            address: n
          } = l.value;
          if (!r || !o) return t.Toast("未提供");
          e.index.openLocation({
            latitude: Number(r),
            longitude: Number(o),
            address: n
          })
        },
        h = () => {
          e.index.navigateTo({
            url: `/pages/sub-work/ad-intro/index?userId=${r.store.state.userId}`
          })
        };
      return (t, o) => {
        var n, u;
        return e.e({
          a: e.p({
            title: e.unref(d),
            theme: e.unref(i) ? "white" : "dark",
            "bg-color": e.unref(i) ? "#111111" : "#ffffff",
            "hide-back": e.unref(a)
          }),
          b: e.unref(l).logoUrl,
          c: ![1, 5].includes(null == (n = e.unref(r.store).state.showInfo) ? void 0 : n.memberStatus)
        }, ([1, 5].includes(null == (u = e.unref(r.store).state.showInfo) ? void 0 : u.memberStatus), {}), {
          d: e.t(e.unref(l).name),
          e: e.unref(m)
        }, e.unref(m) ? {
          f: e.t(e.unref(m))
        } : {}, {
          g: e.unref(l).synopsis
        }, e.unref(l).synopsis ? e.e({
          h: e.unref(i)
        }, (e.unref(i), {}), {
          i: e.t(e.unref(l).synopsis),
          j: e.unref(i)
        }, (e.unref(i), {})) : {}, {
          k: e.unref(i) ? "/static/show/mobile-icon.png" : "/static/show/mobile-icon_black.png",
          l: e.o(p),
          m: e.unref(i) ? "/static/show/wx-icon.png" : "/static/show/wx-icon_black.png",
          n: e.o((e => s.value = !0)),
          o: e.unref(i) ? "/static/common/location-icon.png" : "/static/common/location-icon__white.png",
          p: e.o(v),
          q: e.unref(i) ? "/static/share-icon__white.png" : "/static/show/share-icon_black.png",
          r: (e.unref(f).coverImage || e.unref(f).coverUrl || "https://vhome-test-1304556156.cos.ap-nanjing.myqcloud.com/120/homeCover/weChat/1787129600738__7dA7_bMWmFz67e503fe4ebf6d3ff2b48fd1fd7d0257_weChat.png") + "?imageView2/1/w/600/h/400/q/85",
          s: e.t(e.unref(f).title || "品牌介绍"),
          t: e.t(e.unref(f).subtitle || "Brand Introduction"),
          v: e.o(h),
          w: e.p({
            "show-space": !1
          }),
          x: `${e.unref(c)}rpx`,
          y: e.unref(a)
        }, e.unref(a) ? {
          z: e.p({
            active: 3,
            bordered: !e.unref(i),
            "class-name": e.unref(i) ? "m-module__6-tabbar" : ""
          })
        } : {}, {
          A: e.unref(i) ? 1 : "",
          B: e.unref(r.store).state.headerHeightPx + "px",
          C: e.o((e => s.value = !1)),
          D: e.t(e.unref(l).wechatQrCodeUrl ? "长按添加微信" : "暂未上传二维码"),
          E: e.unref(l).wechatQrCodeUrl
        }, e.unref(l).wechatQrCodeUrl ? {
          F: e.unref(l).wechatQrCodeUrl
        } : {}, {
          G: e.t(e.unref(l).wechatNumber || "未提供"),
          H: e.o((e => s.value = e)),
          I: e.p({
            visible: s.value
          })
        })
      }
    }
  });
var c = e._export_sfc(a, [
  ["__scopeId", "data-v-57cde5c7"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/about/profile.vue"]
]);
wx.createComponent(c);