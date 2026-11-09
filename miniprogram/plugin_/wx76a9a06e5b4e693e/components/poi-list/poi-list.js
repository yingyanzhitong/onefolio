var e, t, a = require("../../@babel/runtime/helpers/interopRequireDefault"),
  r = require("../../@babel/runtime/helpers/objectSpread2"),
  i = a(require("../../@babel/runtime/regenerator")),
  o = require("../../@babel/runtime/helpers/asyncToGenerator"),
  s = a(require("../../models/GeocoderModel")),
  n = a(require("../../models/SearchModel")),
  c = require("../../models/RequestAPI"),
  l = a(require("../../utils/systemInfo")),
  u = require("../../utils/icon"),
  d = (require("../../libs/runtime.js"), l.default.globalData.isIPhoneX ? 76 : 56);
Component({
  properties: {
    compData: {
      type: Object,
      observer: function(e) {
        var t = e.category,
          a = e.height;
        this.scrollViewHeight = a - 58 - d, this.uniqueCategories = this._getUniqueCategories(t), this.uniqueCategories.length > 1 && (this.scrollViewHeight = this.scrollViewHeight - 34), this.setData({
          scrollViewHeight: this.scrollViewHeight + "px",
          uniqueCategories: this.uniqueCategories
        })
      }
    },
    location: {
      type: Object,
      observer: (t = o(i.default.mark((function e() {
        var t, a;
        return i.default.wrap((function(e) {
          for (;;) switch (e.prev = e.next) {
            case 0:
              return this.categoryMap = {}, this.setData({
                categoryIndex: 0
              }), e.prev = 2, this.triggerEvent("scrolltoupper"), this._showLoading(), e.next = 7, this._getPoisByCategory();
            case 7:
              t = e.sent, a = t[0], this.setData({
                selectedPoi: a,
                pois: t,
                status: null,
                scrollTop: 0
              }), e.next = 15;
              break;
            case 12:
              e.prev = 12, e.t0 = e.catch(2), this.setStatus(e.t0);
            case 15:
            case "end":
              return e.stop()
          }
        }), e, this, [
          [2, 12]
        ])
      }))), function() {
        return t.apply(this, arguments)
      })
    }
  },
  data: {
    scrollTop: 0,
    categoryIndex: 0,
    pois: [],
    selectedPoi: null,
    isIPhoneX: l.default.globalData.isIPhoneX,
    isIOS: l.default.globalData.isIOS,
    searchIcon: u.SEARCH_ICON,
    poiIcon: u.POI_ICON,
    status: {
      type: "loading"
    },
    scrollViewHeight: "100%",
    upperThreshold: l.default.globalData.isIOS ? 0 : 50,
    pageIndex: 1,
    hasPois: !0
  },
  pageLifetimes: {
    show: (e = o(i.default.mark((function e() {
      var t, a, r, o;
      return i.default.wrap((function(e) {
        for (;;) switch (e.prev = e.next) {
          case 0:
            if (t = getCurrentPages(), (a = t[t.length - 1]).data.selectedPoi) {
              e.next = 4;
              break
            }
            return e.abrupt("return");
          case 4:
            this.selectedPoiFromSearch = a.data.selectedPoi, r = this.selectedPoiFromSearch, o = {
              name: r.title,
              latitude: +r.location.lat,
              longitude: +r.location.lng,
              city: r.city
            }, a.setData({
              location: o,
              poiLocation: o,
              threshold: 0
            }), a && a.setData({
              selectedPoi: null
            });
            try {
              c.requestAPI.sendPv({
                referer: l.default.globalData.referer
              })
            } catch (e) {
              console.error(e)
            }
          case 10:
          case "end":
            return e.stop()
        }
      }), e, this)
    }))), function() {
      return e.apply(this, arguments)
    })
  },
  methods: {
    onSearch: function() {
      var e = this.data.selectedPoi;
      e ? wx.navigateTo({
        url: "../../pages/search/search?city=".concat(e.city, "&latitude=").concat(e.location.lat, "&longitude=").concat(e.location.lng)
      }) : wx.navigateTo({
        url: "../../pages/search/search?city=".concat(l.default.globalData.city, "&latitude=").concat(l.default.globalData.latitude, "&longitude=").concat(l.default.globalData.longitude)
      })
    },
    onUpper: function() {
      this.triggerEvent("scrolltoupper"), l.default.globalData.isIos || this.setData({
        scrollTop: 0
      })
    },
    onScroll: function(e) {
      var t = l.default.globalData.isIos ? Math.abs(e.detail.deltaY) : 80;
      e.detail.deltaY < 0 && e.detail.scrollTop > 0 && e.detail.scrollTop <= t && this.data.pois.length >= 8 && this.triggerEvent("scrollstart")
    },
    onSelectCategory: function(e) {
      var t = this;
      return o(i.default.mark((function a() {
        var r, o;
        return i.default.wrap((function(a) {
          for (;;) switch (a.prev = a.next) {
            case 0:
              if (a.prev = 0, (r = e.target.dataset.index) === t.data.categoryIndex) {
                a.next = 12;
                break
              }
              if (t.setData({
                  categoryIndex: r,
                  pageIndex: 1,
                  hasPois: !0
                }), t.categoryMap) {
                a.next = 6;
                break
              }
              return a.abrupt("return");
            case 6:
              return t._showLoading(), a.next = 9, t._getPoisByCategory(r, t.data.pageIndex);
            case 9:
              o = a.sent, t.setData({
                pois: o,
                status: null
              }), o.length < 8 && t.triggerEvent("scrolltoupper");
            case 12:
              a.next = 17;
              break;
            case 14:
              a.prev = 14, a.t0 = a.catch(0), t.setStatus(a.t0);
            case 17:
            case "end":
              return a.stop()
          }
        }), a, null, [
          [0, 14]
        ])
      })))()
    },
    onSelectPoi: function(e) {
      var t = e.currentTarget.dataset.poi;
      this.setData({
        selectedPoi: t
      }), this.triggerEvent("selectpoi", {
        poi: t
      })
    },
    onChooseLocation: function(e) {
      var t = this.data.selectedPoi,
        a = t.title,
        r = t.location,
        i = t.city,
        o = t.address;
      this.data.selectedPoi && this.data.selectedPoi.ad_info ? this.triggerEvent("chooselocation", {
        selectedPoi: {
          name: a,
          latitude: r.lat,
          longitude: r.lng,
          address: o,
          province: this.data.selectedPoi.ad_info.province,
          city: this.data.selectedPoi.ad_info.city,
          district: this.data.selectedPoi.ad_info.district
        }
      }) : this.triggerEvent("chooselocation", {
        selectedPoi: {
          name: a,
          latitude: r.lat,
          longitude: r.lng,
          address: o,
          province: this.data.selectedPoi.province,
          city: i,
          district: this.data.selectedPoi.district
        }
      })
    },
    onScrolltolower: function(e) {
      var t = this;
      return o(i.default.mark((function e() {
        return i.default.wrap((function(e) {
          for (;;) switch (e.prev = e.next) {
            case 0:
              if (e.prev = 0, t.timeout && clearTimeout(t.timeout), t.data.hasPois) {
                e.next = 4;
                break
              }
              return e.abrupt("return");
            case 4:
              t.timeout = setTimeout(o(i.default.mark((function e() {
                var a, r, o, s, n;
                return i.default.wrap((function(e) {
                  for (;;) switch (e.prev = e.next) {
                    case 0:
                      return wx.showLoading({
                        title: "正在加载"
                      }), t.setData({
                        pageIndex: t.data.pageIndex + 1
                      }), a = t.data.categoryIndex, e.next = 5, t._getPoisByCategory(a, t.data.pageIndex);
                    case 5:
                      if (r = e.sent, wx.hideLoading(), 0 !== r.length) {
                        e.next = 10;
                        break
                      }
                      return t.setData({
                        hasPois: !1
                      }), e.abrupt("return");
                    case 10:
                      if (t.data.pageIndex <= 1) t.setData({
                        pois: r,
                        status: null
                      });
                      else {
                        for (o = t.data.pois.length, s = {
                            status: null
                          }, n = 0; n < r.length; n++) s["pois[".concat(o + n, "]")] = r[n];
                        t.setData(s)
                      }
                    case 11:
                    case "end":
                      return e.stop()
                  }
                }), e)
              }))), 200), e.next = 10;
              break;
            case 7:
              e.prev = 7, e.t0 = e.catch(0), t.setStatus(e.t0);
            case 10:
            case "end":
              return e.stop()
          }
        }), e, null, [
          [0, 7]
        ])
      })))()
    },
    setStatus: function(e) {
      var t = this,
        a = "warning";
      switch (e.status) {
        case -1e3:
          a = "loadError";
          break;
        case -1001:
          a = "locationError";
          break;
        case -1002:
          a = "locationAuthError"
      }
      this.setData({
        status: {
          type: a,
          warningText: e.message,
          loadErrorText: e.message || "网路异常，请稍后重试",
          retry: function() {
            t.triggerEvent("retry")
          }
        }
      })
    },
    _getPoisByCategory: function() {
      var e = arguments,
        t = this;
      return o(i.default.mark((function a() {
        var r, o, s;
        return i.default.wrap((function(a) {
          for (;;) switch (a.prev = a.next) {
            case 0:
              return r = e.length > 0 && void 0 !== e[0] ? e[0] : 0, o = e.length > 1 ? e[1] : void 0, a.prev = 2, t.uniqueCategories[r], a.next = 6, t._getPois(t.properties.location, r, o);
            case 6:
              return s = a.sent, a.abrupt("return", s);
            case 10:
              throw a.prev = 10, a.t0 = a.catch(2), a.t0;
            case 13:
            case "end":
              return a.stop()
          }
        }), a, null, [
          [2, 10]
        ])
      })))()
    },
    _getPois: function(e) {
      var t = arguments,
        a = this;
      return o(i.default.mark((function o() {
        var c, l, u, d, h, g;
        return i.default.wrap((function(i) {
          for (;;) switch (i.prev = i.next) {
            case 0:
              if (c = t.length > 1 && void 0 !== t[1] ? t[1] : 0, l = t.length > 2 && void 0 !== t[2] ? t[2] : 1, i.prev = 2, u = {
                  boundary: "nearby(".concat(e.latitude, ",").concat(e.longitude, ",").concat(5e3, ")"),
                  orderby: "_distance",
                  page_size: 20,
                  page_index: l
                }, d = [], 0 !== c) {
                i.next = 11;
                break
              }
              return i.next = 8, s.default.getPois(u);
            case 8:
              d = i.sent, i.next = 16;
              break;
            case 11:
              return h = a.uniqueCategories[c], i.next = 14, n.default.getSearch({
                keyword: h,
                boundary: "nearby(".concat(e.latitude, ",").concat(e.longitude, ",").concat(5e3, ",0)"),
                page_index: l || 1,
                page_size: 20,
                orderby: "_distance"
              });
            case 14:
              g = i.sent, d = g;
            case 16:
              return a.selectedPoiFromSearch && (d.unshift(r({}, a.selectedPoiFromSearch)), a.selectedPoiFromSearch = null), i.abrupt("return", a._filterPois(d));
            case 20:
              throw i.prev = 20, i.t0 = i.catch(2), i.t0;
            case 23:
            case "end":
              return i.stop()
          }
        }), o, null, [
          [2, 20]
        ])
      })))()
    },
    _filterPois: function() {
      var e = arguments.length > 0 && void 0 !== arguments[0] ? arguments[0] : [],
        t = [],
        a = {};
      return e.forEach((function(e) {
        e.title && !a[e.title] && (a[e.title] = !0, t.push(e))
      })), t
    },
    _getUniqueCategories: function(e) {
      if (!e) return ["全部"];
      var t = e.replace("，", ",").split(",");
      return Array.from(new Set(["全部"].concat(t))).slice(0, 4)
    },
    _showLoading: function() {
      this.setData({
        status: {
          type: "loading"
        }
      })
    },
    _hideLoading: function() {
      this.setData({
        status: null
      })
    }
  }
});