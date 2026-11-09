var e = require("../common/vendor.js"),
  t = require("../service/user.js"),
  s = require("../service/createXcx.js"),
  o = require("../service/work.js"),
  n = require("../utils/constant.js"),
  i = require("../utils/mUtils.js"),
  a = require("../utils/storage.js"),
  r = require("../service/navigator.js");
const d = [];
let u = "";
const c = () => ({
    ...n.emptyWork,
    date: i.getDate()
  }),
  l = () => ({
    ...n.initCombo
  });

function I() {
  return {
    inviteCode: "",
    userInfo: Object.create(null),
    indexInfo: Object.create(null),
    tmpBaseInfo: Object.create(null),
    tmpWorkInfo: c(),
    unReadMsgNum: 0,
    vipInfo: 0,
    vipDetailInfo: Object.create(null),
    userId: "",
    showInfo: null,
    isUselessUser: !1,
    isReport: !1,
    classifyId: "",
    origin: "",
    remark: {},
    schedule: [],
    openSchedule: [],
    uploadParam: 0,
    showUserInfo: Object.create(null),
    tmpCombo: l(),
    isUpdateWork: !1,
    workImgSuffix: "",
    uploadCount: 0,
    isTmpUser: !1,
    scrollTop: 0,
    isIpad: !1,
    pageLoading: !1,
    menuList: [],
    tabbarIndex: 0,
    workDisplayConfig: null
  }
}
let m = "",
  f = null;
