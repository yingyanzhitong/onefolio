var e, t = require("../../@babel/runtime/helpers/interopRequireDefault"),
  a = t(require("../../@babel/runtime/regenerator")),
  r = require("../../@babel/runtime/helpers/slicedToArray"),
  n = require("../../@babel/runtime/helpers/objectSpread2"),
  o = require("../../@babel/runtime/helpers/asyncToGenerator"),
  i = t(require("../../utils/systemInfo")),
  s = require("../../models/RequestAPI"),
  c = t(require("../../utils/RequestError")),
  l = require("../../utils/utils"),
  u = require("../../libs/geometry/geometryLib"),
  d = (require("../../libs/runtime"), require("../../index.js")),
  h = wx.getSystemInfoSync().SDKVersion,
  f = (0, l.compareVersion)(h, "2.8.0") >= 0,
  p = new u.GeoMetry;
Page({
  data: {
    title: "地图选点",
    scale: 15,
    contentHeight: i.default.globalData.windowHeight,
    halfContentHeight: parseInt(i.default.globalData.windowHeight / 2),
    pageHidden: !0,
    category: "",
    radius: 1e3,
    threshold: 0,
    animation: !1,
    key: ""
  },
  onLoad: (e = o(a.default.mark((function e(t) {
    var o, c, l, u, h, f, p, g, m, b, w;
    return a.default.wrap((function(e) {
      for (;;) switch (e.prev = e.next) {
        case 0:
          if (o = t.location, c = t.category, l = t.scale, this._isValidKeyAndReferer(t)) {
            e.next = 4;
            break
          }
          return console.error("请传入key和referer"), e.abrupt("return");
        case 4:
          return s.requestAPI.setKey(t.key), this.referer = t.referer, d.setLocation(null), e.prev = 7, (u = {}).height = this.data.halfContentHeight + this.data.threshold, c && (u.category = c), this.setData({
            poiListData: u,
            subkey: t.key,
            mapShow: !0,
            scale: l || this.data.scale
          }), wx.showLoading({
            title: "加载中"
          }), e.next = 15, s.requestAPI.checkAuth();
        case 15:
          if (h = e.sent, wx.hideLoading(), 0 === h.info.error) {
            e.next = 21;
            break
          }
          return f = this._formateKeyError(h.info.error), console.error(f), e.abrupt("return");
        case 21:
          e.next = 27;
          break;
        case 23:
          e.prev = 23, e.t0 = e.catch(7), wx.hideLoading(), console.error(e.t0);
        case 27:
          return this.poiListComp = this.selectComponent("#poiList"), this.paramData = n({}, t), s.requestAPI.setKey(t.key), this.referer = t.referer, i.default.globalData.referer = t.referer, e.prev = 32, wx.showLoading({
            title: "加载中"
          }), e.next = 36, Promise.all([this._handleLocation(o), s.requestAPI.sendPv({
            referer: this.referer
          })]);
        case 36:
          p = e.sent, g = r(p, 1), m = g[0], wx.hideLoading(), this.setData({
            location: m,
            poiLocation: m,
            pageHidden: !1
          }), this.paramData.location = m, e.next = 50;
          break;
        case 44:
          e.prev = 44, e.t1 = e.catch(32), b = {
            name: "",
            latitude: i.default.globalData.latitude,
            longitude: i.default.globalData.longitude,
            city: "北京市"
          }, -1e3 !== e.t1.status && -1001 !== e.t1.status || !(w = wx.getStorageSync("chooseLocation")) ? this.setData({
            pageHidden: !1,
            location: b
          }) : this.setData({
            location: w,
            pageHidden: !1
          }), wx.hideLoading(), this._handleError(e.t1);
        case 50:
        case "end":
          return e.stop()
      }
    }), e, this, [
      [7, 23],
      [32, 44]
    ])
  }))), function(t) {
    return e.apply(this, arguments)
  }),
  onReady: function() {
    this.mapCtx = wx.createMapContext("locationpicker-map")
  },
  onRegionchange: function(e) {
    var t = this;
    return o(a.default.mark((function r() {
      var n;
      return a.default.wrap((function(a) {
        for (;;) switch (a.prev = a.next) {
          case 0:
            if ("end" !== e.type || "drag" !== e.causedBy && "scale" !== e.causedBy) {
              a.next = 6;
              break
            }
            return a.next = 3, t._getCenterLocation();
          case 3:
            n = a.sent, p.getLength([+n.latitude, +n.longitude], [+t.paramData.location.latitude, +t.paramData.location.longitude]) >= 1 && (t.setData({
              poiLocation: n,
              animation: !0
            }), t.paramData.location = n);
          case 6:
          case "end":
            return a.stop()
        }
      }), r)
    })))()
  },
  onMarkerAnimationend: function() {
    this.setData({
      animation: !1
    })
  },
  onGetTotalBarHeight: function(e) {
    this.setData({
      totalBarHeight: e.detail
    })
  },
  _getCenterLocation: function() {
    var e = this;
    return new Promise((function(t, r) {
      var n;
      e.mapCtx.getCenterLocation({
        success: (n = o(a.default.mark((function e(r) {
          return a.default.wrap((function(e) {
            for (;;) switch (e.prev = e.next) {
              case 0:
                t(r);
              case 1:
              case "end":
                return e.stop()
            }
          }), e)
        }))), function(e) {
          return n.apply(this, arguments)
        }),
        fail: function(e) {
          r(e), wx.showToast({
            title: "GPS信号弱，请稍后重试",
            icon: "none"
          })
        }
      })
    }))
  },
  _handleLocation: function(e) {
    return o(a.default.mark((function t() {
      return a.default.wrap((function(t) {
        for (;;) switch (t.prev = t.next) {
          case 0:
            if (t.prev = 0, !e) {
              t.next = 18;
              break
            }
            if ((e = "string" == typeof e ? JSON.parse(e) : e).latitude && e.longitude) {
              t.next = 8;
              break
            }
            throw e = null, new c.default("地图中心点经纬度不能为空", -1003);
          case 8:
            if (!isNaN(+e.latitude) && !isNaN(+e.longitude)) {
              t.next = 13;
              break
            }
            throw e = null, new c.default("地图中心点经纬度必须是数字", -1003);
          case 13:
            if ((0, l.isValidLatlon)({
                latitude: +e.latitude,
                longitude: +e.longitude
              })) {
              t.next = 16;
              break
            }
            throw e = null, new c.default("地图中心点经纬度超出正确范围", -1003);
          case 16:
            t.next = 21;
            break;
          case 18:
            return t.next = 20, s.requestAPI.getLocation();
          case 20:
            e = t.sent;
          case 21:
            return t.abrupt("return", e);
          case 24:
            throw t.prev = 24, t.t0 = t.catch(0), t.t0;
          case 27:
          case "end":
            return t.stop()
        }
      }), t, null, [
        [0, 24]
      ])
    })))()
  },
  onScrollToUpper: function() {
    this.setData({
      threshold: 0,
      "poiListData.height": this.data.halfContentHeight
    })
  },
  onScrollStart: function() {
    this.setData({
      threshold: this.data.contentHeight / 2 - 194,
      "poiListData.height": this.data.halfContentHeight + this.data.contentHeight / 2 - 194
    })
  },
  onSelectPoi: function(e) {
    var t = e.detail.poi;
    this.paramData.location = {
      latitude: t.location.lat,
      longitude: t.location.lng
    }, f ? this.mapCtx.moveToLocation({
      latitude: t.location.lat,
      longitude: t.location.lng
    }) : this.setData({
      location: {
        latitude: t.location.lat,
        longitude: t.location.lng
      }
    })
  },
  onChooseLocation: function(e) {
    var t = e.detail.selectedPoi;
    d.setLocation(t), wx.setStorage({
      key: "chooseLocation",
      data: t
    }), wx.navigateBack({
      delta: 1
    })
  },
  onRetry: function() {
    var e = this;
    return o(a.default.mark((function t() {
      var r, n;
      return a.default.wrap((function(t) {
        for (;;) switch (t.prev = t.next) {
          case 0:
            return t.prev = 0, r = e.paramData.location, t.next = 4, e._handleLocation(r);
          case 4:
            n = t.sent, e.setData({
              location: n,
              poiLocation: n
            }), t.next = 11;
            break;
          case 8:
            t.prev = 8, t.t0 = t.catch(0), e._handleError(t.t0);
          case 11:
          case "end":
            return t.stop()
        }
      }), t, null, [
        [0, 8]
      ])
    })))()
  },
  onChooseMyLocation: function() {
    var e = this;
    return o(a.default.mark((function t() {
      var r;
      return a.default.wrap((function(t) {
        for (;;) switch (t.prev = t.next) {
          case 0:
            return t.prev = 0, t.next = 3, e._handleLocation();
          case 3:
            r = t.sent, e.mapCtx.moveToLocation(), e.paramData.location = r, e.setData({
              poiLocation: r
            }), t.next = 12;
            break;
          case 9:
            t.prev = 9, t.t0 = t.catch(0), wx.showToast({
              title: t.t0.message,
              icon: "none",
              duration: 2e3
            });
          case 12:
          case "end":
            return t.stop()
        }
      }), t, null, [
        [0, 9]
      ])
    })))()
  },
  _isValidKeyAndReferer: function(e) {
    return !(!e.key || !e.referer)
  },
  _getRadius: function(e) {
    return isNaN(e) || e >= 1e3 ? 1e3 : e
  },
  _handleError: function(e) {
    this.poiListComp.setStatus(e)
  },
  _formateKeyError: function(e) {
    var t = "";
    switch (e) {
      case -101:
        t = "IP 被封禁";
        break;
      case -102:
        t = "HTTP 请求路径错误";
        break;
      case -201:
        t = "key 参数未传递";
        break;
      case -202:
        t = "key 格式有误";
        break;
      case -203:
        t = "cb 格式有误";
        break;
      case -204:
        t = "channel 取值有误";
        break;
      case -301:
        t = "无效的 key";
        break;
      case -302:
      case -303:
      default:
        t = "请设置key授权本小程序appId，设置请点击https://lbs.qq.com/console/mykey.html"
    }
    return t
  }
});