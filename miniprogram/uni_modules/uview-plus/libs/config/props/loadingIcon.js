var o = require("../config.js");
const {
  color: i
} = o.config;
var t = {
  loadingIcon: {
    show: !0,
    color: i["u-tips-color"],
    textColor: i["u-tips-color"],
    vertical: !1,
    mode: "spinner",
    size: 24,
    textSize: 15,
    text: "",
    timingFunction: "ease-in-out",
    duration: 1200,
    inactiveColor: ""
  }
};
exports.LoadingIcon = t;