var e = require("../../common/vendor.js");
require("../../utils/constant.js"), require("../../service/request.js"), require("../../utils/storage.js"), require("../../utils/toast.js"), require("../../service/params-factory.js"), require("../../utils/common.js"), require("../../store/index.js"), require("../../service/user.js"), require("../../utils/format.js"), require("../../service/createXcx.js"), require("../../service/work.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js");
const t = {
  props: {
    current: String,
    unreadMsg: Number
  },
  data: () => ({
    paddingBottomHeight: 0,
    list: [{
      text: "工作台",
      icon: "https://image.toshow.cc/1/homeCover/1704955722_5RTBRO0IeDTf3103e00912c70403f2a2535c9cc72d3f.png",
      icon_a: "/static/tabbar/index-selected.png",
      path: "/pages/index/index"
    }, {
      icon: "https://image.toshow.cc/1/homeCover/1706257103_3CuCcRxhEG7Ue70a8e7803f9d2ec60dd28f5cf10d08a.png",
      path: "/pages/sub-work/edit-work/index",
      auth: !0,
      text: "上传内容"
    }, {
      text: "消息",
      icon: "https://image.toshow.cc/1/homeCover/1704955722_Pnrl4JXxF12cfb7da64c9fef33b229faa9ed5701a34b.png",
      icon_a: "/static/tabbar/msg-selected.png",
      path: "/pages/msg/index",
      hasBardge: !0
    }],
    publishMask: !1
  }),
  computed: {
    isLogin() {
      return this.$store.getters.isLogin
    }
  },
  created() {
    let t = this;
    e.index.getSystemInfo({
      success: function(e) {
        ["X", "XR", "XS", "11", "12", "13", "14", "15"].forEach((i => {
          -1 != e.model.indexOf(i) && -1 != e.model.indexOf("iPhone") && (t.paddingBottomHeight = 40)
        }))
      }
    })
  },
  watch: {},
  methods: {
    checkLogin() {
      this.isLogin
    },
    toManage() {
      e.index.navigateTo({
        url: "/pages/sub-index/edit-index/index"
      }), this.publishMask = !1
    },
    toEdit() {
      e.index.navigateTo({
        url: "/pages/sub-work/edit-work/index?from=index"
      }), this.publishMask = !1
    },
    tabbarChange({
      path: t,
      auth: i
    }, s) {
      if (s === +this.current) return;
      if (!this.isLogin && i) return e.index.navigateTo({
        url: "/pages/common/login-select/index"
      });
      const r = {
        url: t
      };
      1 === s ? this.publishMask = !0 : e.index.redirectTo(r)
    }
  }
};
var i = e._export_sfc(t, [
  ["render", function(t, i, s, r, a, o) {
    return {
      a: e.f(a.list, ((t, i, r) => e.e({
        a: 1 !== i
      }, 1 !== i ? e.e({
        b: s.current == i
      }, s.current == i ? {
        c: t.icon_a
      } : {
        d: t.icon
      }, {
        e: t.text
      }, t.text ? {
        f: e.t(t.text),
        g: s.current == i ? 1 : ""
      } : {}, {
        h: t.hasBardge && s.unreadMsg > 0
      }, t.hasBardge && s.unreadMsg > 0 ? {
        i: e.t(s.unreadMsg)
      } : {}) : {
        j: t.icon,
        k: e.t(t.text)
      }, {
        l: i,
        m: 1 === i ? 1 : "",
        n: e.o((e => o.tabbarChange(t, i)), i)
      }))),
      b: a.paddingBottomHeight + "rpx",
      c: e.o(((...e) => o.toManage && o.toManage(...e))),
      d: e.o(((...e) => o.toEdit && o.toEdit(...e))),
      e: e.o((e => a.publishMask = !1)),
      f: a.publishMask ? 1 : ""
    }
  }],
  ["__scopeId", "data-v-41ff5a63"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/tabbar-custom/index.vue"]
]);
wx.createComponent(i);