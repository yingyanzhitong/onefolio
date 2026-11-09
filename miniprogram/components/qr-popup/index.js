var e = require("../../common/vendor.js");
const o = e.defineComponent({
  __name: "index",
  props: {
    visible: {
      type: Boolean,
      required: !0
    },
    imageUrl: {
      type: String,
      required: !0
    }
  },
  emits: ["update:visible"],
  setup(o, {
    emit: i
  }) {
    const t = o;
    let s;
    const n = e.ref(!1),
      a = () => {
        i("update:visible", !1)
      },
      c = () => {
        e.index.showActionSheet({
          itemList: ["保存图片", "转发给朋友", "收藏"],
          success: e => {
            0 === e.tapIndex ? l() : 1 === e.tapIndex ? d() : 2 === e.tapIndex && r()
          }
        })
      },
      l = () => {
        e.index.downloadFile({
          url: t.imageUrl,
          success: o => {
            200 === o.statusCode && e.index.saveImageToPhotosAlbum({
              filePath: o.tempFilePath,
              success: () => {
                e.index.showToast({
                  title: "保存成功",
                  icon: "success"
                })
              },
              fail: () => {
                e.index.showToast({
                  title: "保存失败",
                  icon: "none"
                })
              }
            })
          },
          fail: () => {
            e.index.showToast({
              title: "下载失败",
              icon: "none"
            })
          }
        })
      },
      d = () => {
        wx.showShareImageMenu({
          path: t.imageUrl,
          success: () => {
            console.log("分享成功")
          },
          fail: () => {
            e.index.showToast({
              title: "分享失败",
              icon: "none"
            })
          }
        })
      },
      r = () => {
        wx.addFileToFavorites({
          filePath: t.imageUrl,
          fileName: "二维码图片",
          success: () => {
            e.index.showToast({
              title: "已收藏",
              icon: "success"
            })
          },
          fail: () => {
            e.index.showToast({
              title: "收藏失败",
              icon: "none"
            })
          }
        })
      };

    function u() {}
    e.watch((() => t.visible), (e => {
      e ? n.value = e : s = setTimeout((() => {
        n.value = !1, clearTimeout(s), s = null
      }), 300)
    }), {
      immediate: !0
    });
    const m = e.computed$1((() => "qr-popup-" + (t.visible ? "enter" : "leave")));
    return (i, t) => ({
      a: e.o(a),
      b: e.o(u),
      c: o.imageUrl,
      d: e.o(c),
      e: e.o(a),
      f: n.value,
      g: e.n(e.unref(m))
    })
  }
});
var i = e._export_sfc(o, [
  ["__scopeId", "data-v-3dfc3c93"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/qr-popup/index.vue"]
]);
wx.createComponent(i);