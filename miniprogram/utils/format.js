function e(e = {}) {
  var o, i;
  return {
    id: e.id,
    templateId: e.templateId || e.id,
    name: e.name || (null == (o = e.templateInfo) ? void 0 : o.name),
    img: e.url,
    memberLevelLimit: e.memberLevelLimit,
    jumpUrl: e.jumpUrl,
    ratio: e.recomRatio || (null == (i = e.templateInfo) ? void 0 : i.recomRatio)
  }
}
exports.cardInfoFormat = function(e = {}) {
  var o;
  const {
    contactMobile: i,
    homeName: t,
    homePageShareUrl: r,
    logoUrl: s,
    wechatNumber: a,
    regionName: l,
    homeCoverPicUrl: n,
    exclusiveShareUrl: d
  } = e;
  return {
    mobile: i,
    name: t,
    shareUrl: r,
    logoUrl: s,
    wxNumber: a,
    address: l ? null == (o = l.split(",")) ? void 0 : o.slice(1).join("") : "",
    coverUrl: n,
    exclusiveShareUrl: d
  }
}, exports.classifyListFormat = function(e = {}) {
  const {
    items: o = []
  } = e;
  return o.map((e => ({
    cover: e.picUrl,
    name: e.name,
    id: e.id,
    childList: e.childList
  })))
}, exports.imageTextFormat = function(e) {
  const {
    title: o = "",
    synopsis: i = "",
    imageTextDetailsInfos: t = [],
    coverImage: r = e.coverUrl || "",
    subtitle: s = "",
    textAlign: a = "left",
    id: l
  } = e || {};
  return {
    images: t.map((e => ({
      url: e.url,
      id: e.id
    }))),
    txt: i,
    title: o,
    imgTxtId: l,
    imgTxtCoverUrl: r,
    imgTxtSubTitle: s,
    textAlign: a
  }
}, exports.introduceListFormat = function(e = []) {
  return e.map((e => ({
    img: e.picUrl,
    title: e.title,
    subTitle: e.subTitle
  })))
}, exports.msgItemFormat = function(e = {
  items: [],
  pageIndex: 0,
  pageSize: 0,
  total: 0
}) {
  return e.items
}, exports.templateFormat = e, exports.templateListFormat = function(o = {}) {
  const {
    items: i = []
  } = o;
  return i.map(e)
}, exports.truncateText = function(e, o = 10) {
  return !e || e.length <= o ? e || "" : e.slice(0, o) + "..."
}, exports.userIndexInfoFormat = function(e = {}) {
  e = e || {};
  const {
    logoUrl: o,
    contactMobile: i,
    name: t,
    id: r,
    address: s,
    regionName: a = "",
    synopsis: l = "",
    areaId: n,
    wbUrl: d = "",
    wechatNumber: m = "",
    wechatQrCodeUrl: c = "",
    redBookPicUrl: u = "",
    dyUrl: p = "",
    lat: v = "",
    lon: f = "",
    sphId: I = ""
  } = e;
  return {
    intro: l,
    logoUrl: o,
    mobile: i,
    indexName: t,
    baseInfoId: r,
    address: s,
    area: a ? a.split(",") : [],
    areaId: n,
    wx: m,
    wxCodeUrl: c,
    wbUrl: d,
    redBookPicUrl: u,
    dyUrl: p,
    lon: f,
    lat: v,
    sphId: I
  }
}, exports.userInfoFormat = function(e = {}) {
  const {
    userBaseInfo: o
  } = e;
  return e.userBaseInfo = {
    uuid: o.id,
    mobile: o.phone,
    nickname: o.nickName,
    avatar: o.avatarUrl,
    inviteCode: o.inviteCode
  }, e
}, exports.userInfoFormatTwo = function(e = {}) {
  const {
    id: o,
    phone: i,
    passWord: t,
    inviteCode: r
  } = e;
  return {
    uuid: o,
    mobile: i,
    hasPwd: !!t,
    inviteCode: r
  }
}, exports.workFormat = function(e = {}) {
  var o, i, t;
  return {
    id: e.id,
    img: e.coverUrl,
    isTop: 0 === e.isTop,
    name: e.name,
    date: e.showCreateTime,
    desc: e.describe,
    cutUrl: e.cutUrl,
    userId: e.userId,
    images: (null == (o = e.opusDetailsInfos) ? void 0 : o.map((e => ({
      url: e.url,
      isVideo: [1, 2].includes(e.type),
      isCover: 1 === e.isCover,
      aspectRatio: e.aspectRatio || 1,
      id: e.id || "",
      type: e.type
    })))) || [],
    open: 0 === e.isOpen,
    isAllowSave: 0 === e.isAllowSave,
    isShowCreateTime: 0 === e.isShowCreateTime,
    opusClassifyInfo: null == (i = e.opusClassifyInfo) ? void 0 : i.map((e => ({
      id: e.id,
      name: e.opusClassifyName,
      classifyId: e.classifyId
    }))),
    visitorsNumber: e.visitorsNumber,
    coverUrl: e.coverUrl,
    picLayout: e.picLayout,
    showHeader: e.showHeader || 0,
    openAccessPassword: e.openAccessPassword,
    accessPassword: e.accessPassword,
    videoCoverUrl: e.videoCoverUrl,
    videosList: e.opusDetailsInfos.filter((e => [1, 2].includes(e.type))),
    sphInfo: (null == (t = e.opusDetailsInfos) ? void 0 : t.map((e => ({
      url: e.url,
      isVideo: 2 === e.type,
      isCover: 1 === e.isCover,
      aspectRatio: e.aspectRatio || 1,
      id: e.id || "",
      spId: e.spId || "",
      picZipUrl: e.picZipUrl || ""
    })))) || []
  }
}, exports.workListFormat = function(e = {}) {
  const {
    items: o = []
  } = e;
  return o.map((o => {
    var i;
    return {
      id: o.id,
      total: e.total,
      img: o.coverUrl || (0 === o.haveVideo ? "https://image.toshow.cc/1/homeCover/1703335621_pw2Gc8k9yodWf70e41fc6f5d7e2b07cdfcd188f09f6f.jpg" : ""),
      isTop: 0 === o.isTop,
      name: o.name,
      date: o.showCreateTime,
      desc: o.describe,
      images: (null == (i = o.opusDetailsInfos) ? void 0 : i.map((e => ({
        url: e.url,
        isVideo: 1 === e.type,
        isCover: 1 === e.isCover
      })))) || [],
      open: 0 === o.isOpen,
      visitorsNumber: o.visitorsNumber,
      hasVideo: 0 === o.haveVideo || 0 === o.haveSphVideo
    }
  }))
};