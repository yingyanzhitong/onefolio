var e = require("../utils/constant.js"),
  t = require("./request.js"),
  r = require("../utils/format.js"),
  o = require("../store/index.js");

function n(e) {
  return {
    ...e,
    inviteCode: o.store.state.inviteCode
  }
}
exports.addUserConfig = function(r) {
  return t.request.post(e.HOST + "/config/addUserConfig", r)
}, exports.bindWxUser = function(r) {
  return t.request.post(e.HOST + "/user/bindWeChatUserV2", n(r))
}, exports.changeBindPhone = function(r) {
  return t.request.post(e.HOST + "/user/changeBindPhone", r)
}, exports.checkAccountLogoff = function() {
  return t.request.get(e.HOST + "/user/checkLogOff")
}, exports.checkSmsCode = function(r) {
  return t.request.post(e.HOST + "/user/checkSmsCode", r)
}, exports.doBlackList = function(r) {
  return t.request.post(e.HOST + "/visitorBlack/add", r)
}, exports.doEscalation = function(r) {
  return t.request.post(e.HOST + "/userOpenId/escalation", r)
}, exports.doLogoff = function() {
  return t.request.get(e.HOST + "/user/logOff")
}, exports.doUserLogin = function(o) {
  return t.request({
    url: e.HOST + "/user/login",
    method: "POST",
    data: {
      loginType: o.type,
      phone: o.mobile,
      smsCode: o.smsCode,
      passWord: o.password,
      code: o.code,
      regSource: 0,
      ...n({})
    },
    format: r.userInfoFormat
  })
}, exports.editConfig = function(r) {
  return t.request.post(e.HOST + "/config/edit", r)
}, exports.fetchAppInfo = function() {
  return t.request.get(e.HOST + "/config/queryAppInfo")
}, exports.fetchBlackList = function(r) {
  return t.request.post(e.HOST + "/visitorBlack/pageList", r)
}, exports.fetchCardInfo = function() {
  return t.request.get(e.HOST + "/card/getCardInfo", {
    format: r.cardInfoFormat
  })
}, exports.fetchCaseReferralType = function() {
  return t.request.post(e.HOST + "/caseReferralType/list")
}, exports.fetchComboClassify = function(r) {
  return t.request.post(e.HOST + "/servicePackageClassify/list", r)
}, exports.fetchCoverAndVideo = function() {
  return t.request.get(e.HOST + "/homeCoverVideo/getCurrentLogin")
}, exports.fetchHomeChild1 = function() {
  return t.request.get(e.HOST + "/home/homeChild1")
}, exports.fetchHomeChild2 = function() {
  return t.request.get(e.HOST + "/home/homeChild2")
}, exports.fetchHomeChild3 = function() {
  return t.request.get(e.HOST + "/home/homeChild3")
}, exports.fetchHomeChild4 = function() {
  return t.request.get(e.HOST + "/home/homeChild4")
}, exports.fetchImageText = function() {
  return t.request.get(e.HOST + "/imageText/getCurrentLogin", {
    format: r.imageTextFormat
  })
}, exports.fetchIndexInfo = function() {
  return t.request.get(e.HOST + "/homeBasic/getCurrentLogin", {
    format: r.userIndexInfoFormat
  })
}, exports.fetchInviteRecord = function(r) {
  return t.request.post(e.HOST + "/invite/myPageList", r)
}, exports.fetchInviteRule = function() {
  return t.request.get(e.HOST + "/config/queryInviteRule")
}, exports.fetchMyInviteInfo = function() {
  return t.request.get(e.HOST + "/invite/queryMyInvite")
}, exports.fetchOnlineBookingList = function(r) {
  return t.request.post(e.HOST + "/onlineBooking/pageList", r)
}, exports.fetchOnlineBookingListByShow = function(r) {
  return t.request.post(e.HOST + "/onlineBooking/pageListByShow", r)
}, exports.fetchOrderNumber = function() {
  return t.request.get(e.HOST + "/onlineBooking/getTodoConfirmTotal")
}, exports.fetchPrivacyPolicy = function() {
  return t.request.get(e.HOST + "/config/queryPrivacyPolicy")
}, exports.fetchQueryHomeData = function() {
  return t.request({
    url: e.HOST + "/config/queryHomeIntroduce",
    format: r.introduceListFormat
  })
}, exports.fetchQueryShareText = function() {
  return t.request.get(e.HOST + "/config/queryShareText")
}, exports.fetchShowInfo = function(r) {
  return t.request.post(e.HOST + "/user/showByUserId", r)
}, exports.fetchTemplateList = function() {
  return t.request({
    method: "POST",
    url: e.HOST + "/template/pageList",
    data: {
      pageIndex: 1,
      pageSize: 100
    },
    format: r.templateListFormat
  })
}, exports.fetchUserInfo = function(o = !1) {
  return t.request({
    url: e.HOST + "/user/getCurrentLogin",
    format: r.userInfoFormatTwo,
    authless: o,
    reportError: !1
  })
}, exports.fetchUserTemplate = function() {
  return t.request.get(e.HOST + "/template/currentLogin/use", {
    format: r.templateFormat
  })
}, exports.fetchUserTermsConfig = function() {
  return t.request.get(e.HOST + "/config/queryUserTermsConfig")
}, exports.generatePayLink = function(r) {
  return t.request.post(e.HOST + "/pay/generatePayLink", r)
}, exports.getMemberLevelList = function() {
  return t.request.get(e.HOST + "/member/home")
}, exports.getNewsCount = function() {
  return t.request.post(e.HOST + "/news/getCurrentLoginCount", {
    isRead: 0
  })
}, exports.getRecordPagelist = function(r) {
  return t.request.post(e.HOST + "/visitorRecord/pageList", r)
}, exports.getSmsCode = function({
  mobile: r,
  type: o = 1
}) {
  return t.request.post(e.HOST + "/user/sendPhoneVerificationCode", {
    phone: r,
    useType: o
  })
}, exports.getUserVipInfo = function(r) {
  return t.request.post(e.HOST + "/member/getUserMember", r)
}, exports.getvisitorRecord = function(r) {
  return t.request.post(e.HOST + "/visitorRecord/getCurrentLogin", r)
}, exports.loginById = function(r) {
  return t.request.post(e.HOST + "/user/enterUserManagePage", r)
}, exports.loginByWechat = function(o) {
  return t.request.post(e.HOST + "/user/weChatAuthPhoneLogin", {
    ...n(o)
  }, {
    format: r.userInfoFormat,
    reportError: !1
  })
}, exports.mediaCheckAsync = function(r) {
  return t.request.post(e.HOST + "/contentAudit/mediaCheckAsync", r)
}, exports.memberGetCurrentLogin = function() {
  return t.request.get(e.HOST + "/member/getCurrentLogin")
}, exports.memberUpgradeCount = function(r) {
  return t.request.post(e.HOST + "/member/upgradeCountV2", r)
}, exports.modifyPassWord = function(r) {
  return t.request.post(e.HOST + "/user/modifyPassWordV1", r)
}, exports.modifyPassWordV2 = function(r) {
  return t.request.post(e.HOST + "/user/modifyPassWordV2", r)
}, exports.msgList = function(o, n) {
  return t.request({
    method: "POST",
    format: r.msgItemFormat,
    url: e.HOST + "/news/getCurrentLogin",
    data: {
      pageIndex: o,
      pageSize: n
    }
  })
}, exports.queryCaseReferralList = function(r = {}) {
  return t.request.post(e.HOST + "/caseReferral/pageList", r)
}, exports.queryHelpCenterContent = function() {
  return t.request.get(e.HOST + "/config/queryHelpCenterContent")
}, exports.queryMarket112024 = function() {
  return t.request.get(e.HOST + "/config/queryMarket112024")
}, exports.queryNoviceVideoTutorial = function() {
  return t.request.get(e.HOST + "/config/queryNoviceVideoTutorial")
}, exports.queryOpusClassifyShowAll = function() {
  return t.request.get(e.HOST + "/config/queryOpusClassifyShowAll")
}, exports.queryShareLinkCover = function() {
  return t.request.get(e.HOST + "/config/queryShareLinkCover")
}, exports.queryUserClassifyStyle = function(r = {}) {
  return t.request.get(e.HOST + "/config/queryUserClassifyStyle", {
    params: r
  })
}, exports.queryUserLayoutType = function() {
  return t.request.get(e.HOST + "/config/queryUserLayoutType")
}, exports.queryUserShowHeaders = function() {
  return t.request.get(e.HOST + "/config/queryUserShowHeaders")
}, exports.removeBlackById = function(r) {
  return t.request.post(e.HOST + "/visitorBlack/removeByVisitorId", r)
}, exports.removeBlackList = function(r) {
  return t.request.post(e.HOST + "/visitorBlack/batchRemove", r)
}, exports.saveCoverAndVideo = function(r) {
  return t.request.post(e.HOST + "/homeCoverVideo/edit", r)
}, exports.saveCoverVideo = function(r) {
  return t.request.post(e.HOST + "/homeCoverVideo/batchAddOrEdit", r)
}, exports.saveImageTxt = function(r) {
  return t.request.post(e.HOST + "/imageText/add", r)
}, exports.saveVideo = function(r) {
  return t.request.post(e.HOST + "/homeCoverVideo/add", r)
}, exports.setBaseHomeInfo = function(r) {
  return t.request.post(e.HOST + "/homeBasic/add", {
    contactMobile: r.mobile,
    name: r.indexName,
    logoUrl: r.logoUrl
  })
}, exports.setUpPassWord = function(r) {
  return t.request.post(e.HOST + "/user/setUpPassWord", r)
}, exports.updateImageTxt = function(r) {
  return t.request.post(e.HOST + "/imageText/edit", r)
}, exports.updateIndexInfo = function(r) {
  return t.request.post(e.HOST + "/homeBasic/edit", r)
}, exports.updateUserTemplate = function(r) {
  return t.request.post(e.HOST + "/template/currentLogin/useEdit", r)
}, exports.wxAppletsPay = function(r) {
  return t.request.post(e.HOST + "/pay/wxAppletsPay", r)
};