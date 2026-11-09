var e = require("../../libs/config/props.js"),
  t = {
    props: {
      title: {
        type: [String, Number],
        default: e.defprops.stepsItem.title
      },
      desc: {
        type: [String, Number],
        default: e.defprops.stepsItem.desc
      },
      iconSize: {
        type: [String, Number],
        default: e.defprops.stepsItem.iconSize
      },
      error: {
        type: Boolean,
        default: e.defprops.stepsItem.error
      }
    }
  };
exports.props = t;