var t = require("../../@babel/runtime/helpers/regeneratorRuntime"),
  e = require("../../@babel/runtime/helpers/asyncToGenerator"),
  o = require("../../callFunction");
Page({
  data: {
    avatarTo: "",
    avatarFrom: "",
    fromName: "",
    toName: "",
    authorizeList: [],
    existAuthorizeList: []
  },
  onLoad: function() {
    var n = this;
    return e(t().mark((function e() {
      return t().wrap((function(t) {
        for (;;) switch (t.prev = t.next) {
          case 0:
            return t.next = 1, (0, o.callAuthorizeFunction)("GetMatchComponentInfo", {
              component_biz_uin: 3897325361,
              biz_uin: 3837125156
            });
          case 1:
            n.setData({
              avatarFrom: "https://imgessl.kugou.com/stdmusic/20160907/20160907190357712844.jpg",
              avatarTo: "https://imgessl.kugou.com/stdmusic/20160907/20160907190357712844.jpg",
              fromName: "oyhhjkhjkhkjgkjgjgj",
              toName: "有赞",
              authorizeList: [{
                content: "云开发管理权限"
              }, {
                content: "云开发管理权限"
              }],
              existAuthorizeList: [{
                content: "好物圈权限"
              }]
            });
          case 2:
          case "end":
            return t.stop()
        }
      }), e)
    })))()
  },
  onReady: function() {},
  onShow: function() {},
  onHide: function() {},
  onUnload: function() {},
  onPullDownRefresh: function() {},
  onReachBottom: function() {},
  onShareAppMessage: function() {},
  goToUpdateAuthorize: function() {
    wx.navigateTo({
      url: "../update-authorize/update-authorize"
    })
  }
});