var i = require("../../common/vendor.js");
const e = i.defineComponent({
  props: {
    imgUrl: String,
    clipWidth: Number,
    clipHeight: Number
  },
  setup: e => ({
    baseScale: i.ref(1),
    imgPath: i.ref(""),
    imgWidth: i.ref(0),
    imgHeight: i.ref(0),
    x: i.ref(0),
    y: i.ref(0),
    left: i.ref(0),
    top: i.ref(0),
    scale: i.ref(1),
    isRender: i.ref(!0)
  }),
  mounted() {
    i.nextTick((() => {
      this.$watch("imgUrl", this._init, {
        immediate: !0
      })
    }))
  },
  methods: {
    _init() {
      if (!this.imgUrl) return;
      const {
        screenWidth: e
      } = i.index.getSystemInfoSync(), t = e / 750, s = this;
      i.index.getImageInfo({
        src: this.imgUrl,
        success: ({
          width: i,
          height: e,
          path: h
        }) => {
          const a = s.clipWidth * t,
            c = s.clipHeight * t,
            n = Math.max(a / i, c / e),
            r = i * n,
            l = e * n;
          this.imgPath = h, this.imgWidth = 2 * r, this.imgHeight = 2 * l, console.log(this.imgWidth, this.imgHeight, 44444), this.baseScale = n, this.left = this.x = (a - r) / 2, this.top = this.y = (c - l) / 2
        }
      })
    },
    _onChange(i) {
      this.left = i.detail.x, this.top = i.detail.y
    },
    _onScale(i) {
      this.left = 2 * i.detail.x, this.top = 2 * i.detail.y, this.scale = i.detail.scale
    },
    async clip() {
      const i = this.scale * this.baseScale;
      await this.imageClip("img_clip_canvas", this.imgPath, {
        x: -1 * this.left,
        y: -1 * this.top,
        scale: i,
        width: this.clipWidth,
        height: this.clipHeight
      }, this)
    },
    imageClip: async (e, t, s, h) => new Promise(((a, c) => {
      let n = (s = Object.assign({
          left: 0,
          top: 0,
          scale: 1,
          width: 0,
          height: 0
        }, s)).x,
        r = s.y,
        l = s.width / s.scale,
        g = s.height / s.scale;
      const o = i.index.createCanvasContext(e, h);
      o.drawImage(t, n, r, l, g, 0, 0, s.width, s.height), o.draw(!1, (i => {
        a(1)
      }))
    })),
    saveCanvasToTemp(e = {}) {
      const t = this;
      return new Promise(((s, h) => {
        i.index.canvasToTempFilePath({
          ...e,
          canvasId: "img_clip_canvas",
          success: s,
          fail: h,
          complete: () => {
            t.isRender = !1
          }
        }, this)
      }))
    },
    async getImageUrl() {
      return await this.clip(), this.saveCanvasToTemp()
    }
  }
});
var t = i._export_sfc(e, [
  ["render", function(e, t, s, h, a, c) {
    return i.e({
      a: e.imgUrl,
      b: `${e.imgHeight}rpx`,
      c: `${e.imgWidth}rpx`,
      d: `${e.imgHeight}rpx`,
      e: `${e.imgWidth}rpx`,
      f: e.x,
      g: e.y,
      h: i.o(((...i) => e._onChange && e._onChange(...i))),
      i: i.o(((...i) => e._onScale && e._onScale(...i))),
      j: `${e.clipHeight}rpx`,
      k: `${e.clipWidth}rpx`,
      l: e.isRender
    }, e.isRender ? {
      m: `${e.clipHeight}rpx`,
      n: `${e.clipWidth}rpx`,
      o: `${e.clipHeight}rpx`,
      p: `${e.clipWidth}rpx`,
      q: -1
    } : {}, {
      r: `${e.clipHeight}rpx`,
      s: `${e.clipWidth}rpx`
    })
  }],
  ["__scopeId", "data-v-b91d6dba"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/crop/index.vue"]
]);
wx.createComponent(t);