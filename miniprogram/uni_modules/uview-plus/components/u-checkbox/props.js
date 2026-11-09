var e = require("../../libs/config/props.js"),
  o = {
    props: {
      name: {
        type: [String, Number, Boolean],
        default: e.defprops.checkbox.name
      },
      shape: {
        type: String,
        default: e.defprops.checkbox.shape
      },
      size: {
        type: [String, Number],
        default: e.defprops.checkbox.size
      },
      checked: {
        type: Boolean,
        default: e.defprops.checkbox.checked
      },
      disabled: {
        type: [String, Boolean],
        default: e.defprops.checkbox.disabled
      },
      activeColor: {
        type: String,
        default: e.defprops.checkbox.activeColor
      },
      inactiveColor: {
        type: String,
        default: e.defprops.checkbox.inactiveColor
      },
      iconSize: {
        type: [String, Number],
        default: e.defprops.checkbox.iconSize
      },
      iconColor: {
        type: String,
        default: e.defprops.checkbox.iconColor
      },
      label: {
        type: [String, Number],
        default: e.defprops.checkbox.label
      },
      labelSize: {
        type: [String, Number],
        default: e.defprops.checkbox.labelSize
      },
      labelColor: {
        type: String,
        default: e.defprops.checkbox.labelColor
      },
      labelDisabled: {
        type: [String, Boolean],
        default: e.defprops.checkbox.labelDisabled
      }
    }
  };
exports.props = o;