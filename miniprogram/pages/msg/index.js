var e = require("../../common/vendor.js"),
  t = require("../../store/index.js"),
  s = require("../../utils/constant.js");
require("../../utils/toast.js"), require("../../utils/storage.js");
var r = require("../../service/work.js"),
  i = require("../../utils/customer-service.js");
require("../../service/user.js"), require("../../service/request.js"), require("../../service/params-factory.js"), require("../../utils/common.js"), require("../../utils/format.js"), require("../../service/createXcx.js"), require("../../utils/mUtils.js"), require("../../service/navigator.js"), Math || (n + o + u + a)();
const n = () => "../../components/m-header/index.js",
  o = () => "../../components/tabbar-custom/index.js",
  a = () => "../../components/popup/index.js",
  u = () => "../index/components/left-content.js",
  c = e.defineComponent({
    __name: "index",
    setup(n) {
      const o = e.ref(!1),
        a = e.ref({}),
        u = e.ref(""),
        c = e.ref(!1);

      function f() {
        return new Promise((t => {
          e.index.login({
            complete: e => t(e.code || "")
          })
        }))
      }
      e.computed$1((() => {
        const e = t.store.state.vipInfo,
          {
            name: r,
            endTime: i
          } = t.store.state.vipDetailInfo || {};
        return e === s.VIPLEVELIDMAP.UNOPEN ? {
          title: "开通会员",
          subtitle: "获得更多专属服务"
        } : e === s.VIPLEVELIDMAP.DATELINE ? {
          title: "开通会员",
          subtitle: `${r}会员已过期`
        } : {
          title: `已开通${r}`,
          subtitle: "到期时间" + i.split(" ")[0]
        }
      })), e.onBeforeMount((async () => {
        t.store.getters.isLogin && async function() {
          const {
            data: e
          } = await r.fetchCurrentMsgInfo();
          a.value = e || {}
        }(), u.value = await f(), e.nextTick(m)
      }));
      const l = (s, r = !1) => {
          if (r && !t.store.getters.isLogin) return e.index.navigateTo({
            url: "/pages/common/login-select/index"
          });
          "vip-center" == s ? e.index.navigateTo({
            url: `/pages/sub-msg/${s}/index?top=1`
          }) : e.index.navigateTo({
            url: `/pages/sub-msg/${s}/index`
          })
        },
        d = e => {
          i.openCustomerService()
        };
      async function m() {
        if (!t.store.getters.isLogin) return;
        const {
          data: e
        } = await r.getIsBindMp({
          code: u.value
        });
        c.value = !e, u.value = await f()
      }
      async function v() {
        await r.refreshUnionId({
          code: u.value
        }), e.index.navigateTo({
          url: `/pages/common/webview/index?url=${encodeURIComponent("https://mp.weixin.qq.com/s?__biz=Mzg3Mzg0OTA1OA==&mid=2247483658&idx=1&sn=636a745367012ca90ff39541fbabc5a7&chksm=ced88887f9af01913b92cfbd954be185440d188ce5f0648faf352682b581fa46acab1ee6d2f7#rd")}`
        })
      }
      return (r, i) => e.e({
        a: e.o((e => o.value = !0)),
        b: e.t(e.unref(s.VIPLEVELIDMAPTXT)[e.unref(t.store).state.vipInfo]),
        c: e.unref(t.store).state.vipDetailInfo.endTime
      }, e.unref(t.store).state.vipDetailInfo.endTime ? {
        d: e.t(e.unref(t.store).state.vipDetailInfo.endTime.split(" ")[0])
      } : {}, {
        e: e.o((e => l("vip-center", !0))),
        f: e.unref(t.store).state.headerHeightPx + "px",
        g: e.unref(t.store).getters.isLogin
      }, e.unref(t.store).getters.isLogin ? e.e({
        h: e.unref(t.store).state.unReadMsgNum > 0
      }, e.unref(t.store).state.unReadMsgNum > 0 ? {
        i: e.t(e.unref(t.store).state.unReadMsgNum)
      } : {}, {
        j: e.t(a.value.title || "欢迎使用片刻留光"),
        k: a.value.createTime
      }, a.value.createTime ? {
        l: e.t(a.value.createTime.split(" ")[0])
      } : {}, {
        m: e.o((e => l("notice", !0)))
      }) : {}, {
        n: e.o(d),
        o: c.value
      }, c.value ? {
        p: e.o(v)
      } : {}, {
        q: e.p({
          current: "2",
          unreadMsg: e.unref(t.store).state.unReadMsgNum
        }),
        r: e.o((e => o.value = e)),
        s: e.p({
          type: "left",
          visible: o.value
        })
      })
    }
  });
var f = e._export_sfc(c, [
  ["__file", "/Users/cangwhite/Documents/code/toshow/xcx/src/pages/msg/index.vue"]
]);
wx.createPage(f);