const h = {
  state: {
    safeBottom: 0,
    safeHeight: 0,
    statusBarHeight: 0,
    menuButtonInfo: null,
    headerHeightPx: 0,
    isPc: !1,
    isShare: !1,
    isSharePyq: !1,
    devicePixelRatio: 1,
    indexCoverShowType: 1,
    ...I()
  },
  mutations: {
    setStatusBarHeight(t) {
      var s, o;
      let n = 0;
      e.index.getSystemInfo({
        success(e) {
          const {
            statusBarHeight: s = 0,
            screenHeight: o,
            safeArea: i = {
              bottom: o
            },
            model: a
          } = e;
          t.statusBarHeight = s, n = s, t.safeBottom = Math.max(o - i.bottom, 18), t.safeHeight = Math.max(o - i.bottom, 0), t.isPc = ["windows", "mac"].includes(e.platform), t.devicePixelRatio = e.devicePixelRatio, t.isIpad = a.toLowerCase().includes("ipad")
        }
      });
      const i = e.index.getMenuButtonBoundingClientRect() || {},
        a = null != (s = i.top) ? s : n + 7,
        r = null != (o = i.height) ? o : 32,
        d = Math.max(a - n, 4);
      t.headerHeightPx = n + 2 * d + r + 4, t.menuButtonInfo = i
    },
    setShare(e) {
      e.isSharePyq = !0
    },
    setInviteCode(e, t) {
      e.inviteCode = t
    },
    setUpdateWork(e, t) {
      e.isUpdateWork = t
    },
    setIsShare(e, t) {
      e.isShare = t
    },
    setUserInfo(e, t) {
      e.userInfo = t
    },
    setShowUserInfo(e, t) {
      e.showUserInfo = t
    },
    setIndexInfo(e, t) {
      e.indexInfo = t
    },
    setTmpBaseInfo(e, t) {
      e.tmpBaseInfo = t
    },
    setTmpWorkInfo(e, t) {
      e.tmpWorkInfo = t || c()
    },
    setUnReadMsgNum(e, t) {
      e.unReadMsgNum = t
    },
    setVipInfo(e, t) {
      e.vipInfo = t
    },
    setVipDetailInfo(e, t) {
      e.vipDetailInfo = t
    },
    setUserId(e, t) {
      e.userId = t,
        function(e) {
          const t = String(e || "").trim();
          t && d.splice(0).forEach((e => e(t)))
        }(t)
    },
    setScrollTop(e, t) {
      e.scrollTop = t
    },
    setShowInfo(e, t) {
      e.showInfo = t
    },
    setPageLoading(e, t) {
      e.pageLoading = t
    },
    resetData(e) {
      Object.assign(e, I())
    },
    setClassifyId(e, t) {
      e.classifyId = t
    },
    setIsUselessUser(e, t) {
      e.isUselessUser = t
    },
    setISReport(e, t) {
      e.isReport = t
    },
    setOrigin(e, t) {
      e.origin = t
    },
    setTmpcombo(e, t) {
      e.tmpCombo = t || l()
    },
    setRemark(e, t) {
      e.remark = t
    },
    setSchedule(e, t) {
      e.schedule = t
    },
    setOpenSchedule(e, t) {
      e.openSchedule = t
    },
    setUploadParam(e, t) {
      e.uploadParam = t
    },
    setSuffix(e, t) {
      e.workImgSuffix = t
    },
    setUploadCount(e, t) {
      e.uploadCount = t
    },
    setIsTmpUser(e, t) {
      e.isTmpUser = t
    },
    setIndexCoverShowType(e, t) {
      e.indexCoverShowType = t
    },
    setMenuList(e, t) {
      e.menuList = t
    },
    setTabbarIndex(e, t) {
      e.tabbarIndex = t
    },
    setWorkDisplayConfig(e, t) {
      e.workDisplayConfig = t
    }
  },
  actions: {
    async _fetchShowInfo({
      commit: s
    }, o) {
      const i = String(o);
      if (m === i && f) return f;
      m = i;
      const r = (async () => {
        a.storage.set(n.CACHE_KEYS.VISITOR_INFO, o);
        try {
          s("setUserId", o);
          const {
            data: e
          } = await t.fetchShowInfo({
            userId: o
          });
          e.useTemplateInfo || (e.useTemplateInfo = {
            templateId: 3
          }, s("setIsUselessUser", !0)), s("setShowInfo", e), s("setSuffix", "?imageView2/2/w/800/q/85")
        } catch (t) {
          if (console.log("请求报错", t), 600 === t.code) {
            m = "", f = null;
            const t = getCurrentPages(),
              s = t[t.length - 1],
              {
                origin: o = "",
                isShare: n = "",
                userId: i = ""
              } = (null == s ? void 0 : s.options) || {};
            Boolean(o || n || i) && e.index.redirectTo({
              url: "/pages/common/banned-visite/index",
              fail: () => {
                setTimeout((() => {
                  e.index.redirectTo({
                    url: "/pages/common/banned-visite/index"
                  })
                }), 300)
              }
            })
          }
        } finally {
          s("setPageLoading", !1)
        }
      })();
      return f = r, r.finally((() => {
        setTimeout((() => {
          m = "", f = null
        }), 500)
      })), r
    },
    async fetchIndexInfo({
      commit: e,
      state: s
    }) {
      const {
        data: o
      } = await t.fetchIndexInfo();
      return e("setIndexInfo", Object.assign(s.indexInfo, o)), !!o.logoUrl
    },
    async fetchCoverAndVideo({
      commit: e,
      state: s
    }) {
      var o;
      const {
        data: n
      } = await t.fetchCoverAndVideo(), i = {
        covers: [],
        video: "",
        videoRecordId: ""
      };
      (null == (o = null == n ? void 0 : n.homeCoverInfos) ? void 0 : o.length) && (i.covers = n.homeCoverInfos.map((e => ({
        id: e.id,
        url: e.url
      })))), (null == n ? void 0 : n.homeVideoInfo) && (i.video = n.homeVideoInfo.url, i.videoRecordId = n.homeVideoInfo.id), e("setIndexInfo", Object.assign(s.indexInfo, i))
    },
    async fetchImageText({
      commit: e,
      state: s
    }) {
      const {
        data: o
      } = await t.fetchImageText();
      e("setIndexInfo", Object.assign(s.indexInfo, o))
    },
    async fetchOpsClassify({
      commit: e,
      state: t
    }) {
      const {
        data: s
      } = await o.fetchOpsClassify();
      e("setIndexInfo", Object.assign(t.indexInfo, {
        worksort: s
      }))
    },
    async fetchWorkList({
      commit: e,
      state: t
    }, s = {}) {
      const {
        data: n
      } = await o.fetchWorkList(s);
      e("setIndexInfo", Object.assign(t.indexInfo, {
        workList: n
      }))
    },
    async getNewsCount({
      commit: e
    }) {
      const {
        data: s
      } = await t.getNewsCount();
      e("setUnReadMsgNum", s || 0)
    },
    async memberGetCurrentLogin({
      commit: e
    }) {
      var s, o;
      const {
        data: i
      } = await t.memberGetCurrentLogin();
      let a = n.VIPLEVELIDMAP.UNOPEN;
      const r = null == (s = i.memberInfo) ? void 0 : s.memberLevelId,
        d = null == (o = i.memberInfo) ? void 0 : o.memberLevelPriceId;
      if (1 === i.memberStatus ? (a = n.VIPLEVELIDMAP.DATELINE, e("setVipDetailInfo", {
          vipLevelId: r
        })) : 2 === i.memberStatus && (a = 1 === r && 9 === d ? n.VIPLEVELIDMAP.SELF_MONTH : 1 === r ? n.VIPLEVELIDMAP.SELF : 2 === r ? n.VIPLEVELIDMAP.SELFPRO : 3 === r ? n.VIPLEVELIDMAP.BUSINESS : 4 === r ? n.VIPLEVELIDMAP.TEAM : n.VIPLEVELIDMAP.UNOPEN), i.memberInfo) {
        const {
          memberLevelId: t,
          status: s,
          startTime: o,
          endTime: n,
          htMemberLevelInfo: a
        } = i.memberInfo;
        e("setVipDetailInfo", {
          vipLevelId: t,
          status: s,
          startTime: o,
          endTime: n,
          name: a.name,
          dueDays: i.dueDays,
          duePopShow: i.duePopShow,
          memberStatus: i.memberStatus,
          invitePopShow: i.invitePopShow
        })
      } else e("setVipDetailInfo", {
        memberStatus: i.memberStatus
      });
      e("setVipInfo", a)
    },
    async fetchUserInfo({
      commit: e
    }, s = !1) {
      console.log("fetchUserInfo 被调用了11111", s);
      const {
        data: o
      } = await t.fetchUserInfo(s);
      return e("setUserInfo", o), !0
    },
    async getActionSchedule({
      commit: e,
      state: t
    }, o) {
      const {
        data: n
      } = await s.scheduleList({
        userId: o || t.userInfo.uuid
      });
      return e("setSchedule", n), n && n.length > 0
    },
    async getMenuList({
      commit: e,
      dispatch: t,
      state: s
    }, {
      cid: o,
      path: i,
      forceUpdate: a,
      tId: c
    } = {}) {
      const l = await
      function(e) {
        const t = String(e.userId || "").trim();
        return t ? Promise.resolve(t) : new Promise((e => {
          d.push(e)
        }))
      }(s);
      let I = s.menuList;
      if (0 === I.length || a || u !== l) {
        const {
          data: n
        } = await r.getEnabledMenuList({
          userId: l
        });
        if (String(s.userId || "").trim() !== l) return t("getMenuList", {
          cid: o,
          path: i,
          forceUpdate: a,
          tId: c
        });
        I = n || [], e("setMenuList", I), u = l
      }
      const m = n.menuTypeByPath[i];
      if (void 0 !== c && "" !== c) {
        const t = I.findIndex((e => +e.id == +c));
        t > -1 && e("setTabbarIndex", t)
      } else if (2 === m) {
        const t = I.findIndex((e => 0 === e.isFixed && 2 === e.menuType));
        t > -1 && e("setTabbarIndex", t)
      } else {
        const t = I.findIndex((e => e.menuType === m));
        t > -1 && e("setTabbarIndex", t)
      }
    }
  },
  getters: {
    isLogin(e) {
      const {
        userInfo: t
      } = e;
      return Boolean(t.uuid)
    },
    isSelf(e) {
      const {
        userInfo: t,
        userId: s
      } = e;
      return +(null == t ? void 0 : t.uuid) == +s
    },
    showIsLogin(e) {
      const {
        showUserInfo: t
      } = e;
      return Boolean(t.uuid)
    },
    workFixed: e => e.menuList.find((e => 2 === e.menuType && 0 === e.isFixed)),
    homeVideoUrl(e) {
      var t;
      const {
        isPublic: s,
        videoUrl: o
      } = (null == (t = e.showInfo) ? void 0 : t.homeVideoConfigVo) || {};
      return s ? o : ""
    },
    homeVideoPosterUrl(e) {
      var t, s;
      return (null == (s = null == (t = e.showInfo) ? void 0 : t.homeVideoConfigVo) ? void 0 : s.videoCoverUrl) || ""
    }
  }
};
var p = new e.index$1.Store(h);
exports.store = p;