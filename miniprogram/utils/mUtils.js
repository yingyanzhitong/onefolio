var e = require("../common/vendor.js"),
  t = require("./constant.js");

function o(e) {
  return e < 10 ? `0${e}` : String(e)
}
exports.arrToTwoArr = function(e, t) {
  let o = 0;
  const n = [];
  for (; o < e.length;) n.push(e.slice(o, o += t));
  return n
}, exports.getDate = function() {
  const e = new Date;
  return `${e.getFullYear()}-${o(e.getMonth()+1)}-${o(e.getDate())}`
}, exports.getImageInfo = function(t, o) {
  let n, r = !1;
  const s = new Promise(((s, i) => {
    const a = t.split("?")[0],
      c = a + "?imageInfo";
    n = e.index.request({
      url: c,
      method: "GET",
      success: e => {
        if (r) console.log(`[getImageInfo] 请求已被中止，忽略响应: ${t}`);
        else if (200 === e.statusCode && e.data) {
          const n = e.data;
          s({
            width: parseInt(n.width, 10) || 0,
            height: parseInt(n.height, 10) || 0,
            path: a + o,
            originSrc: t,
            format: n.format,
            size: parseInt(n.size, 10) || 0
          })
        } else i(new Error(`获取图片信息失败: ${e.statusCode}`))
      },
      fail: e => {
        r ? console.log(`[getImageInfo] 请求已被中止，忽略错误: ${t}`) : i(e)
      }
    })
  }));
  return s.abort = () => {
    r = !0, n && "function" == typeof n.abort && n.abort(), console.log(`[getImageInfo] 中止请求: ${t}`)
  }, s
}, exports.isMobile = function(e) {
  return /^1(3\d|4[5-9]|5[0-35-9]|6[567]|7[0-8]|8\d|9[0-35-9])\d{8}$/.test(e)
}, exports.jumpPage = function(o, n, r = {}) {
  const s = t.moduleLinkMap[n][o] || "";
  let i = s.path + "?";
  Object.keys(r).forEach((e => {
    i += `${e}=${r[e]}&`
  })), s.isTab, e.index.navigateTo({
    url: i
  })
}, exports.toMap = function(t, o) {
  const n = JSON.stringify({
    latitude: t,
    longitude: o
  });
  e.index.navigateTo({
    url: "plugin://chooseLocation/index?key=YMABZ-75ICJ-RFZFZ-DX2JI-4XHP3-JNBS5&referer=图秀&location=" + n
  })
};