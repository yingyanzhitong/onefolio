var e = require("../common/vendor.js"),
  o = require("./storage.js"),
  s = (e => (e[e.MOBILE = 0] = "MOBILE", e[e.ACCOUNT = 1] = "ACCOUNT", e))(s || {}),
  t = (e => (e[e.FIRST_GET = 0] = "FIRST_GET", e[e.READ_SECOND = 1] = "READ_SECOND", e[e.REST_GET = 2] = "REST_GET", e))(t || {});
const E = (e.index.getAccountInfoSync(), "https://www.toshow.cc/vhome"),
  a = "CHECKGRAD",
  I = {
    images: [],
    isTop: !1,
    name: "",
    img: "",
    date: "",
    open: !0,
    isAllowSave: !1,
    isShowCreateTime: !0,
    desc: "",
    videoInfo: void 0,
    coverImg: void 0,
    picLayout: o.storage.get(a) || 0,
    openAccessPassword: 1,
    accessPassword: ""
  };
var p = (e => (e[e.UNOPEN = 0] = "UNOPEN", e[e.SELF = 1] = "SELF", e[e.SELFPRO = 2] = "SELFPRO", e[e.BUSINESS = 3] = "BUSINESS", e[e.TEAM = 4] = "TEAM", e[e.DATELINE = 5] = "DATELINE", e[e.SELF_MONTH = 6] = "SELF_MONTH", e))(p || {});
const r = {
    ABOUT: "about",
    DETAIL: "detail",
    SEARCH: "search",
    WORKLIST: "worklist"
  },
  c = {
    1: {
      [r.DETAIL]: {
        path: "/pages/common/detail/index",
        isTab: !1
      },
      [r.ABOUT]: {
        path: "/pages/module-1/about",
        isTab: !1
      },
      [r.SEARCH]: {
        path: "/pages/common/search/index",
        isTab: !1
      },
      [r.WORKLIST]: {
        path: "/pages/module-1/work-list",
        isTab: !1
      }
    }
  };
var i = (e => (e.homeVideo = "homeVideo", e.homeLogo = "homeLogo", e.homeCover = "homeCover", e.opusPic = "opusPic", e.opusVideo = "opusVideo", e.imageText = "imageText", e.wechatQRCode = "wechatQRCode", e.redBookQRCode = "redBook", e.douyinQRCode = "dy", e.card = "card", e.visitorAvatar = "visitorAvatar", e.opusClassify = "opusClassify", e.servicePackage = "servicePackage", e.schedule = "scheduleRemark", e))(i || {});
exports.ADDMINIPOPDATE = "ADDMINIPOPDATE", exports.ADDMINIPROGRAMFLAG = "ADDMINIPROGRAMFLAG", exports.CACHE_KEYS = {
  VISITOR_INFO: "VISITOR_INFO"
}, exports.CHECKGRAD = a, exports.CLOSE_RECOM = "CLOSE_RECOM", exports.CODE_STATUS = t, exports.COMMONPAGE_IDMAP = {
  PRIVILIGE: "0",
  USER: "1"
}, exports.COUNT_NUM = 60, exports.DATELINE_POP = "VIPLEVELIDMAP", exports.EDITMODULE = {
  USERINFO: "index-info",
  COVER: "index-cover",
  VIDEO: "index-video",
  CHANGEMODULE: "module-select",
  EDITINDEX: "edit-index",
  IMAGETXT: "img-txt"
}, exports.ERROR_INFO = {
  UPLOAD_ERROR: {
    code: 10001,
    msg: "上传资源到腾讯云失败"
  },
  MULITI_UPLOAD_ERROR: {
    code: 10002,
    msg: "批量上传图片到腾讯云失败"
  },
  CHOOSE_MEDIA_ERROR: {
    code: 10003,
    msg: "选择图片失败"
  },
  USER_ID_ERROR: {
    code: 10004,
    msg: "用户id为空"
  },
  ONERROR_ERROR: {
    code: 10005,
    msg: "捕获到全局未处理的错误"
  },
  UNHANDLEDREJECTION_ERROR: {
    code: 10006,
    msg: "捕获到全局未处理的Promise错误"
  }
}, exports.HOST = E, exports.IS_FIRST_ENTER = "IS_FIRST_ENTER", exports.LOGIN_TYPE = s, exports.OPEN_APP_DOT_READ = "OPEN_APP_DOT_READ", exports.ROUTNAME = r, exports.TIME_UNIT_MAP = {
  0: "年",
  1: "6个月",
  2: "3个月",
  3: "月"
}, exports.TMPIDS = {
  VISITE: "1V5K7VWRX2QRLrk7BbXiTXBIm3WdCmvIeK8ank6g-94",
  VIPDATELINE: "2B9EQBKiIDEphbmy3MImoobioUm0-1mrXTRvtUYLwZY",
  VIPWILLDATELINE: "3O0z3pBq57rbjyPMf-xbaXGqL_WNLFcl7VGS5JtASfE"
}, exports.TOKEN_STR = "TOKEN_STR", exports.UPLOAD_MAP = i, exports.USER_GUIDE = "USER_GUIDE", exports.VIPLEVELIDMAP = p, exports.VIPLEVELIDMAPTXT = ["未开通VIP", "基础版VIP", "高级版VIP", "专业版VIP", "团队版VIP", "VIP已过期", "基础版VIP"], exports.WILL_DATELINEPOP = "WILL_DATELINEPOP", exports.WILL_DATELINEPOP_NOREMAIN = "WILL_DATELINEPOP_NOREMAIN", exports.WORKLIST_GUIDE = "WORKLIST_GUIDE", exports.defaultIndexShare = "https://image.toshow.cc/qiniu/v_home/1/homeCover/d7492d24949c4e3b832a4f3f408adb8f.jpg", exports.defaultShareImg = "https://image.toshow.cc/qiniu/v_home_test/1/homeCover/b4ab37482ed24ba4b467ab58af2f8dbb.jpg", exports.emptyWork = I, exports.initCombo = {
  amount: "",
  deposit: "",
  isOpen: !0,
  name: "",
  serviceDetails: "",
  servicePackagePics: [],
  tips: ""
}, exports.menuTypeByPath = {
  "pages/tab-page/pageIndex": 1,
  "pages/tab-page/page-work": 2,
  "pages/tab-page/page-about": 3,
  "pages/tab-page/page-combo": 4
}, exports.moduleLinkMap = c, exports.newUserGuideImg = "https://image.toshow.cc/1/homeCover/2ccd6363ce5e4eb2bb88ea2e1a446f84.png", exports.stepImage = {
  one: ["https://image.toshow.cc/1/homeCover/bc54e41fb5994725951b59c44c393892.png", "https://image.toshow.cc/1/homeCover/3e841caf6c1e44f49c6d8f54fae9c592.png"],
  two: ["https://image.toshow.cc/1/homeCover/b9464ffe843644c79f17c4692730e5c3.gif", "https://image.toshow.cc/1/homeCover/3b45ad48e230425b88659108fe55e25f.gif"],
  three: ["https://image.toshow.cc/1/homeCover/6d0057d668814f078889be5b1929c0c6.gif"],
  four: ["https://image.toshow.cc/1/homeCover/e790602c7cd245d28703efe74c71cb63.png", "https://image.toshow.cc/1/homeCover/8c893ff916d048b0bfbede8ef4b2bded.png", "https://image.toshow.cc/1/homeCover/3c5b6fb11d5a4bc8b924f069624bd434.png"]
}, exports.vip_levelid_map = {
  SELF: 1,
  SELFPRO: 2,
  BUSINESS: 3,
  TEAM: 4
};