var e = require("../common/vendor.js"),
  t = require("../store/index.js");
exports.useTabbar = function() {
  const a = e.computed$1((() => {
    var e;
    return 1 === (null == (e = t.store.state.showInfo) ? void 0 : e.useTemplateInfo.templateId)
  }));
  return {
    setTabBarConfig: function() {
      var n;
      if (a.value) e.index.hideTabBar();
      else {
        e.index.showTabBar();
        const {
          navigationNameInfo: a
        } = t.store.state.showInfo || {};
        if (a) {
          const {
            page1Name: t,
            page2Name: n,
            page3Name: o
          } = a;
          e.index.setTabBarItem({
            index: 0,
            text: t
          }), e.index.setTabBarItem({
            index: 1,
            text: n
          }), e.index.setTabBarItem({
            index: 2,
            text: o
          })
        }
      }
      const o = null == (n = t.store.state.showInfo) ? void 0 : n.useTemplateInfo.templateId;
      e.index.setTabBarStyle({
        borderStyle: [2, 3].includes(o) ? "black" : "white"
      })
    }
  }
};