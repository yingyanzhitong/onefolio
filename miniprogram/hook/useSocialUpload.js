var e = require("../common/vendor.js"),
  a = require("../service/common.js"),
  t = require("../service/user.js"),
  o = require("../store/index.js"),
  s = require("../utils/toast.js");
exports.useSocialUpload = function(i) {
  const {
    mediaPath: r,
    source: l,
    storeField: n
  } = i, c = e.ref(""), d = e.ref(o.store.state.tmpBaseInfo[n] || ""), u = e.computed$1((() => o.store.state.indexInfo)), m = e.computed$1((() => o.store.state.tmpBaseInfo)), v = async e => {
    await t.updateIndexInfo((e => {
      const {
        indexName: a,
        mobile: t,
        logoUrl: o,
        baseInfoId: s,
        area: i,
        areaId: r,
        address: l = "",
        lat: c = "",
        lon: d = ""
      } = u.value, {
        intro: v,
        wxCodeUrl: p = "",
        wx: h = "",
        redBookPicUrl: T = "",
        dyUrl: g = "",
        wbUrl: I = ""
      } = m.value;
      return {
        name: a,
        contactMobile: t,
        logoUrl: o,
        synopsis: v,
        id: s,
        regionName: null == i ? void 0 : i.join(","),
        regionId: r || "",
        address: l,
        wechatQrCodeUrl: p,
        wechatNumber: h,
        redBookPicUrl: T,
        wbUrl: I,
        lat: c,
        lon: d,
        dyUrl: g,
        [n]: e
      }
    })(e)), o.store.commit("setIndexInfo", {
      ...u.value,
      [n]: e
    })
  };
  return {
    tempFilePath: c,
    codeUrl: d,
    selectImage: () => {
      e.index.chooseImage({
        count: 1,
        sizeType: ["compressed"],
        sourceType: ["album"],
        success: e => {
          c.value = e.tempFilePaths[0], d.value = c.value
        },
        fail: e => {
          console.log("chooseImage fail", e)
        }
      })
    },
    onDelete: () => {
      c.value = "", d.value = ""
    },
    onSave: async () => {
      if (c.value || d.value) c.value || !d.value.startsWith("http") ? c.value && (s.Toast.loading("上传中..."), a.uploadFile({
        tempFilePaths: [{
          tempFilePath: c.value
        }],
        mediaPath: r,
        source: l,
        bucketType: 1,
        async success(a) {
          try {
            await v(a), o.store.commit("setTmpBaseInfo", {
              ...o.store.state.tmpBaseInfo,
              [n]: a
            }), s.Toast.hideLoading(), s.Toast.success("保存成功"), setTimeout((() => {
              e.index.navigateBack()
            }), 1e3)
          } catch (e) {
            s.Toast.hideLoading(), s.Toast("保存失败，请重试")
          }
        },
        fail() {
          s.Toast.hideLoading(), s.Toast("上传失败，请重试")
        }
      })) : e.index.navigateBack();
      else {
        s.Toast.loading("保存中...");
        try {
          await v(""), o.store.commit("setTmpBaseInfo", {
            ...o.store.state.tmpBaseInfo,
            [n]: ""
          }), s.Toast.hideLoading(), s.Toast.success("保存成功"), setTimeout((() => {
            e.index.navigateBack()
          }), 1e3)
        } catch (e) {
          s.Toast.hideLoading(), s.Toast("保存失败，请重试")
        }
      }
    }
  }
};