var e = require("../../../../common/vendor.js"),
  t = require("../../../../store/index.js");
require("../../../../service/user.js"), require("../../../../utils/constant.js"), require("../../../../utils/storage.js"), require("../../../../service/request.js"), require("../../../../utils/toast.js"), require("../../../../service/params-factory.js"), require("../../../../utils/common.js"), require("../../../../utils/format.js"), require("../../../../service/createXcx.js"), require("../../../../service/work.js"), require("../../../../utils/mUtils.js"), require("../../../../service/navigator.js");
const o = e.defineComponent({
  __name: "module8-left",
  props: {
    type: {
      type: String,
      required: !1,
      default: "bottom"
    },
    visible: {
      type: Boolean,
      required: !0,
      default: !1
    },
    clickMaskClose: {
      type: Boolean,
      required: !0,
      default: !0
    },
    classifyList: {
      type: null,
      required: !0,
      default: []
    },
    hasCombo: {
      type: Boolean,
      required: !1
    }
  },
  emits: ["update:visible", "close"],
  setup(o, {
    emit: i
  }) {
    const l = o;
    let r;
    const s = e.ref(!1),
      n = e.ref({}),
      u = e.computed$1((() => t.store.state.menuList));
    e.onMounted((() => {
      var e;
      (null == (e = u.value) ? void 0 : e.length) > 0 && (u.value.filter((e => 2 === e.menuType)).forEach((e => {
        n.value[e.collectionId] = 0 === e.isFixed
      })), console.log(n.value, 222222))
    }));
    const a = () => {
        l.clickMaskClose && c()
      },
      c = () => {
        i("update:visible", !1), i("close"), r = setTimeout((() => {
          s.value = !1, clearTimeout(r), r = null
        }), 300)
      };

    function d() {}
    e.watch((() => l.visible), (e => {
      e ? s.value = e : c()
    }), {
      immediate: !0
    });
    const v = e.computed$1((() => `slide-${l.type}__${l.visible?"enter":"leave"}`));

    function m(e) {
      var t;
      return null == (t = (l.classifyList || []).find((t => t.cid == e))) ? void 0 : t.list
    }

    function p(o, i = "") {
      switch (o.menuType) {
        case 1:
          return;
        case 2:
          return "" === i && m(o.collectionId).length > 0 ? void(n.value[o.collectionId] = !n.value[o.collectionId]) : (l = i, r = o.collectionId, s = o.id, t.store.commit("setClassifyId", l), void e.index.navigateTo({
            url: `/pages/tab-page/page-work?cid=${r}&tId=${s}`
          }));
        case 3:
          return void e.index.navigateTo({
            url: "/pages/tab-page/page-about"
          });
        case 4:
          return void e.index.navigateTo({
            url: "/pages/tab-page/page-combo"
          })
      }
      var l, r, s
    }
    return (o, i) => {
      var r, c, f, g;
      return e.e({
        a: s.value
      }, s.value ? {
        b: e.o(a),
        c: e.o(d),
        d: null == (c = null == (r = e.unref(t.store).state.showInfo) ? void 0 : r.homeInfo) ? void 0 : c.logoUrl,
        e: e.t(null == (g = null == (f = e.unref(t.store).state.showInfo) ? void 0 : f.homeInfo) ? void 0 : g.name),
        f: e.f(e.unref(u), ((t, o, i) => e.e({
          a: e.n(1 === t.menuType ? "selected" : "dot"),
          b: e.t(t.name),
          c: 2 === t.menuType && m(t.collectionId).length > 0
        }, 2 === t.menuType && m(t.collectionId).length > 0 ? e.e({
          d: n.value[t.collectionId]
        }, (n.value[t.collectionId], {})) : {}, {
          e: e.o((e => p(t))),
          f: 2 === t.menuType && n.value[t.collectionId]
        }, 2 === t.menuType && n.value[t.collectionId] ? {
          g: e.f(m(t.collectionId), ((o, i, l) => ({
            a: e.t(o.name),
            b: e.o((e => p(t, o.id)), t.id)
          }))),
          h: t.id
        } : {}, {
          i: t.id
        }))),
        g: e.n(l.type),
        h: e.n(e.unref(v)),
        i: `calc(${e.unref(t.store).state.headerHeightPx}px + 70rpx)`
      } : {})
    }
  }
});
var i = e._export_sfc(o, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/tab-page/index/ui/module8-left.vue"]
]);
wx.createComponent(i);