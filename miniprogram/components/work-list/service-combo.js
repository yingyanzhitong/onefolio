var e = require("../../common/vendor.js"),
  i = require("../../service/index.js"),
  t = require("../../service/user.js"),
  r = require("../../store/index.js"),
  n = require("../../utils/toast.js");
if (require("../../utils/constant.js"), require("../../utils/storage.js"), require("../../service/request.js"), require("../../service/params-factory.js"), require("../../utils/common.js"), require("../../utils/format.js"), require("../../service/createXcx.js"), require("../../service/work.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js"), !Array) {
  e.resolveComponent("sg-image")()
}
const a = e.defineComponent({
  __name: "service-combo",
  props: {
    isTab: {
      type: Boolean,
      required: !0
    },
    needLogin: {
      type: Boolean,
      required: !1
    },
    loginFn: {
      type: Function,
      required: !1
    },
    hideSearch: {
      type: Boolean,
      required: !1
    }
  },
  emits: ["contentScroll"],
  setup(a, {
    emit: s
  }) {
    const o = a,
      {
        proxy: l
      } = e.getCurrentInstance();

    function u(e) {
      s("contentScroll", e.detail.scrollTop)
    }
    const c = e.ref(1),
      d = e.ref([]),
      v = e.ref(!0),
      f = e.ref(!0),
      h = e.ref([]),
      g = e.ref(""),
      p = e.ref(0),
      m = e.ref();
    e.onBeforeMount((async () => {
      f.value = !0, n.Toast.loading("加载中"), await async function() {
        const {
          data: i
        } = await t.fetchComboClassify({
          userId: r.store.state.userId
        });
        (null == i ? void 0 : i.length) > 0 && (h.value = [{
          name: "全部",
          id: ""
        }, ...i], setTimeout((() => {
          const i = ".classify";
          e.index.createSelectorQuery().in(l).select(i).boundingClientRect((e => {
            m.value = Math.round(e.width)
          })).exec()
        }), 300))
      }(), S(c.value)
    }));
    const x = e.computed$1((() => o.isTab ? {} : {
        top: `calc(${r.store.state.headerHeightPx}px + 110rpx)`
      })),
      b = e.computed$1((() => o.isTab ? [6, 8, 10, 1].includes(q.value) ? {
        paddingTop: h.value.length > 0 ? "84rpx" : "10rpx",
        height: "100vh"
      } : (e.index.getSystemInfoSync().platform, {
        height: `calc(100vh - ${10+(h.value.length>0?102:0)}rpx)`
      }) : {
        paddingTop: `calc(${r.store.state.headerHeightPx}px + ${110+(h.value.length>0?102:0)}rpx)`
      })),
      y = e.computed$1((() => {
        if (!o.isTab) return;
        return {
          height: "ios" === e.index.getSystemInfoSync().platform ? "184rpx" : "100rpx"
        }
      })),
      q = e.computed$1((() => {
        var e;
        return (null == (e = r.store.state.showInfo) ? void 0 : e.useTemplateInfo.templateId) || 0
      }));

    function T() {
      v.value && !f.value && S(++c.value)
    }

    function j(i) {
      var t;
      o.needLogin ? null == (t = o.loginFn) || t.call(o) : (d.value = [], g.value = i, c.value = 1, f.value = !0, n.Toast.loading("加载中"), S(1), setTimeout((() => {
        (i => {
          if ("" === i) return p.value = 0;
          e.index.createSelectorQuery().in(l).selectAll(".classify-item").boundingClientRect((e => {
            if (!(null == e ? void 0 : e.length)) return;
            const t = e.findIndex((e => e.id === `tab_${i}`));
            if (t < 0) return;
            const r = e.slice(0, t).reduce(((e, i) => e + i.width + 30), 0) + 13,
              n = e[t].width / 2;
            p.value = Math.max(r - m.value / 2 + n, 0)
          })).exec()
        })(i)
      }), 300))
    }

    function w() {
      var i;
      o.needLogin ? null == (i = o.loginFn) || i.call(o) : e.index.navigateTo({
        url: "/pages/common/search/index?type=combo"
      })
    }
    async function S(e) {
      f.value = !0;
      try {
        const {
          data: t
        } = await i.fetchServiceComboList({
          pageIndex: e,
          pageSize: 10,
          param: {
            userId: r.store.state.userId,
            isOpen: 0,
            classifyId: g.value
          }
        });
        d.value.push(...t.items.map((e => {
          const i = e.servicePackagePics.find((e => 1 === e.isCover)),
            t = e.servicePackagePics.length > 0 ? e.servicePackagePics.find((e => 0 === e.isCover)) || e.servicePackagePics[0] : null;
          return {
            ...e,
            coverUrl: (null == i ? void 0 : i.url) || (null == t ? void 0 : t.url) || ""
          }
        }))), v.value = d.value.length < t.total
      } finally {
        1 === e && n.Toast.hideLoading(), f.value = !1
      }
    }
    return (i, t) => e.e({
      a: h.value.length > 0
    }, h.value.length > 0 ? e.e({
      b: e.f(h.value, ((i, t, r) => ({
        a: e.t(i.name),
        b: i.id,
        c: e.n({
          active: g.value === i.id
        }),
        d: e.o((e => j(i.id)), i.id),
        e: `tab_${i.id}`
      }))),
      c: p.value,
      d: !o.hideSearch && (!o.isTab || [6, 8, 10, 1].includes(e.unref(q)))
    }, o.hideSearch || o.isTab && ![6, 8, 10, 1].includes(e.unref(q)) ? o.hideSearch ? {} : {
      g: e.o(w)
    } : {
      e: e.o(w)
    }, {
      f: !o.hideSearch,
      h: e.n((!1 === a.isTab || [6, 8, 10, 1].includes(e.unref(q))) && "black-theme"),
      i: e.s(e.unref(x))
    }) : {}, {
      j: d.value.length > 0
    }, d.value.length > 0 ? {
      k: e.f(d.value, ((i, t, r) => ({
        a: "ec75e2be-0-" + r,
        b: e.p({
          src: i.coverUrl,
          mode: "aspectFill",
          styles: {
            height: "346rpx",
            width: "100%",
            borderRadius: "10rpx"
          },
          suffix: "?imageView2/1/w/800/q/75"
        }),
        c: e.t(i.name),
        d: e.t(i.amount || "价格面议"),
        e: i.id,
        f: e.o((t => {
          return r = i.id, void(o.needLogin ? null == (n = o.loginFn) || n.call(o) : e.index.navigateTo({
            url: `/pages/sub-index/combo-detail/index?id=${r}`
          }));
          var r, n
        }), i.id)
      })))
    } : (f.value, {}), {
      l: !1 === f.value,
      m: e.s(e.unref(y)),
      n: e.n(a.isTab && !1 === [6, 8, 10, 1].includes(e.unref(q)) ? "white-theme" : "dark-theme"),
      o: e.s(e.unref(b)),
      p: e.o(T),
      q: e.o(u)
    })
  }
});
var s = e._export_sfc(a, [
  ["__scopeId", "data-v-ec75e2be"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/work-list/service-combo.vue"]
]);
wx.createComponent(s);