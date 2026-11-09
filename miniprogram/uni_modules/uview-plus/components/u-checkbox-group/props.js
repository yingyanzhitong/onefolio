var e = require("../../libs/config/props.js"),
  o = {
    props: {
      name: {
        type: String,
        default: e.defprops.checkboxGroup.name
      },
      modelValue: {
        type: Array,
        default: e.defprops.checkboxGroup.value
      },
      shape: {
        type: String,
        default: e.defprops.checkboxGroup.shape
      },
      disabled: {
        type: Boolean,
        default: e.defprops.checkboxGroup.disabled
      },
      activeColor: {
        type: String,
        default: e.defprops.checkboxGroup.activeColor
      },
      inactiveColor: {
        type: String,
        default: e.defprops.checkboxGroup.inactiveColor
      },
      size: {
        type: [String, Number],
        default: e.defprops.checkboxGroup.size
      },
      placement: {
        type: String,
        default: e.defprops.checkboxGroup.placement
      },
      labelSize: {
        type: [String, Number],
        default: e.defprops.checkboxGroup.labelSize
      },
      labelColor: {
        type: [String],
        default: e.defprops.checkboxGroup.labelColor
      },
      labelDisabled: {
        type: Boolean,
        default: e.defprops.checkboxGroup.labelDisabled
      },
      iconColor: {
        type: String,
        default: e.defprops.checkboxGroup.iconColor
      },
      iconSize: {
        type: [String, Number],
        default: e.defprops.checkboxGroup.iconSize
      },
      iconPlacement: {
        type: String,
        default: e.defprops.checkboxGroup.iconPlacement
      },
      borderBottom: {
        type: Boolean,
        default: e.defprops.checkboxGroup.borderBottom
      }
    }
  };
exports.props = o;