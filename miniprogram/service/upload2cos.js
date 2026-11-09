var e = require("../common/vendor.js"),
  t = require("./work.js"),
  o = require("../store/index.js"),
  s = require("./index.js"),
  i = require("../utils/constant.js"),
  n = require("../utils/toast.js");

function r(e) {
  const t = e.lastIndexOf(".");
  return -1 === t ? e + "_weChat" : e.substring(0, t) + "_weChat" + e.substring(t)
}
const a = 2e3;
async function c(t) {
  return new Promise((o => {
    e.index.getImageInfo({
      src: t,
      success: s => {
        -1 != s.path.indexOf(".mp4") && o(t);
        const {
          width: i,
          height: n
        } = s, r = i > n ? "height" : "width";
        if (s[r] < a) e.index.compressImage({
          quality: 90,
          src: t,
          success: e => {
            o(e.tempFilePath)
          },
          fail: () => {
            console.log("compress image failed2")
          }
        });
        else {
          const s = {};
          "height" === r && (s.compressedHeight = a), "width" === r && (s.compressedWidth = a), e.index.compressImage({
            ...s,
            quality: 80,
            src: t,
            success: e => {
              o(e.tempFilePath)
            },
            fail: () => {
              console.log("compress image failed3"), o(t)
            }
          })
        }
      },
      fail: () => {
        e.index.compressImage({
          src: t,
          quality: 80,
          success: e => {
            o(e.tempFilePath)
          },
          fail: () => {
            console.log("compress image failed5"), o(t)
          }
        })
      }
    })
  }))
}
exports.uploadImagesToCos = async function(a, u, l, p) {
  return new Promise((async (d, m) => {
    if (!o.store.state.userInfo.uuid && !o.store.state.userId) return s.reportError({
      content: JSON.stringify(i.ERROR_INFO.USER_ID_ERROR),
      type: 0
    });
    const {
      data: f
    } = await t.getSignature(), h = new e.Cos({
      getAuthorization: async function(e, t) {
        const o = Math.floor(Date.now() / 1e3);
        t({
          TmpSecretId: f.tmpSecretId,
          TmpSecretKey: f.tmpSecretKey,
          SecurityToken: f.sessionToken,
          StartTime: o,
          ExpiredTime: o + 300
        })
      }
    });
    n.Toast.loading("正在处理");
    const g = [];
    for (let e = 0; e < a.length; e++) {
      const t = a[e],
        o = await c(t.tempFilePath);
      g.push(Object.assign(t, {
        tempFilePath: o
      }))
    }
    n.Toast.hideLoading(), p && p();
    const R = g.map((e => {
      const t = `${o.store.state.userInfo.uuid||o.store.state.userId}/${u}/weChat/${Math.floor(Date.now())}_${r(e.tempFilePath.substr(e.tempFilePath.lastIndexOf("/")+1))}`;
      return Object.assign(e, {
        FilePath: e.tempFilePath,
        Bucket: f.bucket,
        Region: f.region,
        Key: t,
        onTaskReady: function(e) {
          console.log(e)
        }
      })
    }));
    h.uploadFiles({
      files: R,
      SliceSize: 10485760,
      onProgress: function(e) {
        l && l(parseInt(1e4 * e.percent + "") / 100)
      },
      onFileFinish: async function(t, i, n) {
        if (!t) {
          const t = /^http(s)?:\/\/(.*?)\//,
            a = "https://" + i.Location,
            c = await (r = n.tempFilePath, new Promise(((t, o) => {
              e.index.getFileInfo({
                filePath: r,
                success: e => t(e.size)
              })
            })));
          s.uploadFlowRecord({
            size: Number((c / 1024).toFixed(2)),
            source: o.store.state.uploadParam,
            userId: o.store.state.userInfo.uuid,
            fileUrl: f.cosDomain ? a.replace(t, f.cosDomain) : a
          })
        }
        var r
      }
    }, (function(e, t, o) {
      e && s.reportError({
        content: JSON.stringify({
          workPath: u,
          fun: "uploadImagesToCos",
          ...i.ERROR_INFO.UPLOAD_ERROR
        }),
        type: 0
      }), console.log(t, "1111");
      const n = t.files;
      d(n.filter((e => !e.error)).map((e => {
        const t = "https://" + e.data.Location;
        return f.cosDomain ? t.replace(/^http(s)?:\/\/(.*?)\//, f.cosDomain) : t
      })))
    }))
  }))
}, exports.uploadToCos = async function(n, a, c, u, l) {
  return new Promise((async (p, d) => {
    console.log(n.size / 1024, "上传前操作");
    const {
      data: m
    } = await t.getSignature(l);
    let f;
    if (f || (f = new e.Cos({
        getAuthorization: async function(e, t) {
          const o = Math.floor(Date.now() / 1e3);
          t({
            TmpSecretId: m.tmpSecretId,
            TmpSecretKey: m.tmpSecretKey,
            SecurityToken: m.sessionToken,
            StartTime: o,
            ExpiredTime: o + 300
          })
        }
      })), !o.store.state.userInfo.uuid && !o.store.state.userId) return s.reportError({
      content: JSON.stringify(i.ERROR_INFO.USER_ID_ERROR),
      type: 0
    });
    const h = `/${o.store.state.userInfo.uuid||o.store.state.userId}/${a}/weChat/${Math.floor(Date.now())}_${r(n.tempFilePath.substr(n.tempFilePath.lastIndexOf("/")+1))}`;
    let g = n.tempFilePath,
      R = 0;
    e.index.getFileInfo({
      filePath: g,
      success: e => {
        R = e.size
      }
    }), f.sliceUploadFile({
      Bucket: m.bucket,
      Region: m.region,
      Key: h,
      FilePath: g,
      FileSize: n.size,
      ChunkSize: 5242880,
      onProgress: function(e) {
        c && (c.process = e.percent), console.log(JSON.stringify(e))
      },
      onFileFinish: function(e, t, o) {
        console.log(o.Key + "上传" + (e ? "失败" : "完成")), e && s.reportError({
          content: JSON.stringify({
            workPath: a,
            fun: "uploadToCos 1",
            ...i.ERROR_INFO.UPLOAD_ERROR
          }),
          type: 0
        })
      }
    }, (function(e, t) {
      if (e && s.reportError({
          content: JSON.stringify({
            workPath: a,
            fun: "uploadToCos 2",
            ...i.ERROR_INFO.UPLOAD_ERROR
          }),
          type: 0
        }), t) {
        const e = /^http(s)?:\/\/(.*?)\//,
          i = "https://" + t.Location;
        p(m.cosDomain ? i.replace(e, m.cosDomain) : i), s.uploadFlowRecord({
          size: Number((R / 1024).toFixed(2)),
          source: null != u ? u : o.store.state.uploadParam,
          userId: o.store.state.userInfo.uuid,
          fileUrl: m.cosDomain ? i.replace(e, m.cosDomain) : i
        })
      } else d(e)
    }))
  }))
};