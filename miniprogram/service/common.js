var e = require("../common/vendor.js"),
  s = require("../utils/constant.js"),
  a = require("../utils/storage.js"),
  o = require("../utils/toast.js"),
  t = require("../store/index.js"),
  i = require("./upload2cos.js");
const c = 2e3;
async function n(s) {
  return new Promise((a => {
    e.index.getImageInfo({
      src: s,
      success: o => {
        const {
          width: t,
          height: i
        } = o, n = t > i ? "height" : "width";
        if (o[n] < c) a(s);
        else {
          const o = {};
          "height" === n && (o.compressedHeight = c), "width" === n && (o.compressedWidth = c), e.index.compressImage({
            ...o,
            quality: 90,
            src: s,
            success: e => {
              a(e.tempFilePath)
            },
            fail: () => {
              console.log("compress image failed"), a(s)
            }
          })
        }
      },
      fail: () => {
        e.index.compressImage({
          src: s,
          quality: 90,
          success: e => {
            a(e.tempFilePath)
          },
          fail: () => {
            console.log("compress image failed"), a(s)
          }
        })
      }
    })
  }))
}
exports.uploadFile = function(s) {
  var a;
  s.type = s.type || 0, s.source = s.source || 0, console.log("上传参数打印", s);
  const c = e => {
    let a = 0;
    t.store.commit("setUploadCount", e.length), 0 !== e.length ? e.forEach((async t => {
      var c, l;
      const u = await n(t.tempFilePath || t.path || t);
      try {
        s.imgValidateFn && await s.imgValidateFn(t);
        const n = await i.uploadToCos({
          ...t,
          tempFilePath: u
        }, s.mediaPath || "", void 0, s.source, s.bucketType);
        null == (c = s.success) || c.call(s, n || ""), a += 1, a === e.length && (s.uploadedDone && s.uploadedDone(), o.Toast.hideLoading())
      } catch (e) {
        o.Toast.hideLoading(), null == (l = s.fail) || l.call(s, e)
      }
    })) : s.uploadedDone && s.uploadedDone()
  };
  if (null == (a = s.tempFilePaths) ? void 0 : a.length) return c(s.tempFilePaths);
  if (0 === s.type) {
    const a = {
      sizeType: ["original"],
      count: s.count,
      mediaType: ["image"],
      sourceType: ["album"],
      success: async function(e) {
        let a = e.tempFiles;
        s.validateFn && await s.validateFn(a.length), s.checkImageSizeFn && (a = s.checkImageSizeFn(a)), c(a)
      }
    };
    t.store.state.isPc ? e.index.chooseImage(a) : e.index.chooseMedia(Object.assign({
      compressed: !1
    }, a))
  } else e.index.chooseMedia({
    count: 1,
    mediaType: ["video"],
    sourceType: s.sourceType || ["album", "camera"],
    success: async function(e) {
      var a;
      const {
        tempFiles: t
      } = e, c = t[0];
      try {
        if (s.validateFn) {
          await s.validateFn(c.size)
        }
        s.processInfo || o.Toast.loading();
        const e = await i.uploadToCos(c, s.mediaPath || "", s.processInfo, s.source, s.bucketType);
        null == (a = s.success) || a.call(s, {
          cover: "",
          url: e
        })
      } catch (e) {} finally {
        o.Toast.hideLoading()
      }
    }
  })
}, exports.uploadImage = async function(t, i) {
  const c = {
    url: s.HOST + "/file/uploadAnyOccasionFile",
    timeout: 6e5,
    header: {
      Authentication: a.storage.get(s.TOKEN_STR) || ""
    },
    formData: {
      source: i.source
    },
    success(e) {
      var s;
      const a = JSON.parse(e.data);
      i.success && i.success((null == (s = null == a ? void 0 : a.data[0]) ? void 0 : s.fileUrl) || ""), o.Toast.hideLoading()
    }
  };
  o.Toast.loading(), e.index.uploadFile(Object.assign({}, c, {
    filePath: await n(t),
    name: "file"
  }))
}, exports.uploadImageToCos = async function(e, s) {
  var a;
  const o = await i.uploadToCos(e, s.mediaPath || "", void 0, void 0, s.bucketType);
  return null == (a = s.success) || a.call(s, o || ""), Promise.resolve(!0)
};