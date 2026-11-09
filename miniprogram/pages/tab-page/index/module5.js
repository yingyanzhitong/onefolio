var e = require("../../../common/vendor.js"),
  o = require("../../../store/index.js"),
  r = require("../../../service/work.js"),
  t = require("../../../utils/toast.js"),
  n = require("../../../hook/useVideo.js"),
  s = require("../../../utils/phone.js");
if (require("../../../service/user.js"), require("../../../utils/constant.js"), require("../../../utils/storage.js"), require("../../../service/request.js"), require("../../../service/params-factory.js"), require("../../../utils/common.js"), require("../../../utils/format.js"), require("../../../service/createXcx.js"), require("../../../utils/mUtils.js"), require("../../../service/navigator.js"), !Array) {
  e.resolveComponent("sg-image")()
}
Math || (i + a + u + c + l)();
const i = () => "../../../components/m-header/index.js",
  a = () => "./ui/module5-work.js",
  u = () => "../../../components/popup/index.js",
  c = () => "../../../components/contact/index.js",
  l = () => "../../../components/tabbar/index.js",
  d = e.defineComponent({
    __name: "module5",
    props: {
      loginFn: {
        type: Function,
        required: !0
      }
    },
    setup(i) {
      var a;
      const u = i,
        {
          init: c
        } = n.useVideo({
          videoId: "coverVideo"
        }),
        l = [{
          icon: "https://image.toshow.cc/config/xcx/resource/z.png?imageView2/1/w/250/q/85",
          name: null == (a = o.store.getters.workFixed) ? void 0 : a.name
        }, {
          icon: "https://image.toshow.cc/config/xcx/resource/w.png?imageView2/1/w/250/q/85",
          name: "微信"
        }, {
          icon: "https://image.toshow.cc/config/xcx/resource/r.png?imageView2/1/w/250/q/85",
          name: "电话"
        }, {
          icon: "https://image.toshow.cc/config/xcx/resource/d.png?imageView2/1/w/250/q/85",
          name: "定位"
        }],
        d = e.ref(0),
        m = e.ref([]),
        v = e.ref(!1),
        f = e.ref(1),
        h = e.ref(!0),
        p = e.computed$1((() => {
          var e, r, t;
          return null == (t = null == (r = null == (e = o.store.state.showInfo) ? void 0 : e.homeCoverVideoVo) ? void 0 : r.homeCoverInfos) ? void 0 : t.map((e => e.url))
        })),
        g = e.computed$1((() => {
          var e;
          return null == (e = o.store.state.showInfo) ? void 0 : e.homeInfo
        })),
        w = e.computed$1((() => {
          var e, r, t;
          return 2 === o.store.state.indexCoverShowType && (null == (t = null == (r = null == (e = o.store.state.showInfo) ? void 0 : e.homeCoverVideoVo) ? void 0 : r.homeVideoV2) ? void 0 : t.url)
        }));
      e.onBeforeMount((() => {
        x()
      })), e.onMounted((() => {
        w.value && c()
      })), e.onReachBottom((() => {
        h.value && (f.value += 1, x())
      }));
      const x = async () => {
        var e;
        try {
          const {
            data: t
          } = await r.fetchClassifyPage({
            pageIndex: f.value,
            pageSize: 3,
            param: {
              userId: o.store.state.userId,
              collectionId: null == (e = o.store.getters.workFixed) ? void 0 : e.collectionId
            }
          }), n = (t.items || []).filter((e => 1 !== e.isOpen));
          n.length && m.value.push(...n), 0 === m.value.length && (m.value = [{
            id: "",
            name: "作品"
          }]), h.value = n.length > 0
        } catch (e) {
          u.loginFn(e)
        }
      }, q = e => {
        d.value = e.detail.current
      };

      function j(r) {
        switch (r) {
          case 0:
            return o.store.commit("setClassifyId", ""), void e.index.navigateTo({
              url: "/pages/tab-page/page-work"
            });
          case 1:
            return void(v.value = !0);
          case 2:
            return b();
          case 3:
            return void
            function() {
              var r;
              const {
                lat: n,
                lon: s,
                address: i
              } = null == (r = o.store.state.showInfo) ? void 0 : r.homeInfo;
              if (!s || !n) return t.Toast("未提供");
              e.index.openLocation({
                latitude: Number(n),
                longitude: Number(s),
                address: i
              })
            }()
        }
      }
      const b = () => {
        var e;
        const {
          contactMobile: r
        } = (null == (e = o.store.state.showInfo) ? void 0 : e.homeInfo) || {};
        s.showPhoneSheet(r)
      };
      return (r, t) => {
        var n, s, i, a, u, c, d;
        return e.e({
          a: e.unref(o.store).state.headerHeightPx + "px",
          b: e.p({
            "hide-back": e.unref(o.store).state.isShare,
            "render-home-icon": e.unref(o.store).state.isShare && e.unref(o.store).getters.isSelf,
            sty: 1,
            theme: "dark",
            title: null == (n = e.unref(o.store).state.showInfo) ? void 0 : n.homeInfo.name
          }),
          c: e.unref(w)
        }, e.unref(w) ? {
          d: null == (i = null == (s = e.unref(o.store).state.showInfo) ? void 0 : s.homeCoverVideoVo.homeVideoV2) ? void 0 : i.url
        } : {
          e: e.f(e.unref(p), ((o, r, t) => ({
            a: "27a3b8c6-1-" + t,
            b: e.p({
              src: o,
              mode: "aspectFill",
              suffix: "?imageMogr2/thumbnail/1400x10000>/format/webp"
            }),
            c: r
          }))),
          f: e.o(q)
        }, {
          g: e.f(l, ((o, r, t) => ({
            a: o.icon,
            b: e.t(o.name),
            c: r,
            d: e.o((e => j(r)), r)
          }))),
          h: e.f(m.value, ((o, r, t) => ({
            a: "27a3b8c6-2-" + t,
            b: e.p({
              classify: o
            }),
            c: o.id
          }))),
          i: e.o((e => v.value = !1)),
          j: e.t((null == (a = e.unref(g)) ? void 0 : a.wechatQrCodeUrl) ? "长按添加微信" : "暂未上传二维码"),
          k: null == (u = e.unref(g)) ? void 0 : u.wechatQrCodeUrl
        }, (null == (c = e.unref(g)) ? void 0 : c.wechatQrCodeUrl) ? {
          l: e.unref(g).wechatQrCodeUrl
        } : {}, {
          m: e.t((null == (d = e.unref(g)) ? void 0 : d.wechatNumber) ? e.unref(g).wechatNumber : "未提供"),
          n: e.o((e => v.value = e)),
          o: e.p({
            visible: v.value
          }),
          p: e.p({
            bordered: !0,
            active: 0
          }),
          q: 2 * e.unref(o.store).state.safeBottom + 100 + "rpx"
        })
      }
    }
  });
var m = e._export_sfc(d, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/tab-page/index/module5.vue"]
]);
wx.createComponent(m);