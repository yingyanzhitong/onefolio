var r = require("./request.js"),
  t = require("../utils/constant.js");
const o = {
    0: "访问",
    1: "分享",
    2: "访问"
  },
  e = {
    0: "主页",
    1: "作品列表",
    2: "作品详情",
    3: "关于页",
    4: "套餐详情"
  },
  n = {
    1: "作品",
    2: "套餐"
  };

function i(o, e) {
  try {
    (function(o) {
      return r.request.post(t.HOST + "/errorLog/add", o, {
        reportError: !1
      })
    })({
      type: "visitorRecord",
      content: `[${(new Date).toLocaleString()}] ${o}: ${JSON.stringify(e)}`
    }).catch((() => {}))
  } catch {}
}
exports.reportLikeDataToErrorLog = function(r) {
  i(function(r) {
    return `${2===r.optType?"取消点赞":"点赞"}${n[r.type]||"未知目标"}`
  }(r), r)
}, exports.reportVisitorDataToErrorLog = function(r) {
  i(function(r) {
    const t = o[r.type] || "未知行为",
      n = e[r.visitOrShareType];
    return n ? `访客${t}-${n}` : `访客${t}`
  }(r), r)
};