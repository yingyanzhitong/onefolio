var e = require("../../common/vendor.js"),
  i = require("../../store/index.js"),
  o = require("../../utils/dialog.js"),
  t = require("../../service/work.js"),
  a = require("../../service/createXcx.js");
if (require("../../service/user.js"), require("../../utils/constant.js"), require("../../utils/storage.js"), require("../../service/request.js"), require("../../utils/toast.js"), require("../../service/params-factory.js"), require("../../utils/common.js"), require("../../utils/format.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js"), !Array) {
  (e.resolveComponent("sg-image") + e.resolveComponent("u-subsection"))()
}
Math;
const n = e.defineComponent({
  __name: "index",
  props: {
    info: {
      type: null,
      required: !0
    },
    operated: {
      type: Boolean,
      required: !1,
      default: !0
    },
    resXcx: {
      type: null,
      required: !0
    }
  },
  emits: ["edit", "delete", "share"],
  setup(n, {
    emit: r
  }) {
    const s = n,
      u = e.ref(!1),
      l = e.ref(!1),
      d = e.ref(["通用主页", "专属主页"]),
      v = e.ref(0),
      c = e => {
        T(e)
      },
      p = e.ref(""),
      f = e.ref("片刻留光"),
      x = e.ref({}),
      m = () => {
        u.value = !1, t.opusTopOrCancel(s.info.id, 1).then((i => {
          200 === i.code && (s.info.isTop = !1, e.index.showToast({
            icon: "none",
            title: "已取消置顶"
          }))
        }))
      },
      g = () => {
        u.value = !1, t.opusTopOrCancel(s.info.id, 0).then((i => {
          200 === i.code && (s.info.isTop = !0, e.index.showToast({
            icon: "none",
            title: "已置顶"
          }))
        }))
      },
      h = () => {
        var e;
        console.log("props.info.id", s.info.id);
        let i = null == (e = s.resXcx.data) ? void 0 : e.items[0];
        wx.navigateToMiniProgram({
          appId: null == i ? void 0 : i.authorizerAppId,
          path: "pages/tab-page/pageIndex?workId=" + s.info.id
        })
      },
      w = () => {
        var e;
        r("share", s.info), l.value = !0, console.log(s, "props.resXcx");
        let o = null == (e = s.resXcx.data) ? void 0 : e.items[0];
        (null == o ? void 0 : o.authorizerAppId) && a.getAccountBasicInfo({
          authorizerAppId: o.authorizerAppId
        }).then((e => {
          if (x.value = e.data, 2 == (null == o ? void 0 : o.codeReviewStatus) && 1 == (null == o ? void 0 : o.releaseStatus)) {
            const {
              vipInfo: e
            } = i.store.state;
            [3, 4].includes(e) && T(1)
          }
        }))
      },
      T = async t => {
        var a, n, r, u;
        const {
          vipInfo: l
        } = i.store.state;
        if ([3, 4].includes(l) && 1 === t || 0 === t)
          if (0 === t) v.value = t, p.value = "", f.value = "片刻留光";
          else {
            let i = null == (a = s.resXcx.data) ? void 0 : a.items[0];
            if (2 == (null == i ? void 0 : i.codeReviewStatus) && 1 == (null == i ? void 0 : i.releaseStatus)) v.value = t, p.value = null == (r = null == (n = x.value) ? void 0 : n.head_image_info) ? void 0 : r.head_image_url, f.value = null == (u = x.value) ? void 0 : u.nickname;
            else {
              if (1 == (null == i ? void 0 : i.codeReviewStatus) || 2 == (null == i ? void 0 : i.codeReviewStatus) || 3 == (null == i ? void 0 : i.codeReviewStatus)) return await o.dialog.confirm({
                title: "小程序注册中",
                message: "专属小程序注册中，请先完成注册",
                cancelButtonText: "取消",
                confirmButtonText: "查看进度"
              }), e.index.navigateTo({
                url: "/pages/sub-index/index-exclusive/xcxData?current=1&authorizerAppId=" + i.authorizerAppId
              });
              if (0 == s.resXcx.data.total) return await o.dialog.confirm({
                title: "未注册小程序",
                message: "您还未注册专属小程序，请先完成注册",
                cancelButtonText: "取消",
                confirmButtonText: "立即注册"
              }), e.index.navigateTo({
                url: "/pages/sub-index/index-exclusive/liberal"
              });
              if ("0" === (null == i ? void 0 : i.status) && 0 == (null == i ? void 0 : i.codeReviewStatus)) return await o.dialog.confirm({
                title: "小程序注册中",
                message: "专属小程序注册中，请先完成注册",
                cancelButtonText: "取消",
                confirmButtonText: "查看进度"
              }), e.index.navigateTo({
                url: "/pages/sub-index/index-exclusive/xcxData?authorizerAppId=" + i.authorizerAppId
              });
              if ("0" != (null == i ? void 0 : i.status)) return await o.dialog.confirm({
                title: "小程序注册中",
                message: "专属小程序注册中，请先完成注册",
                cancelButtonText: "取消",
                confirmButtonText: "查看进度"
              }), e.index.navigateTo({
                url: "/pages/sub-index/index-exclusive/xcxData?authorizerAppId=" + i.authorizerAppId
              })
            }
          }
        else e.index.navigateTo({
          url: "/pages/sub-index/index-exclusive/index?isCreate=1"
        })
      };

    function q() {
      e.index.navigateTo({
        url: `/pages/sub-work/edit-work/index?id=${s.info.id}`
      })
    }

    function b() {
      e.index.navigateTo({
        url: `/pages/sub-work/share-timeline/index?type=work&id=${s.info.id}&kind=${v.value}`
      })
    }
    const I = () => {
      e.index.navigateTo({
        url: "/pages/sub-work/detail/index?id=" + s.info.id
      })
    };
    return (i, o) => e.e({
      a: e.p({
        mode: "aspectFill",
        src: s.info.img,
        suffix: "?imageView2/1/w/800/q/75",
        styles: {
          width: "100%",
          height: "100%"
        }
      }),
      b: s.info.hasVideo
    }, (s.info.hasVideo, {}), {
      c: s.info.isTop
    }, (s.info.isTop, {}), {
      d: s.info.visitorsNumber
    }, (s.info.visitorsNumber, {}), {
      e: e.t(s.info.visitorsNumber || ""),
      f: !s.info.open
    }, (s.info.open, {}), {
      g: e.t(s.info.name),
      h: e.t(s.info.visitorsNumber || 0),
      i: n.operated
    }, n.operated ? {
      j: e.o((e => u.value = !0))
    } : {}, {
      k: u.value
    }, u.value ? e.e({
      l: e.o((e => u.value = !1)),
      m: e.o(w),
      n: e.o(q),
      o: s.info.isTop
    }, s.info.isTop ? {
      p: e.o(m)
    } : {
      q: e.o(g)
    }, {
      r: e.o((e => {
        return i = "delete", u.value = !1, void r(i, s.info.id);
        var i
      })),
      s: e.o((e => u.value = !1))
    }) : {}, {
      t: e.o(I),
      v: u.value
    }, u.value ? {
      w: e.o((e => u.value = !1))
    } : {}, {
      x: l.value
    }, l.value ? e.e({
      y: !p.value
    }, p.value ? {
      z: p.value
    } : {}, {
      A: e.t(f.value),
      B: e.t(n.info.name),
      C: n.info.img,
      D: e.o((e => l.value = !0)),
      E: e.o((e => l.value = !1))
    }) : {}, {
      F: l.value
    }, l.value ? e.e({
      G: e.o(c),
      H: e.p({
        list: d.value,
        current: v.value
      }),
      I: 1 == v.value
    }, 1 == v.value ? {
      J: e.o(h)
    } : {
      K: n.info
    }, {
      L: e.o(b),
      M: e.o((e => l.value = !1)),
      N: e.n(l.value ? "show-bot show" : "show-bot")
    }) : {})
  }
});
var r = e._export_sfc(n, [
  ["__scopeId", "data-v-4fd17832"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/work-item/index.vue"]
]);
wx.createComponent(r);