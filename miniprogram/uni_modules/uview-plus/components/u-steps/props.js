var e = require("../../libs/config/props.js"),
  t = {
    props: {
      direction: {
        type: String,
        default: e.defprops.steps.direction
      },
      current: {
        type: [String, Number],
        default: e.defprops.steps.current
      },
      activeColor: {
        type: String,
        default: e.defprops.steps.activeColor
      },
      inactiveColor: {
        type: String,
        default: e.defprops.steps.inactiveColor
      },
      activeIcon: {
        type: String,
        default: e.defprops.steps.activeIcon
      },
      inactiveIcon: {
        type: String,
        default: e.defprops.steps.inactiveIcon
      },
      dot: {
        type: Boolean,
        default: e.defprops.steps.dot
      }
    }
  };
exports.props = t;