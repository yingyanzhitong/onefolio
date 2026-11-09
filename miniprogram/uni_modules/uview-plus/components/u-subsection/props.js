var e = require("../../libs/config/props.js"),
  t = {
    props: {
      list: {
        type: Array,
        default: e.defprops.subsection.list
      },
      current: {
        type: [String, Number],
        default: e.defprops.subsection.current
      },
      activeColor: {
        type: String,
        default: e.defprops.subsection.activeColor
      },
      inactiveColor: {
        type: String,
        default: e.defprops.subsection.inactiveColor
      },
      mode: {
        type: String,
        default: e.defprops.subsection.mode
      },
      fontSize: {
        type: [String, Number],
        default: e.defprops.subsection.fontSize
      },
      bold: {
        type: Boolean,
        default: e.defprops.subsection.bold
      },
      bgColor: {
        type: String,
        default: e.defprops.subsection.bgColor
      },
      keyName: {
        type: String,
        default: e.defprops.subsection.keyName
      }
    }
  };
exports.props = t;