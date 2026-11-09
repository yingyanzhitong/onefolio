var e = require("../../config");
Component({
  properties: {
    isFixed: {
      type: Boolean,
      value: !0
    },
    isLeftArrowActive: {
      type: Boolean,
      value: !0
    },
    showArrow: {
      type: Boolean,
      value: !0
    },
    showCancel: {
      type: Boolean,
      value: !0
    },
    showConfirm: {
      type: Boolean,
      value: !0
    },
    showBtn: {
      type: Boolean,
      value: !0
    }
  },
  data: {},
  methods: {
    confirm: function() {
      this.triggerEvent("customConfirm")
    },
    cancel: function() {
      this.triggerEvent("cancel")
    },
    back: function() {
      this.triggerEvent("back")
    },
    forward: function() {
      this.triggerEvent("forward")
    },
    goToAgreeMent: function() {
      wx.navigateTo({
        url: "plugin-private://".concat(e.pluginAppId, "/pages/agreement/agreement")
      })
    }
  }
});