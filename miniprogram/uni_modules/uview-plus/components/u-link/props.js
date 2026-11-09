var e = require("../../../../common/vendor.js"),
  n = {
    props: {
      color: {
        type: String,
        default: e.index.$u.props.link.color
      },
      fontSize: {
        type: [String, Number],
        default: e.index.$u.props.link.fontSize
      },
      underLine: {
        type: Boolean,
        default: e.index.$u.props.link.underLine
      },
      href: {
        type: String,
        default: e.index.$u.props.link.href
      },
      mpTips: {
        type: String,
        default: e.index.$u.props.link.mpTips
      },
      lineColor: {
        type: String,
        default: e.index.$u.props.link.lineColor
      },
      text: {
        type: String,
        default: e.index.$u.props.link.text
      }
    }
  };
exports.props = n;