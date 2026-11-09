var e = require("../../libs/config/props.js"),
  o = {
    props: {
      loadingText: {
        type: [String, Number],
        default: e.defprops.loadingPage.loadingText
      },
      image: {
        type: String,
        default: e.defprops.loadingPage.image
      },
      loadingMode: {
        type: String,
        default: e.defprops.loadingPage.loadingMode
      },
      loading: {
        type: Boolean,
        default: e.defprops.loadingPage.loading
      },
      bgColor: {
        type: String,
        default: e.defprops.loadingPage.bgColor
      },
      color: {
        type: String,
        default: e.defprops.loadingPage.color
      },
      fontSize: {
        type: [String, Number],
        default: e.defprops.loadingPage.fontSize
      },
      iconSize: {
        type: [String, Number],
        default: e.defprops.loadingPage.fontSize
      },
      loadingColor: {
        type: String,
        default: e.defprops.loadingPage.loadingColor
      }
    }
  };
exports.props = o;