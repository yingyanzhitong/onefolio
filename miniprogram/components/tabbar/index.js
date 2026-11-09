var e = require("../../common/vendor.js"),
  t = require("../../store/index.js");
require("../../service/user.js"), require("../../utils/constant.js"), require("../../utils/storage.js"), require("../../service/request.js"), require("../../utils/toast.js"), require("../../service/params-factory.js"), require("../../utils/common.js"), require("../../utils/format.js"), require("../../service/createXcx.js"), require("../../service/work.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js");
const a = e.defineComponent({
  __name: "index",
  props: {
    active: {
      type: Number,
      required: !0
    },
    bordered: {
      type: Boolean,
      required: !1
    },
    borderStyle: {
      type: null,
      required: !1
    },
    className: {
      type: String,
      required: !1
    },
    needLogin: {
      type: Boolean,
      required: !1
    },
    loginFn: {
      type: Function,
      required: !1
    }
  },
  setup(a) {
    const r = a,
      n = {
        1: {
          pagePath: "/pages/tab-page/pageIndex",
          iconPath: "/static/tabbar/index.png",
          selectedIconPath: "/static/tabbar/index-checked.png"
        },
        3: {
          pagePath: "/pages/tab-page/page-about",
          iconPath: "/static/tabbar/msg.png",
          selectedIconPath: "/static/tabbar/msg-checked.png"
        },
        4: {
          pagePath: "/pages/tab-page/page-combo",
          iconPath: "/static/tabbar/combo.png",
          selectedIconPath: "/static/tabbar/combo-checked.png"
        }
      },
      s = [{
        pagePath: "/pages/tab-page/page-work",
        iconPath: "/static/tabbar/work.png",
        selectedIconPath: "/static/tabbar/work-checked.png"
      }, {
        pagePath: "/pages/tab-page/page-work",
        iconPath: "/static/navigator/menu1.png",
        selectedIconPath: "/static/navigator/menu1-active.png"
      }, {
        pagePath: "/pages/tab-page/page-work",
        iconPath: "/static/navigator/menu2.png",
        selectedIconPath: "/static/navigator/menu2-active.png"
      }, {
        pagePath: "/pages/tab-page/page-work",
        iconPath: "/static/navigator/menu3.png",
        selectedIconPath: "/static/navigator/menu3-active.png"
      }],
      i = e.computed$1((() => {
        const {
          menuList: e
        } = t.store.state;
        if (!e) return [];
        let a = 0;
        return e.map((e => 2 === e.menuType ? {
          ...s[a++],
          ...e,
          pagePath: `/pages/tab-page/page-work?cid=${e.collectionId}&tId=${e.id}`
        } : {
          ...e,
          ...n[e.menuType]
        }))
      })),
      o = e.computed$1((() => t.store.state.tabbarIndex)),
      c = e.computed$1((() => Object.assign({
        paddingBottom: t.store.state.isIpad ? 0 : 2 * t.store.state.safeHeight + "rpx"
      }, r.borderStyle)));
    return (n, s) => ({
      a: e.f(e.unref(i), ((a, n, s) => e.e({
        a: e.unref(o) === n
      }, e.unref(o) === n ? {
        b: a.selectedIconPath
      } : {
        c: a.iconPath
      }, {
        d: e.t(a.name),
        e: n,
        f: n === e.unref(o) ? 1 : "",
        g: e.o((s => function(a, n) {
          n !== o.value && (r.needLogin && r.loginFn ? r.loginFn() : (a.isJump ? e.index.navigateTo({
            url: a.pagePath
          }) : e.index.redirectTo({
            url: a.pagePath
          }), t.store.commit("setTabbarIndex", n)))
        }(a, n)), n)
      }))),
      b: e.n({
        bordered: a.bordered
      }),
      c: e.n(a.className),
      d: e.s(e.unref(c))
    })
  }
});
var r = e._export_sfc(a, [
  ["__scopeId", "data-v-72b83f71"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/tabbar/index.vue"]
]);
wx.createComponent(r);