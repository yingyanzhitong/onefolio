var t = require("../../../../common/vendor.js");
const e = {
  props: {
    visible: Boolean,
    color: {
      type: String,
      default: "#303133"
    },
    placement: {
      type: String,
      default: "top"
    },
    content: {
      type: String,
      default: ""
    },
    show: {
      type: Boolean,
      default: !1
    },
    tShow: {
      type: Boolean,
      default: !1
    },
    tip: {
      type: Boolean,
      default: !1
    }
  },
  data() {
    return {
      isShow: this.visible,
      title: "Hello",
      arrowLeft: 0,
      query: null,
      style: {},
      arrowStyle: {}
    }
  },
  onLoad() {},
  watch: {
    isShow: {
      handler(t) {
        this.$emit("update:visible", t)
      },
      immediate: !0
    },
    tShow: {
      handler(t) {
        t || (this.isShow = !1)
      },
      immediate: !0
    },
    visible: {
      handler(t) {
        t && this.$nextTick((() => {
          this.getPosition()
        })), this.isShow = t
      },
      immediate: !0
    }
  },
  mounted() {
    this.getPosition()
  },
  methods: {
    close() {
      this.isShow = !1
    },
    fixedWrap() {
      this.isShow = !1
    },
    async handleClick() {
      if (this.isShow) return this.isShow = !1;
      await this.getPosition(), this.isShow = !0, this.$emit("changShow")
    },
    getPosition() {
      return new Promise((e => {
        t.index.createSelectorQuery().in(this).selectAll(".zb_tooltip_content,.zb_tooltip__popper").boundingClientRect((async t => {
          let {
            left: o,
            bottom: i,
            right: p,
            top: h,
            width: s,
            height: a
          } = t[0], r = t[1], l = {}, n = {};
          switch (this.placement) {
            case "top":
              r.width > s ? l.left = `-${(r.width-s)/2}px` : l.left = Math.abs(r.width - s) / 2 + "px", l.bottom = `${a+8}px`, n.left = r.width / 2 - 6 + "px";
              break;
            case "top-start":
              l.left = "0px", l.bottom = `${a+8}px`;
              break;
            case "top-end":
              l.right = "0px", l.bottom = `${a+8}px`, n.right = "8px";
              break;
            case "bottom":
              r.width > s ? l.left = `-${(r.width-s)/2}px` : l.left = Math.abs(r.width - s) / 2 + "px", l.top = `${a+8}px`, n.left = r.width / 2 - 6 + "px";
              break;
            case "bottom-start":
              l.left = "0px", l.top = `${a+8}px`, n.left = "8px";
              break;
            case "bottom-end":
              l.right = "0px", l.top = `${a+8}px`, n.right = "8px";
              break;
            case "right":
              l.left = `${s+8}px`, r.height > a ? l.top = `-${(r.height-a)/2}px` : l.top = `${Math.abs((r.height-a)/2)}px`, n.top = r.height / 2 - 6 + "px";
              break;
            case "right-start":
              l.left = `${s+8}px`, l.top = "0px", n.top = "8px";
              break;
            case "right-end":
              l.left = `${s+8}px`, l.bottom = "0px", n.bottom = "8px";
              break;
            case "left":
              l.right = `${s+8}px`, r.height > a ? l.top = `-${(r.height-a)/2}px` : l.top = `${Math.abs((r.height-a)/2)}px`, n.top = r.height / 2 - 6 + "px";
              break;
            case "left-start":
              l.right = `${s+8}px`, l.top = "0px", n.top = "8px";
              break;
            case "left-end":
              l.right = `${s+8}px`, l.bottom = "0px", n.bottom = "8px"
          }
          this.style = l, this.arrowStyle = n, e()
        })).exec()
      }))
    }
  }
};
var o = t._export_sfc(e, [
  ["render", function(e, o, i, p, h, s) {
    return {
      a: t.t(i.content),
      b: t.s(h.arrowStyle),
      c: t.n({
        zb_popper__up: 0 === i.placement.indexOf("bottom"),
        zb_popper__arrow: 0 === i.placement.indexOf("top"),
        zb_popper__right: 0 === i.placement.indexOf("right"),
        zb_popper__left: 0 === i.placement.indexOf("left")
      }),
      d: t.o((() => {})),
      e: t.s(h.style),
      f: t.s({
        visibility: h.isShow ? "visible" : "hidden",
        color: "white" === i.color ? "" : "#fff",
        lineHeight: i.tip && "30rpx",
        boxShadow: "white" === i.color ? "0 3px 6px -4px #0000001f, 0 6px 16px #00000014, 0 9px 28px 8px #0000000d" : ""
      }),
      g: t.o(((...t) => s.handleClick && s.handleClick(...t))),
      h: i.color
    }
  }],
  ["__scopeId", "data-v-40b94032"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/uni_modules/zb-tooltip/components/zb-tooltip/zb-tooltip.vue"]
]);
wx.createComponent(o);