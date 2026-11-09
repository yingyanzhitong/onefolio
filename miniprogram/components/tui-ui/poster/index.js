var t = require("../../../common/vendor.js");
const e = `poster_${Math.ceil(1e6*Math.random()).toString(36)}`,
  s = {
    name: "tui-poster",
    emits: ["ready"],
    props: {
      width: {
        type: [Number, String],
        default: 800
      },
      height: {
        type: [Number, String],
        default: 1200
      },
      pixel: {
        type: [Number, String],
        default: 3
      }
    },
    watch: {
      width(t) {
        this.cv_width = this.getPX(this.width)
      },
      height(t) {
        this.cv_height = this.getPX(this.height)
      }
    },
    data: () => ({
      posterId: e,
      cv_width: 400,
      cv_height: 600
    }),
    created() {
      this.cv_width = this.getPX(this.width), this.cv_height = this.getPX(this.height), this.ctx = null
    },
    mounted() {
      this.$nextTick((() => {
        setTimeout((() => {
          this.ctx = t.index.createCanvasContext(this.posterId, this), this.$emit("ready", {})
        }), 50)
      }))
    },
    methods: {
      toast(e) {
        t.index.showToast({
          title: e,
          icon: "none"
        })
      },
      getPX(e) {
        return t.index.upx2px(Number(e) * Number(this.pixel))
      },
      getTextWidth(t, e, s) {
        let i = 0;
        return i = t.measureText(e).width, i
      },
      getWrapText(t, e, s, i, o, r = 2) {
        let h = [];
        if (s > i) {
          let s = "",
            a = 1,
            l = t.split("");
          for (let t = 0, n = l.length; t < n; t++)
            if (s += l[t], this.getTextWidth(o, s, e) >= i) {
              if (a === r && -1 !== r) {
                t !== l.length - 1 && (s = s.substring(0, s.length - 1) + "..."), h.push(s);
                break
              }
              h.push(s), s = "", a++
            } else t === l.length - 1 && h.push(s)
        } else h.push(t);
        return h
      },
      startDrawText(t, e) {
        let s = e.style || {},
          {
            left: i,
            top: o,
            fontSize: r,
            color: h,
            baseLine: a = "normal",
            textAlign: l = "left",
            frontSize: n,
            spacing: g,
            opacity: d = 1,
            lineThrough: c = !1,
            width: p = 600,
            rows: P = 1,
            lineHeight: u = 0,
            fontWeight: f = "normal",
            fontStyle: m = "normal",
            fontFamily: w = "sans-serif"
          } = s;
        t.save(), t.beginPath(), t.font = m + " " + f + " " + this.getPX(r) + "px " + w, t.setGlobalAlpha(d), t.setFillStyle(h), t.setTextBaseline(a), t.setTextAlign(l);
        let x = this.getTextWidth(t, e.text, r);
        p = this.getPX(p);
        let X = this.getWrapText(e.text, r, x, p, t, P);
        if (e.frontText ? (t.setFontSize(this.getPX(n)), i = this.getTextWidth(t, e.frontText, n) + this.getPX(i + g), t.setFontSize(this.getPX(r))) : i = this.getPX(i), X.forEach(((e, s) => {
            t.fillText(e, i, this.getPX(o + (u || r) * s))
          })), t.restore(), c) {
          let e = o;
          switch (a) {
            case "top":
              e += r / 2 + 4;
              break;
            case "middle":
              break;
            case "bottom":
              e -= r / 2 + 4;
              break;
            default:
              e -= r / 2 - 3
          }
          t.save(), t.moveTo(i, this.getPX(e)), t.lineTo(i + x + 2, this.getPX(e)), t.setStrokeStyle(h), t.stroke(), t.restore()
        }
      },
      drawRadiusRect(t, e) {
        let {
          left: s,
          top: i,
          width: o,
          height: r,
          borderRadius: h
        } = e, a = this.getPX(h / 2);
        s = this.getPX(s), i = this.getPX(i), o = this.getPX(o), r = this.getPX(r), t.beginPath(), t.arc(s + a, i + a, a, Math.PI, 1.5 * Math.PI), t.moveTo(s + a, i), t.lineTo(s + o - a, i), t.lineTo(s + o, i + a), t.arc(s + o - a, i + a, a, 1.5 * Math.PI, 2 * Math.PI), t.lineTo(s + o, i + r - a), t.lineTo(s + o - a, i + r), t.arc(s + o - a, i + r - a, a, 0, .5 * Math.PI), t.lineTo(s + a, i + r), t.lineTo(s, i + r - a), t.arc(s + a, i + r - a, a, .5 * Math.PI, Math.PI), t.lineTo(s, i + a), t.lineTo(s + a, i)
      },
      startDrawImage(t, e) {
        let s = e.style || {},
          {
            left: i,
            top: o,
            width: r,
            height: h,
            borderRadius: a = 0,
            borderWidth: l = 0,
            borderColor: n
          } = s;
        t.save(), a > 0 && (this.drawRadiusRect(t, s), t.strokeStyle = "rgba(0,0,0,0)", t.stroke(), t.clip());
        const g = this.getPX(r),
          d = this.getPX(h);
        if ("string" == typeof e.src) t.drawImage(e.src, this.getPX(i), this.getPX(o), g, d);
        else {
          const {
            path: s,
            width: r,
            height: h
          } = e.src, a = g / d;
          let l, n, c, p;
          r / h > a ? (p = h, c = h * a, l = (r - c) / 2, n = 0) : (c = r, p = r / a, l = 0, n = (h - p) / 2), t.drawImage(s, l, n, c, p, this.getPX(i), this.getPX(o), g, d)
        }
        l && l > 0 && (t.setStrokeStyle(n), t.setLineWidth(this.getPX(l)), t.stroke()), t.restore()
      },
      startDrawRect(t, e) {
        let s = e.style || {},
          {
            width: i,
            height: o,
            left: r,
            top: h,
            borderWidth: a,
            backgroundColor: l,
            gradientColor: n,
            gradientType: g = 1,
            borderColor: d,
            borderRadius: c = 0,
            opacity: p = 1,
            shadow: P
          } = s;
        if (l) {
          if (t.save(), t.setGlobalAlpha(p), n) {
            let e = null;
            e = 1 == g ? t.createLinearGradient(0, 0, this.getPX(i), this.getPX(o)) : t.createLinearGradient(0, this.getPX(i), this.getPX(o), 0), e.addColorStop(0, l), e.addColorStop(1, n), t.setFillStyle(e)
          } else t.setFillStyle(l);
          if (P) {
            const {
              offsetX: e,
              offsetY: s,
              blur: i,
              color: o
            } = P;
            t.shadowOffsetX = this.getPX(e), t.shadowOffsetY = this.getPX(s), t.shadowBlur = i, t.shadowColor = o
          }
          c > 0 ? (this.drawRadiusRect(t, s), t.fill()) : t.fillRect(this.getPX(r), this.getPX(h), this.getPX(i), this.getPX(o)), t.restore()
        }
        a && (t.save(), t.setGlobalAlpha(p), t.setStrokeStyle(d), t.setLineWidth(this.getPX(a)), c > 0 ? (this.drawRadiusRect(t, s), t.stroke()) : t.strokeRect(this.getPX(r), this.getPX(h), this.getPX(i), this.getPX(o)), t.restore())
      },
      startDrawLine(t, e) {
        let s = e.style,
          {
            left: i,
            top: o,
            endLeft: r,
            endTop: h,
            color: a,
            width: l = 1
          } = s;
        t.save(), t.beginPath(), t.setStrokeStyle(a), t.setLineWidth(this.getPX(l)), t.moveTo(this.getPX(i), this.getPX(o)), t.lineTo(this.getPX(r), this.getPX(h)), t.stroke(), t.closePath(), t.restore()
      },
      judgeIosPermissionPhotoLibrary() {},
      requestAndroidPermission(t) {},
      gotoAppPermissionSetting(t) {},
      judgePermissionPhotoLibrary: async function(e) {
        t.index.authorize({
          scope: "scope.writePhotosAlbum",
          success() {
            e && e(!0)
          },
          fail() {
            t.index.showModal({
              title: "提示",
              content: "您还没有开启相册权限，是否立即开启？",
              showCancel: !0,
              success: t => {
                t.confirm && wx.openSetting({
                  success(t) {}
                })
              }
            })
          }
        })
      },
      imgDownload: e => new Promise(((s, i) => {
        e.startsWith("http://tmp") ? t.index.getImageInfo({
          src: e,
          success: t => {
            s(t)
          },
          fail: t => {
            i(!1)
          }
        }) : t.index.downloadFile({
          url: e,
          success: e => {
            t.index.getImageInfo({
              src: e.tempFilePath,
              success: t => {
                s(t)
              },
              fail: t => {
                i(!1)
              }
            })
          },
          fail: t => {
            i(!1)
          }
        })
      })),
      base64ToImg(t) {
        const e = `poster_${Math.ceil(1e6*Math.random()).toString(36)}`;
        return new Promise(((s, i) => {
          const [, o, r] = /data:image\/(\w+);base64,(.*)/.exec(t) || [];
          let h = wx.base64ToArrayBuffer(r);
          const a = `${wx.env.USER_DATA_PATH}/${e}.${o}`;
          wx.getFileSystemManager().writeFile({
            filePath: a,
            data: h,
            encoding: "binary",
            success() {
              s(a)
            },
            fail() {
              i(!1)
            }
          })
        }))
      },
      startDraw(e, s) {
        let i = this.ctx;
        if (i) {
          i.clearRect(0, 0, this.cv_width, this.cv_height), e.forEach((t => {
            "image" === t.type ? this.startDrawImage(i, t) : "text" === t.type ? this.startDrawText(i, t) : "rect" === t.type ? this.startDrawRect(i, t) : "line" === t.type && this.startDrawLine(i, t)
          }));
          const o = t.index.getSystemInfoSync().platform;
          let r = 80;
          "android" === o && (r = 300), setTimeout((() => {
            i.draw(!1, (() => {
              setTimeout((() => {
                t.index.canvasToTempFilePath({
                  x: 0,
                  y: 0,
                  canvasId: this.posterId,
                  fileType: "png",
                  quality: 1,
                  success: function(t) {
                    s && s(t.tempFilePath)
                  },
                  fail() {
                    s && s(!1)
                  }
                }, this)
              }), r)
            }))
          }), 50)
        } else s && s(!1)
      },
      draw(t, e) {
        if (!t || 0 === t.length) return;
        let s = [],
          i = [];
        t.forEach(((t, e) => {
          "image" === t.type && (2 == t.imgType && (s.push(this.imgDownload(t.src)), i.push(e)), 3 == t.imgType && (s.push(this.base64ToImg(t.src)), i.push(e)))
        })), s.length > 0 ? Promise.all(s).then((s => {
          s.forEach(((e, s) => {
            t[i[s]].src = e
          })), this.startDraw(t, e)
        })).catch((t => {
          console.log(t), this.toast("图片处理失败!")
        })) : this.startDraw(t, e)
      },
      save(e) {
        this.judgePermissionPhotoLibrary((s => {
          s && t.index.saveImageToPhotosAlbum({
            filePath: e,
            success: t => {
              this.toast("图片已保存到相册")
            },
            fail: t => {
              this.toast("图片保存失败")
            }
          })
        }))
      }
    }
  };
var i = t._export_sfc(s, [
  ["render", function(e, s, i, o, r, h) {
    return t.e({
      a: r.posterId
    }, r.posterId ? {
      b: r.cv_width + "px",
      c: r.cv_height + "px",
      d: r.posterId,
      e: r.posterId
    } : {})
  }],
  ["__scopeId", "data-v-332702f4"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/tui-ui/poster/index.vue"]
]);
wx.createComponent(i);