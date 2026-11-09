var e = require("../../libs/config/props.js"),
  o = {
    props: {
      show: {
        type: Boolean,
        default: e.defprops.modal.show
      },
      title: {
        type: [String],
        default: e.defprops.modal.title
      },
      content: {
        type: String,
        default: e.defprops.modal.content
      },
      confirmText: {
        type: String,
        default: e.defprops.modal.confirmText
      },
      cancelText: {
        type: String,
        default: e.defprops.modal.cancelText
      },
      showConfirmButton: {
        type: Boolean,
        default: e.defprops.modal.showConfirmButton
      },
      showCancelButton: {
        type: Boolean,
        default: e.defprops.modal.showCancelButton
      },
      confirmColor: {
        type: String,
        default: e.defprops.modal.confirmColor
      },
      cancelColor: {
        type: String,
        default: e.defprops.modal.cancelColor
      },
      buttonReverse: {
        type: Boolean,
        default: e.defprops.modal.buttonReverse
      },
      zoom: {
        type: Boolean,
        default: e.defprops.modal.zoom
      },
      asyncClose: {
        type: Boolean,
        default: e.defprops.modal.asyncClose
      },
      closeOnClickOverlay: {
        type: Boolean,
        default: e.defprops.modal.closeOnClickOverlay
      },
      negativeTop: {
        type: [String, Number],
        default: e.defprops.modal.negativeTop
      },
      width: {
        type: [String, Number],
        default: e.defprops.modal.width
      },
      confirmButtonShape: {
        type: String,
        default: e.defprops.modal.confirmButtonShape
      }
    }
  };
exports.props = o;