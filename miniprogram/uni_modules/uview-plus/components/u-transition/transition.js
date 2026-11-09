var t = require("../../../../common/vendor.js");
const e = t => ({
  enter: `u-${t}-enter u-${t}-enter-active`,
  "enter-to": `u-${t}-enter-to u-${t}-enter-active`,
  leave: `u-${t}-leave u-${t}-leave-active`,
  "leave-to": `u-${t}-leave-to u-${t}-leave-active`
});
var i = {
  methods: {
    clickHandler() {
      this.$emit("click")
    },
    async vueEnter() {
      const i = e(this.mode);
      this.status = "enter", this.$emit("beforeEnter"), this.inited = !0, this.display = !0, this.classes = i.enter, await t.nextTick(), this.$emit("enter"), this.transitionEnded = !1, this.$emit("afterEnter"), this.classes = i["enter-to"]
    },
    async vueLeave() {
      if (!this.display) return;
      const i = e(this.mode);
      this.status = "leave", this.$emit("beforeLeave"), this.classes = i.leave, await t.nextTick(), this.transitionEnded = !1, this.$emit("leave"), setTimeout(this.onTransitionEnd, this.duration), this.classes = i["leave-to"]
    },
    onTransitionEnd() {
      this.transitionEnded || (this.transitionEnded = !0, this.$emit("leave" === this.status ? "afterLeave" : "afterEnter"), !this.show && this.display && (this.display = !1, this.inited = !1))
    }
  }
};
exports.transition = i;