var e = require("../../@babel/runtime/helpers/defineProperty");
Page({
  data: {
    name: "",
    authList: [],
    thirdAuthList: []
  },
  onLoad: function(e) {
    this.setData({
      name: "有赞",
      authList: [{
        name: "账号管理权限",
        checked: !0,
        ext: "进行账号管理"
      }, {
        name: "账号管理权限",
        checked: !0,
        ext: "进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理"
      }],
      thirdAuthList: [{
        name: "账号管理权限",
        ext: "进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理"
      }, {
        name: "账号管理权限",
        ext: "进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理"
      }, {
        name: "账号管理权限",
        ext: "进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理进行账号管理"
      }]
    })
  },
  changeCheck: function(t) {
    var a = t.mark.index,
      i = this.data.authList[a].checked;
    this.setData(e({}, "authList[".concat(a, "].checked"), !i))
  },
  onConfirm: function() {
    wx.navigateTo({
      url: "../authorize-result/authorize-result"
    })
  }
});