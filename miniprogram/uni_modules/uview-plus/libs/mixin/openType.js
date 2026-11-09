var t = {
  props: {
    openType: String
  },
  methods: {
    onGetUserInfo(t) {
      this.$emit("getuserinfo", t.detail)
    },
    onContact(t) {
      this.$emit("contact", t.detail)
    },
    onGetPhoneNumber(t) {
      this.$emit("getphonenumber", t.detail)
    },
    onError(t) {
      this.$emit("error", t.detail)
    },
    onLaunchApp(t) {
      this.$emit("launchapp", t.detail)
    },
    onOpenSetting(t) {
      this.$emit("opensetting", t.detail)
    }
  }
};
exports.openType = t;