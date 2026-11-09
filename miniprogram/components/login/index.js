var e = require("../../common/vendor.js"),
  r = require("../../store/index.js"),
  t = require("../../utils/constant.js"),
  o = require("../../utils/storage.js"),
  s = require("../../service/show-work.js"),
  i = require("../../utils/common.js");
require("../../utils/toast.js"), require("../../service/request.js");
var a = require("../../hook/useVisitorLogin.js");
require("../../service/user.js"), require("../../utils/format.js"), require("../../service/createXcx.js"), require("../../service/work.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js"), require("../../service/visitorLog.js"), require("../../service/params-factory.js"), Math || u();
const u = () => "../popup/index.js",
  n = e.defineComponent({
    __name: "index",
    props: {
      type: {
        type: Number,
        required: !0
      },
      visitOrShareType: {
        type: Number,
        required: !0
      },
      detailsId: {
        type: String,
        required: !1
      },
      maskClickable: {
        type: Boolean,
        required: !1
      }
    },
    setup(u, {
      expose: n
    }) {
      const c = u,
        l = o.storage.get(t.TOKEN_STR),
        v = e.ref(""),
        d = e.ref(!1),
        m = e.ref(!1),
        p = e.ref(!1),
        f = e.ref(""),
        g = e.computed((() => {
          var e;
          return null != (e = c.maskClickable) && e
        })),
        q = e.computed((() => {
          var e;
          return 0 === (null == (e = r.store.state.showInfo) ? void 0 : e.visitorSetUp.isLogin)
        }));
      e.computed((() => {
        var e;
        return 1 === (null == (e = r.store.state.showInfo) ? void 0 : e.useTemplateInfo.templateId)
      }));
      const h = e.computed((() => ({
          paddingBottom: "ios" === e.index.getSystemInfoSync().platform ? "140rpx" : "20rpx"
        }))),
        {
          fetchVisitorLoginData: w,
          persistVisitorLogin: j
        } = a.useVisitorLogin();
      let x = () => {};
      const y = new Promise((e => {
        x = e
      }));
      e.onMounted((() => {
        I()
      }));

      function k() {
        wx.requirePrivacyAuthorize({
          success: () => {
            m.value = !0, d.value = !1
          }
        })
      }
      async function I() {
        if (r.store.getters.showIsLogin) x();
        else {
          v.value = await i.getWxCode();
          try {
            if (l) try {
              const {
                data: e
              } = await s.getWxUserInfo();
              return void r.store.commit("setShowUserInfo", {
                nickname: e.nickName,
                avatar: e.avatarUrl,
                mobile: e.phone,
                uuid: e.id
              })
            } catch (e) {
              console.log("获取访客信息失败，清除 token 重新登录", e), o.storage.set(t.TOKEN_STR, "")
            }
            const e = await w(v.value);
            return void j(e)
          } catch (e) {
            if (503 === e.code && !q.value) return v.value = await i.getWxCode(), S(!1);
            if (10005 === e.code) return o.storage.set(t.TOKEN_STR, ""), I();
            p.value = !0
          } finally {
            x()
          }
        }
      }
      const S = async (e = !0) => {
        v.value || (v.value = await i.getWxCode());
        const {
          data: a
        } = await s.saveWxInfo({
          nickName: f.value || "",
          code: v.value,
          source: 0
        }), {
          token: u,
          visitorWechatInfo: n
        } = a;
        o.storage.set(t.TOKEN_STR, u), r.store.commit("setShowUserInfo", {
          nickname: n.nickName,
          mobile: n.phone,
          uuid: n.id
        }), console.log("注册成功", 123), r.store.dispatch("fetchUserInfo", !0), r.store.commit("setIsTmpUser", !0)
      }, _ = async () => {
        f.value && (await S(), m.value = !1, p.value = !1)
      }, T = () => {
        d.value = !1
      }, b = () => {
        g.value || r.store.state.isSharePyq || (d.value = !0)
      };
      return n({
        showLogin: function() {
          d.value = !0
        },
        maskVisible: p,
        loginReady: y
      }), (r, t) => e.e({
        a: d.value
      }, d.value ? {
        b: e.o(k),
        c: e.o(T),
        d: e.o((e => d.value = e)),
        e: e.p({
          clickMaskClose: !1,
          type: "center",
          visible: d.value
        })
      } : {}, {
        f: p.value
      }, p.value ? {
        g: e.unref(g) ? "" : 1,
        h: e.o(b)
      } : {}, {
        i: m.value
      }, m.value ? {
        j: e.s(e.unref(h)),
        k: m.value,
        l: e.o(_),
        m: f.value,
        n: e.o((e => f.value = e.detail.value)),
        o: e.o((e => m.value = !1))
      } : {})
    }
  });
var c = e._export_sfc(n, [
  ["__scopeId", "data-v-70c98a68"],
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/components/login/index.vue"]
]);
wx.createComponent(c);