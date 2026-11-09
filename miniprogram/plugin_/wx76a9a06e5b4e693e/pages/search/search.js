var t = require("../../@babel/runtime/helpers/interopRequireDefault"),
  e = require("../../@babel/runtime/helpers/objectSpread2"),
  a = t(require("../../@babel/runtime/regenerator")),
  i = require("../../@babel/runtime/helpers/asyncToGenerator"),
  s = require("../../models/RequestAPI"),
  r = t(require("../../utils/systemInfo")),
  o = require("../../utils/icon.js"),
  n = t(require("../../models/SuggestionModel")),
  u = t(require("../../models/SearchModel")),
  c = require("../../utils/icon");
require("../../libs/runtime.js");
Page({
  data: {
    closeIcon: o.CLOSE_ICON,
    poiIcon: o.POI_ICON,
    title: "地图选点",
    suggestionData: [],
    inputChangeShow: !1,
    keyword: "",
    historyPoi: [],
    clearHistoryBtn: !0,
    searchValue: "",
    searchData: [],
    windowWidth: r.default.globalData.windowWidth,
    searchContentShow: "history",
    status: null,
    searchFocus: !0,
    logo: c.TENCENTMAPLOGO,
    scrollHeight: 0
  },
  onLoad: function(t) {
    t && t.city && (this.city = t.city), t && t.latitude && t.longitude && (this.location = {
      latitude: t.latitude,
      longitude: t.longitude
    }), this._getHistoryPois();
    try {
      s.requestAPI.sendPv({
        referer: r.default.globalData.referer
      })
    } catch (t) {
      console.error(t)
    }
  },
  onShow: function() {
    var t = r.default.globalData.windowHeight - 53 - 46;
    this.setData({
      scrollHeight: t
    })
  },
  setStatus: function(t, e) {
    var a = "warning";
    switch (t.status) {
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
        loadErrorText: t.message || "网路异常，请稍后重试",
        retry: function() {
          e()
        }
      }
    })
  },
  onSugRetry: function() {
    var t = this,
      e = {
        region: this.city,
        keyword: this.data.keyword,
        location: this.location.latitude + "," + this.location.longitude,
        output: "json"
      };
    this.timeout && clearTimeout(this.timeout), this.timeout = setTimeout((function() {
      t._getSuggestions(e)
    }), 300)
  },
  onSearchRetry: function() {
    var t = {
      boundary: "region(".concat(this.city, ",").concat(this.location.latitude, ",").concat(this.location.longitude, ")"),
      keyword: this.data.keyword
    };
    this._getSearch(t)
  },
  onInputChange: function(t) {
    var e = this;
    if (this.keyword = t.detail.value || "", void 0 === t.detail.keyCode && (this.keyword = "", this.setData({
        searchValue: "",
        searchFocus: !0
      })), "" !== this.keyword.trim()) {
      if (this.keyword !== this.data.keyword) {
        this.setData({
          keyword: this.keyword,
          inputChangeShow: !0,
          searchContentShow: "suggestion",
          searchFocus: !0
        });
        var a = {
          region: this.city,
          keyword: this.keyword,
          location: this.location.latitude + "," + this.location.longitude,
          output: "json"
        };
        this.timeout && clearTimeout(this.timeout), this.timeout = setTimeout((function() {
          e.setData({
            status: {
              type: "loading"
            },
            searchContentShow: "status"
          }), e._getSuggestions(a)
        }), 200)
      }
    } else this.setData({
      keyword: "",
      suggestionData: [],
      inputChangeShow: !1,
      searchContentShow: "history"
    })
  },
  onSearch: function() {
    if ("" === this.keyword || void 0 === this.keyword) return this.setData({
      searchData: [],
      inputChangeShow: !1
    }), void wx.showToast({
      icon: "none",
      title: "请输入搜索内容"
    });
    var t = {
      boundary: "region(".concat(this.city, ",").concat(this.location.latitude, ",").concat(this.location.longitude, ")"),
      keyword: this.keyword
    };
    this.setData({
      status: {
        type: "loading"
      },
      searchContentShow: "status"
    }), this._getSearch(t)
  },
  _getHistoryPois: function() {
    var t = this;
    wx.getStorage({
      key: "historyPoi",
      success: function(e) {
        t.setData({
          historyPoi: e.data,
          clearHistoryBtn: !0
        })
      },
      fail: function(e) {
        t.setData({
          historyPoi: [],
          clearHistoryBtn: !1
        })
      }
    })
  },
  _getSuggestions: function(t) {
    var e = this;
    return i(a.default.mark((function i() {
      var s, r;
      return a.default.wrap((function(a) {
        for (;;) switch (a.prev = a.next) {
          case 0:
            return a.prev = 0, a.next = 3, n.default.getSuggestions(t);
          case 3:
            if (!((s = a.sent) && s.count <= 0)) {
              a.next = 7;
              break
            }
            return e.setData({
              inputChangeShow: !0,
              suggestionData: [],
              searchContentShow: "empty"
            }), a.abrupt("return");
          case 7:
            if ((r = s.data).forEach((function(t) {
                if (t.subPois && t.subPois.forEach((function(e) {
                    e.province = t.province, e.district = t.district
                  })), t.subArray = [], t.subPois && t.subPois.length >= 3)
                  for (var e = 0; e < t.subPois.length; e += 3) t.subArray.push(t.subPois.slice(e, e + 3));
                else t.subPois && t.subPois.length < 3 && t.subArray.push(t.subPois);
                if (2 === t.type) {
                  var a = [];
                  t.address.split(",").forEach((function(t) {
                    a.push(t.replace("地铁", ""))
                  })), t.address = a
                }
              })), "" !== e.keyword) {
              a.next = 14;
              break
            }
            return e.setData({
              inputChangeShow: !1,
              suggestionData: [],
              searchContentShow: "history"
            }), a.abrupt("return");
          case 14:
            e.setData({
              inputChangeShow: !0,
              suggestionData: r,
              searchContentShow: "suggestion",
              status: null
            });
          case 15:
            e._getHistoryPois(), a.next = 21;
            break;
          case 18:
            a.prev = 18, a.t0 = a.catch(0), e.setStatus(a.t0, e.onSugRetry);
          case 21:
          case "end":
            return a.stop()
        }
      }), i, null, [
        [0, 18]
      ])
    })))()
  },
  _getSearch: function(t) {
    var e = this;
    return i(a.default.mark((function i() {
      var s;
      return a.default.wrap((function(a) {
        for (;;) switch (a.prev = a.next) {
          case 0:
            return a.prev = 0, a.next = 3, u.default.getSearch(t);
          case 3:
            if (!((s = a.sent) && s.length <= 0)) {
              a.next = 7;
              break
            }
            return e.setData({
              inputChangeShow: !0,
              searchData: [],
              searchContentShow: "empty"
            }), a.abrupt("return");
          case 7:
            if ("" !== e.keyword) {
              a.next = 12;
              break
            }
            return e.setData({
              inputChangeShow: !1,
              searchData: [],
              searchContentShow: "history"
            }), a.abrupt("return");
          case 12:
            e.setData({
              inputChangeShow: !0,
              searchData: s,
              searchContentShow: "search",
              status: null
            });
          case 13:
            e._getHistoryPois(), a.next = 19;
            break;
          case 16:
            a.prev = 16, a.t0 = a.catch(0), e.setStatus(a.t0, e.onSearchRetry);
          case 19:
          case "end":
            return a.stop()
        }
      }), i, null, [
        [0, 16]
      ])
    })))()
  },
  onClickListItem: function(t) {
    var a = {};
    if (void 0 !== t.currentTarget.dataset.sugindex) {
      var i = t.currentTarget.dataset.sugindex;
      a = this.data.suggestionData[i], this._createHistoryItem(a)
    } else if (void 0 !== t.currentTarget.dataset.searchindex) {
      var s = t.currentTarget.dataset.searchindex;
      a = this.data.searchData[s], this._createHistoryItem(a)
    } else if (void 0 !== t.currentTarget.dataset.historyindex) {
      var r = t.currentTarget.dataset.historyindex;
      a = this.data.historyPoi[r]
    }
    var o = JSON.stringify(e({}, a));
    this._backToIndex(o)
  },
  onGetTotalBarHeight: function(t) {
    this.setData({
      totalBarHeight: t.detail
    })
  },
  onClickSubPoi: function(t) {
    var a = {};
    void 0 !== t.currentTarget.dataset.subpoi ? (a = t.currentTarget.dataset.subpoi, this._createHistoryItem(a)) : void 0 !== t.currentTarget.dataset.historysubpoi && (a = t.currentTarget.dataset.historysubpoi);
    var i = JSON.stringify(e({}, a));
    this._backToIndex(i)
  },
  _createHistoryItem: function(t) {
    var e = this;
    this.data.historyPoi.length > 9 && this.data.historyPoi.pop(), this.data.historyPoi.forEach((function(a, i) {
      a.title === t.title && e.data.historyPoi.splice(i, 1)
    })), this.data.historyPoi.unshift(t), wx.setStorage({
      key: "historyPoi",
      data: this.data.historyPoi
    })
  },
  onClearHistory: function() {
    var t = this;
    wx.showModal({
      title: "",
      content: "确认清空全部历史记录？",
      success: function(e) {
        if (e.confirm) wx.removeStorage({
          key: "historyPoi",
          success: function(e) {
            t.data.clearHistoryBtn = !1, t._getHistoryPois()
          }
        });
        else if (e.cancel) return
      }
    })
  },
  onClearInput: function() {
    this.keyword = "", this.setData({
      searchFocus: !0,
      searchValue: "",
      inputChangeShow: !1,
      keyword: "",
      searchContentShow: "history"
    })
  },
  _backToIndex: function(t) {
    var a = getCurrentPages(),
      i = a[a.length - 2];
    if (i) {
      var s = JSON.parse(t);
      s.title = s.allTitle || s.title, i.setData({
        selectedPoi: e({}, s)
      })
    }
    wx.navigateBack({
      delta: 1
    })
  }
});