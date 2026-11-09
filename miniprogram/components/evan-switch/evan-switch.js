var e = require("../../common/vendor.js");
const t = {
  name: "EvanSwitch",
  props: {
    modelValue: {
      type: [String, Number, Boolean],
      default: !1
    },
    activeColor: {
      type: String,
      default: "#108ee9"
    },
    inactiveColor: {
      type: String,
      default: "#fff"
    },
    size: {
      type: Number,
      default: 30
    },
    disabled: {
      type: Boolean,
      default: !1
    },
    activeValue: {
      type: [String, Number, Boolean],
      default: !0
    },
    inactiveValue: {
      type: [String, Number, Boolean],
      default: !1
    },
    beforeChange: {
      type: Function,
      default: null
    },
    extraData: null,
    contextLevel: {
      type: Number,
      default: 1
    }
  },
  computed: {
    switchHeight() {
      return this.size + "px"
    }
  },
  watch: {
    modelValue: {
      immediate: !0,
      handler(e) {
        this.currentValue = e
      }
    }
  },
  data: () => ({
    currentValue: !1
  }),
  methods: {
    toggle() {
      if (!this.disabled)
        if (this.beforeChange && "function" == typeof this.beforeChange) {
          let e = this;
          for (let t = 0; t < this.contextLevel; t++) e = e.$options.parent;
          const t = this.beforeChange(this.currentValue === this.activeValue ? this.inactiveValue : this.activeValue, this.extraData, e);
          "object" == typeof t ? t.then((() => {
            this.toggleValue()
          })).catch((() => {})) : "boolean" == typeof t && t && this.toggleValue()
        } else this.toggleValue()
    },
    toggleValue() {
      this.currentValue = this.currentValue === this.activeValue ? this.inactiveValue : this.activeValue, this.$emit("update:modelValue", this.currentValue), this.$emit("change", this.currentValue)
    }
  }
};
var a = e._export_sfc(t, [
  ["render", function(t, a, i, l, o, n) {
    return {
      a: i.size + "px",
      b: i.size + "px",
      c: o.currentValue === i.activeValue ? `translateX(${i.size}px)` : "translateX(0)",
      d: e.o(((...e) => n.toggle && n.toggle(...e))),
      e: i.disabled ? 1 : "",
      f: 2 * i.size + "px",
      g: n.switchHeight,
      h: i.size + "px",
      i: o.currentValue === i.activeValue ? i.activeColor : i.inactiveColor
    }
  }],
  ["__scopeId", "data-v-13393d17"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/evan-switch/evan-switch.vue"]
]);
wx.createComponent(a);