var e = require("../common/vendor.js"),
  t = require("../service/show-work.js"),
  s = require("../store/index.js");

function r() {
  try {
    const t = e.index.getLaunchOptionsSync(),
      s = (null == t ? void 0 : t.scene) || 0;
    return [1001, 1011, 1012, 1013, 1031, 1047, 1048, 1049, 1124, 1125, 1181, 1182].includes(s) ? 1 : [1007, 1008, 1036, 1044, 1145].includes(s) ? 3 : [1045, 1046, 1096, 1126, 1150, 1152, 1153, 1154, 1155].includes(s) ? 4 : 2
  } catch {
    return 0
  }
}
const o = new Set,
  i = new Set;

function n(e, o, n) {
  if (i.has(n)) return;
  i.add(n);
  const d = {
    type: 0,
    userId: s.store.state.userId,
    visitOrShareType: e,
    visitorId: s.store.state.showUserInfo.uuid,
    detailsId: o,
    source: r()
  };
  Promise.all([t.saveVisitorInfo(d), t.saveVisitorCount(d)]).then((() => {
    console.log(`[访客-冷启动] 上报成功: visitOrShareType=${e}, detailsId=${o}`)
  })).catch((e => {
    console.error("[访客-冷启动] 上报失败", e), i.delete(n)
  }))
}
exports.getSourceByScene = r, exports.useRecordShare = function() {
  if (s.store.getters.isSelf) return;
  if (!s.store.state.showUserInfo.uuid) return;
  const e = {
    type: 1,
    userId: s.store.state.userId,
    visitOrShareType: 0,
    visitorId: s.store.state.showUserInfo.uuid,
    source: 3
  };
  t.saveVisitorInfo(e).then((() => {
    console.log("[访客足迹-分享] 上报成功: visitOrShareType=0")
  })).catch((e => {
    console.error("[访客足迹-分享] 上报失败", e)
  }))
}, exports.useRecordVisitOnColdStart = function() {
  if (s.store.getters.isSelf) return;
  let t = "";
  try {
    if (void 0 !== e.index && e.index.getEnterOptionsSync) {
      const s = e.index.getEnterOptionsSync(),
        r = (null == s ? void 0 : s.query) || {};
      t = r.workId || r.id || r.comboId || ""
    }
  } catch (e) {
    t = ""
  }
  const r = `0_${t}`;
  if (!i.has(r))
    if (s.store.state.showUserInfo.uuid) n(0, t, r);
    else {
      const o = e.watch((() => s.store.state.showUserInfo.uuid), (e => {
        e && (o(), n(0, t, r))
      }))
    }
}, exports.useVisitorDuration = function(i) {
  const n = e.ref(0),
    d = () => {
      var e;
      const t = "string" == typeof i.detailsId ? i.detailsId : (null == (e = i.detailsId) ? void 0 : e.value) || "";
      return `${i.visitOrShareType}_${t}`
    },
    a = async () => {
      var e;
      if (s.store.getters.isSelf || !s.store.state.showUserInfo.uuid) return;
      const a = d();
      if (o.has(a)) return;
      const u = Math.floor((Date.now() - n.value) / 1e3);
      if (u < 1) return;
      const c = "string" == typeof i.detailsId ? i.detailsId : (null == (e = i.detailsId) ? void 0 : e.value) || "",
        l = {
          type: i.type,
          userId: s.store.state.userId,
          visitOrShareType: i.visitOrShareType,
          visitorId: s.store.state.showUserInfo.uuid,
          detailsId: c,
          duration: u,
          source: r()
        };
      try {
        o.add(a), await t.saveVisitorInfo(l), console.log(`[访客时长] 上报成功: ${u}秒, visitOrShareType: ${i.visitOrShareType}, detailsId: ${c}`)
      } catch (e) {
        console.error("[访客时长] 上报失败", e), o.delete(a)
      }
    };
  return e.onShow((() => {
    n.value = Date.now()
  })), e.onHide((() => {
    a()
  })), e.onUnmounted((() => {
    a();
    const e = d();
    o.delete(e), console.log(`[访客时长] 清除上报记录: ${e}`)
  })), {
    startTime: n
  }
};