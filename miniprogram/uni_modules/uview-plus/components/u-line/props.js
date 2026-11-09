var e = require("../../../../common/vendor.js"),
  i = {
    props: {
      color: {
        type: String,
        default: e.index.$u.props.line.color
      },
      length: {
        type: [String, Number],
        default: e.index.$u.props.line.length
      },
      direction: {
        type: String,
        default: e.index.$u.props.line.direction
      },
      hairline: {
        type: Boolean,
        default: e.index.$u.props.line.hairline
      },
      margin: {
        type: [String, Number],
        default: e.index.$u.props.line.margin
      },
      dashed: {
        type: Boolean,
        default: e.index.$u.props.line.dashed
      }
    }
  };
exports.props = i;