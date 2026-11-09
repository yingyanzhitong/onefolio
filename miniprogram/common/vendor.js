var _export_sfc = (e, t) => {
  const n = e.__vccOpts || e;
  for (const [e, r] of t) n[e] = r;
  return n
};

function makeMap(e, t) {
  const n = Object.create(null),
    r = e.split(",");
  for (let e = 0; e < r.length; e++) n[r[e]] = !0;
  return t ? e => !!n[e.toLowerCase()] : e => !!n[e]
}

function normalizeStyle(e) {
  if (isArray$3(e)) {
    const t = {};
    for (let n = 0; n < e.length; n++) {
      const r = e[n],
        o = isString(r) ? parseStringStyle(r) : normalizeStyle(r);
      if (o)
        for (const e in o) t[e] = o[e]
    }
    return t
  }
  return isString(e) || isObject$1(e) ? e : void 0
}
const listDelimiterRE = /;(?![^(]*\))/g,
  propertyDelimiterRE = /:(.+)/;

function parseStringStyle(e) {
  const t = {};
  return e.split(listDelimiterRE).forEach((e => {
    if (e) {
      const n = e.split(propertyDelimiterRE);
      n.length > 1 && (t[n[0].trim()] = n[1].trim())
    }
  })), t
}

function normalizeClass(e) {
  let t = "";
  if (isString(e)) t = e;
  else if (isArray$3(e))
    for (let n = 0; n < e.length; n++) {
      const r = normalizeClass(e[n]);
      r && (t += r + " ")
    } else if (isObject$1(e))
      for (const n in e) e[n] && (t += n + " ");
  return t.trim()
}
const toDisplayString = e => isString(e) ? e : null == e ? "" : isArray$3(e) || isObject$1(e) && (e.toString === objectToString || !isFunction(e.toString)) ? JSON.stringify(e, replacer, 2) : String(e),
  replacer = (e, t) => t && t.__v_isRef ? replacer(e, t.value) : isMap(t) ? {
    [`Map(${t.size})`]: [...t.entries()].reduce(((e, [t, n]) => (e[`${t} =>`] = n, e)), {})
  } : isSet(t) ? {
    [`Set(${t.size})`]: [...t.values()]
  } : !isObject$1(t) || isArray$3(t) || isPlainObject(t) ? t : String(t),
  EMPTY_OBJ = Object.freeze({}),
  EMPTY_ARR = Object.freeze([]),
  NOOP = () => {},
  NO = () => !1,
  onRE = /^on[^a-z]/,
  isOn = e => onRE.test(e),
  isModelListener = e => e.startsWith("onUpdate:"),
  extend = Object.assign,
  remove = (e, t) => {
    const n = e.indexOf(t);
    n > -1 && e.splice(n, 1)
  },
  hasOwnProperty = Object.prototype.hasOwnProperty,
  hasOwn = (e, t) => hasOwnProperty.call(e, t),
  isArray$3 = Array.isArray,
  isMap = e => "[object Map]" === toTypeString(e),
  isSet = e => "[object Set]" === toTypeString(e),
  isFunction = e => "function" == typeof e,
  isString = e => "string" == typeof e,
  isSymbol = e => "symbol" == typeof e,
  isObject$1 = e => null !== e && "object" == typeof e,
  isPromise$1 = e => isObject$1(e) && isFunction(e.then) && isFunction(e.catch),
  objectToString = Object.prototype.toString,
  toTypeString = e => objectToString.call(e),
  toRawType = e => toTypeString(e).slice(8, -1),
  isPlainObject = e => "[object Object]" === toTypeString(e),
  isIntegerKey = e => isString(e) && "NaN" !== e && "-" !== e[0] && "" + parseInt(e, 10) === e,
  isReservedProp = makeMap(",key,ref,ref_for,ref_key,onVnodeBeforeMount,onVnodeMounted,onVnodeBeforeUpdate,onVnodeUpdated,onVnodeBeforeUnmount,onVnodeUnmounted"),
  isBuiltInDirective = makeMap("bind,cloak,else-if,else,for,html,if,model,on,once,pre,show,slot,text,memo"),
  cacheStringFunction = e => {
    const t = Object.create(null);
    return n => t[n] || (t[n] = e(n))
  },
  camelizeRE = /-(\w)/g,
  camelize = cacheStringFunction((e => e.replace(camelizeRE, ((e, t) => t ? t.toUpperCase() : "")))),
  hyphenateRE = /\B([A-Z])/g,
  hyphenate = cacheStringFunction((e => e.replace(hyphenateRE, "-$1").toLowerCase())),
  capitalize = cacheStringFunction((e => e.charAt(0).toUpperCase() + e.slice(1))),
  toHandlerKey = cacheStringFunction((e => e ? `on${capitalize(e)}` : "")),
  hasChanged = (e, t) => !Object.is(e, t),
  invokeArrayFns$1 = (e, t) => {
    for (let n = 0; n < e.length; n++) e[n](t)
  },
  def = (e, t, n) => {
    Object.defineProperty(e, t, {
      configurable: !0,
      enumerable: !1,
      value: n
    })
  },
  toNumber = e => {
    const t = parseFloat(e);
    return isNaN(t) ? e : t
  },
  LINEFEED = "\n",
  SLOT_DEFAULT_NAME = "d",
  ON_SHOW = "onShow",
  ON_HIDE = "onHide",
  ON_LAUNCH = "onLaunch",
  ON_ERROR = "onError",
  ON_THEME_CHANGE = "onThemeChange",
  ON_PAGE_NOT_FOUND = "onPageNotFound",
  ON_UNHANDLE_REJECTION = "onUnhandledRejection",
  ON_LOAD = "onLoad",
  ON_READY = "onReady",
  ON_UNLOAD = "onUnload",
  ON_INIT = "onInit",
  ON_SAVE_EXIT_STATE = "onSaveExitState",
  ON_RESIZE = "onResize",
  ON_BACK_PRESS = "onBackPress",
  ON_PAGE_SCROLL = "onPageScroll",
  ON_TAB_ITEM_TAP = "onTabItemTap",
  ON_REACH_BOTTOM = "onReachBottom",
  ON_PULL_DOWN_REFRESH = "onPullDownRefresh",
  ON_SHARE_TIMELINE = "onShareTimeline",
  ON_ADD_TO_FAVORITES = "onAddToFavorites",
  ON_SHARE_APP_MESSAGE = "onShareAppMessage",
  ON_NAVIGATION_BAR_BUTTON_TAP = "onNavigationBarButtonTap",
  ON_NAVIGATION_BAR_SEARCH_INPUT_CLICKED = "onNavigationBarSearchInputClicked",
  ON_NAVIGATION_BAR_SEARCH_INPUT_CHANGED = "onNavigationBarSearchInputChanged",
  ON_NAVIGATION_BAR_SEARCH_INPUT_CONFIRMED = "onNavigationBarSearchInputConfirmed",
  ON_NAVIGATION_BAR_SEARCH_INPUT_FOCUS_CHANGED = "onNavigationBarSearchInputFocusChanged",
  customizeRE = /:/g;

function customizeEvent(e) {
  return camelize(e.replace(customizeRE, "-"))
}

function hasLeadingSlash(e) {
  return 0 === e.indexOf("/")
}

function addLeadingSlash(e) {
  return hasLeadingSlash(e) ? e : "/" + e
}
const invokeArrayFns = (e, t) => {
  let n;
  for (let r = 0; r < e.length; r++) n = e[r](t);
  return n
};

function once(e, t = null) {
  let n;
  return (...r) => (e && (n = e.apply(t, r), e = null), n)
}

function getValueByDataPath(e, t) {
  if (!isString(t)) return;
  const n = (t = t.replace(/\[(\d+)\]/g, ".$1")).split(".");
  let r = n[0];
  return e || (e = {}), 1 === n.length ? e[r] : getValueByDataPath(e[r], n.slice(1).join("."))
}

function sortObject(e) {
  let t = {};
  return isPlainObject(e) && Object.keys(e).sort().forEach((n => {
    const r = n;
    t[r] = e[r]
  })), Object.keys(t) ? t : e
}
const encode$1 = encodeURIComponent;

function stringifyQuery(e, t = encode$1) {
  const n = e ? Object.keys(e).map((n => {
    let r = e[n];
    return void 0 === typeof r || null === r ? r = "" : isPlainObject(r) && (r = JSON.stringify(r)), t(n) + "=" + t(r)
  })).filter((e => e.length > 0)).join("&") : null;
  return n ? `?${n}` : ""
}
const PAGE_HOOKS = [ON_INIT, ON_LOAD, ON_SHOW, ON_HIDE, ON_UNLOAD, ON_BACK_PRESS, ON_PAGE_SCROLL, ON_TAB_ITEM_TAP, ON_REACH_BOTTOM, ON_PULL_DOWN_REFRESH, ON_SHARE_TIMELINE, ON_SHARE_APP_MESSAGE, ON_ADD_TO_FAVORITES, ON_SAVE_EXIT_STATE, ON_NAVIGATION_BAR_BUTTON_TAP, ON_NAVIGATION_BAR_SEARCH_INPUT_CLICKED, ON_NAVIGATION_BAR_SEARCH_INPUT_CHANGED, ON_NAVIGATION_BAR_SEARCH_INPUT_CONFIRMED, ON_NAVIGATION_BAR_SEARCH_INPUT_FOCUS_CHANGED];

function isRootHook(e) {
  return PAGE_HOOKS.indexOf(e) > -1
}
const UniLifecycleHooks = [ON_SHOW, ON_HIDE, ON_LAUNCH, ON_ERROR, ON_THEME_CHANGE, ON_PAGE_NOT_FOUND, ON_UNHANDLE_REJECTION, ON_INIT, ON_LOAD, ON_READY, ON_UNLOAD, ON_RESIZE, ON_BACK_PRESS, ON_PAGE_SCROLL, ON_TAB_ITEM_TAP, ON_REACH_BOTTOM, ON_PULL_DOWN_REFRESH, ON_SHARE_TIMELINE, ON_ADD_TO_FAVORITES, ON_SHARE_APP_MESSAGE, ON_SAVE_EXIT_STATE, ON_NAVIGATION_BAR_BUTTON_TAP, ON_NAVIGATION_BAR_SEARCH_INPUT_CLICKED, ON_NAVIGATION_BAR_SEARCH_INPUT_CHANGED, ON_NAVIGATION_BAR_SEARCH_INPUT_CONFIRMED, ON_NAVIGATION_BAR_SEARCH_INPUT_FOCUS_CHANGED],
  MINI_PROGRAM_PAGE_RUNTIME_HOOKS = (() => ({
    onPageScroll: 1,
    onShareAppMessage: 2,
    onShareTimeline: 4
  }))();
let vueApp;
const createVueAppHooks = [];

function onCreateVueApp(e) {
  if (vueApp) return e(vueApp);
  createVueAppHooks.push(e)
}

function invokeCreateVueAppHook(e) {
  vueApp = e, createVueAppHooks.forEach((t => t(e)))
}
const E = function() {};
E.prototype = {
  on: function(e, t, n) {
    var r = this.e || (this.e = {});
    return (r[e] || (r[e] = [])).push({
      fn: t,
      ctx: n
    }), this
  },
  once: function(e, t, n) {
    var r = this;

    function o() {
      r.off(e, o), t.apply(n, arguments)
    }
    return o._ = t, this.on(e, o, n)
  },
  emit: function(e) {
    for (var t = [].slice.call(arguments, 1), n = ((this.e || (this.e = {}))[e] || []).slice(), r = 0, o = n.length; r < o; r++) n[r].fn.apply(n[r].ctx, t);
    return this
  },
  off: function(e, t) {
    var n = this.e || (this.e = {}),
      r = n[e],
      o = [];
    if (r && t)
      for (var i = 0, a = r.length; i < a; i++) r[i].fn !== t && r[i].fn._ !== t && o.push(r[i]);
    return o.length ? n[e] = o : delete n[e], this
  }
};
var E$1 = E;
const LOCALE_ZH_HANS = "zh-Hans",
  LOCALE_ZH_HANT = "zh-Hant",
  LOCALE_EN = "en",
  LOCALE_FR = "fr",
  LOCALE_ES = "es";

function include(e, t) {
  return !!t.find((t => -1 !== e.indexOf(t)))
}

function startsWith(e, t) {
  return t.find((t => 0 === e.indexOf(t)))
}

function normalizeLocale(e, t) {
  if (!e) return;
  if (e = e.trim().replace(/_/g, "-"), t && t[e]) return e;
  if ("chinese" === (e = e.toLowerCase())) return LOCALE_ZH_HANS;
  if (0 === e.indexOf("zh")) return e.indexOf("-hans") > -1 ? LOCALE_ZH_HANS : e.indexOf("-hant") > -1 || include(e, ["-tw", "-hk", "-mo", "-cht"]) ? LOCALE_ZH_HANT : LOCALE_ZH_HANS;
  const n = startsWith(e, [LOCALE_EN, LOCALE_FR, LOCALE_ES]);
  return n || void 0
}

function getBaseSystemInfo() {
  return wx.getSystemInfoSync()
}

function validateProtocolFail(e, t) {
  console.warn(`${e}: ${t}`)
}

function validateProtocol(e, t, n, r) {
  r || (r = validateProtocolFail);
  for (const o in n) {
    const i = validateProp$1(o, t[o], n[o], !hasOwn(t, o));
    isString(i) && r(e, i)
  }
}

function validateProtocols(e, t, n, r) {
  if (!n) return;
  if (!isArray$3(n)) return validateProtocol(e, t[0] || Object.create(null), n, r);
  const o = n.length,
    i = t.length;
  for (let a = 0; a < o; a++) {
    const o = n[a],
      s = Object.create(null);
    i > a && (s[o.name] = t[a]), validateProtocol(e, s, {
      [o.name]: o
    }, r)
  }
}

function validateProp$1(e, t, n, r) {
  isPlainObject(n) || (n = {
    type: n
  });
  const {
    type: o,
    required: i,
    validator: a
  } = n;
  if (i && r) return 'Missing required args: "' + e + '"';
  if (null != t || i) {
    if (null != o) {
      let n = !1;
      const r = isArray$3(o) ? o : [o],
        i = [];
      for (let e = 0; e < r.length && !n; e++) {
        const {
          valid: o,
          expectedType: a
        } = assertType$1(t, r[e]);
        i.push(a || ""), n = o
      }
      if (!n) return getInvalidTypeMessage$1(e, t, i)
    }
    return a ? a(t) : void 0
  }
}
const isSimpleType$1 = makeMap("String,Number,Boolean,Function,Symbol");

function assertType$1(e, t) {
  let n;
  const r = getType$1(t);
  if (isSimpleType$1(r)) {
    const o = typeof e;
    n = o === r.toLowerCase(), n || "object" !== o || (n = e instanceof t)
  } else n = "Object" === r ? isObject$1(e) : "Array" === r ? isArray$3(e) : e instanceof t;
  return {
    valid: n,
    expectedType: r
  }
}

function getInvalidTypeMessage$1(e, t, n) {
  let r = `Invalid args: type check failed for args "${e}". Expected ${n.map(capitalize).join(", ")}`;
  const o = n[0],
    i = toRawType(t),
    a = styleValue$1(t, o),
    s = styleValue$1(t, i);
  return 1 === n.length && isExplicable$1(o) && !isBoolean$1(o, i) && (r += ` with value ${a}`), r += `, got ${i} `, isExplicable$1(i) && (r += `with value ${s}.`), r
}

function getType$1(e) {
  const t = e && e.toString().match(/^\s*function (\w+)/);
  return t ? t[1] : ""
}

function styleValue$1(e, t) {
  return "String" === t ? `"${e}"` : "Number" === t ? `${Number(e)}` : `${e}`
}

function isExplicable$1(e) {
  return ["string", "number", "boolean"].some((t => e.toLowerCase() === t))
}

function isBoolean$1(...e) {
  return e.some((e => "boolean" === e.toLowerCase()))
}

function tryCatch(e) {
  return function() {
    try {
      return e.apply(e, arguments)
    } catch (e) {
      console.error(e)
    }
  }
}
let invokeCallbackId = 1;
const invokeCallbacks = {};

function addInvokeCallback(e, t, n, r = !1) {
  return invokeCallbacks[e] = {
    name: t,
    keepAlive: r,
    callback: n
  }, e
}

function invokeCallback(e, t, n) {
  if ("number" == typeof e) {
    const r = invokeCallbacks[e];
    if (r) return r.keepAlive || delete invokeCallbacks[e], r.callback(t, n)
  }
  return t
}
const API_SUCCESS = "success",
  API_FAIL = "fail",
  API_COMPLETE = "complete";

function getApiCallbacks(e) {
  const t = {};
  for (const n in e) {
    const r = e[n];
    isFunction(r) && (t[n] = tryCatch(r), delete e[n])
  }
  return t
}

function normalizeErrMsg$1(e, t) {
  return e && -1 !== e.indexOf(":fail") ? t + e.substring(e.indexOf(":fail")) : t + ":ok"
}

function createAsyncApiCallback(e, t = {}, {
  beforeAll: n,
  beforeSuccess: r
} = {}) {
  isPlainObject(t) || (t = {});
  const {
    success: o,
    fail: i,
    complete: a
  } = getApiCallbacks(t), s = isFunction(o), c = isFunction(i), l = isFunction(a), u = invokeCallbackId++;
  return addInvokeCallback(u, e, (u => {
    (u = u || {}).errMsg = normalizeErrMsg$1(u.errMsg, e), isFunction(n) && n(u), u.errMsg === e + ":ok" ? (isFunction(r) && r(u, t), s && o(u)) : c && i(u), l && a(u)
  })), u
}
const HOOK_SUCCESS = "success",
  HOOK_FAIL = "fail",
  HOOK_COMPLETE = "complete",
  globalInterceptors = {},
  scopedInterceptors = {};

function wrapperHook(e) {
  return function(t) {
    return e(t) || t
  }
}

function queue$1(e, t) {
  let n = !1;
  for (let r = 0; r < e.length; r++) {
    const o = e[r];
    if (n) n = Promise.resolve(wrapperHook(o));
    else {
      const e = o(t);
      if (isPromise$1(e) && (n = Promise.resolve(e)), !1 === e) return {
        then() {},
        catch () {}
      }
    }
  }
  return n || {
    then: e => e(t),
    catch () {}
  }
}

function wrapperOptions(e, t = {}) {
  return [HOOK_SUCCESS, HOOK_FAIL, HOOK_COMPLETE].forEach((n => {
    const r = e[n];
    if (!isArray$3(r)) return;
    const o = t[n];
    t[n] = function(e) {
      queue$1(r, e).then((e => isFunction(o) && o(e) || e))
    }
  })), t
}

function wrapperReturnValue(e, t) {
  const n = [];
  isArray$3(globalInterceptors.returnValue) && n.push(...globalInterceptors.returnValue);
  const r = scopedInterceptors[e];
  return r && isArray$3(r.returnValue) && n.push(...r.returnValue), n.forEach((e => {
    t = e(t) || t
  })), t
}

function getApiInterceptorHooks(e) {
  const t = Object.create(null);
  Object.keys(globalInterceptors).forEach((e => {
    "returnValue" !== e && (t[e] = globalInterceptors[e].slice())
  }));
  const n = scopedInterceptors[e];
  return n && Object.keys(n).forEach((e => {
    "returnValue" !== e && (t[e] = (t[e] || []).concat(n[e]))
  })), t
}

function invokeApi(e, t, n, r) {
  const o = getApiInterceptorHooks(e);
  if (o && Object.keys(o).length) {
    if (isArray$3(o.invoke)) {
      return queue$1(o.invoke, n).then((e => t(wrapperOptions(o, e), ...r)))
    }
    return t(wrapperOptions(o, n), ...r)
  }
  return t(n, ...r)
}

function hasCallback(e) {
  return !(!isPlainObject(e) || ![API_SUCCESS, API_FAIL, API_COMPLETE].find((t => isFunction(e[t]))))
}

function handlePromise(e) {
  return e
}

function promisify$1(e, t) {
  return (n = {}, ...r) => hasCallback(n) ? wrapperReturnValue(e, invokeApi(e, t, n, r)) : wrapperReturnValue(e, handlePromise(new Promise(((o, i) => {
    invokeApi(e, t, extend(n, {
      success: o,
      fail: i
    }), r)
  }))))
}

function formatApiArgs(e, t) {
  const n = e[0];
  if (!t || !isPlainObject(t.formatArgs) && isPlainObject(n)) return;
  const r = t.formatArgs,
    o = Object.keys(r);
  for (let t = 0; t < o.length; t++) {
    const i = o[t],
      a = r[i];
    if (isFunction(a)) {
      const t = a(e[0][i], n);
      if (isString(t)) return t
    } else hasOwn(n, i) || (n[i] = a)
  }
}

function invokeSuccess(e, t, n) {
  return invokeCallback(e, extend(n || {}, {
    errMsg: t + ":ok"
  }))
}

function invokeFail(e, t, n, r) {
  return invokeCallback(e, extend({
    errMsg: t + ":fail" + (n ? " " + n : "")
  }, r))
}

function beforeInvokeApi(e, t, n, r) {
  if (validateProtocols(e, t, n), r && r.beforeInvoke) {
    const e = r.beforeInvoke(t);
    if (isString(e)) return e
  }
  const o = formatApiArgs(t, r);
  if (o) return o
}

function normalizeErrMsg(e) {
  return !e || isString(e) ? e : e.stack ? (console.error(e.message + LINEFEED + e.stack), e.message) : e
}

function wrapperTaskApi(e, t, n, r) {
  return o => {
    const i = createAsyncApiCallback(e, o, r),
      a = beforeInvokeApi(e, [o], n, r);
    return a ? invokeFail(i, e, a) : t(o, {
      resolve: t => invokeSuccess(i, e, t),
      reject: (t, n) => invokeFail(i, e, normalizeErrMsg(t), n)
    })
  }
}

function wrapperSyncApi(e, t, n, r) {
  return (...o) => {
    const i = beforeInvokeApi(e, o, n, r);
    if (i) throw new Error(i);
    return t.apply(null, o)
  }
}

function wrapperAsyncApi(e, t, n, r) {
  return wrapperTaskApi(e, t, n, r)
}

function defineSyncApi(e, t, n, r) {
  return wrapperSyncApi(e, t, n, r)
}

function defineAsyncApi(e, t, n, r) {
  return promisify$1(e, wrapperAsyncApi(e, t, n, r))
}
const API_UPX2PX = "upx2px",
  Upx2pxProtocol = [{
    name: "upx",
    type: [Number, String],
    required: !0
  }],
  EPS = 1e-4,
  BASE_DEVICE_WIDTH = 750;
let isIOS = !1,
  deviceWidth = 0,
  deviceDPR = 0;

function checkDeviceWidth() {
  const {
    platform: e,
    pixelRatio: t,
    windowWidth: n
  } = getBaseSystemInfo();
  deviceWidth = n, deviceDPR = t, isIOS = "ios" === e
}
const upx2px = defineSyncApi(API_UPX2PX, ((e, t) => {
    if (0 === deviceWidth && checkDeviceWidth(), 0 === (e = Number(e))) return 0;
    let n = e / BASE_DEVICE_WIDTH * (t || deviceWidth);
    return n < 0 && (n = -n), n = Math.floor(n + EPS), 0 === n && (n = 1 !== deviceDPR && isIOS ? .5 : 1), e < 0 ? -n : n
  }), Upx2pxProtocol),
  API_ADD_INTERCEPTOR = "addInterceptor",
  API_REMOVE_INTERCEPTOR = "removeInterceptor",
  AddInterceptorProtocol = [{
    name: "method",
    type: [String, Object],
    required: !0
  }],
  RemoveInterceptorProtocol = AddInterceptorProtocol;

function mergeInterceptorHook(e, t) {
  Object.keys(t).forEach((n => {
    isFunction(t[n]) && (e[n] = mergeHook(e[n], t[n]))
  }))
}

function removeInterceptorHook(e, t) {
  e && t && Object.keys(t).forEach((n => {
    const r = e[n],
      o = t[n];
    isArray$3(r) && isFunction(o) && remove(r, o)
  }))
}

function mergeHook(e, t) {
  const n = t ? e ? e.concat(t) : isArray$3(t) ? t : [t] : e;
  return n ? dedupeHooks(n) : n
}

function dedupeHooks(e) {
  const t = [];
  for (let n = 0; n < e.length; n++) - 1 === t.indexOf(e[n]) && t.push(e[n]);
  return t
}
const addInterceptor = defineSyncApi(API_ADD_INTERCEPTOR, ((e, t) => {
    isString(e) && isPlainObject(t) ? mergeInterceptorHook(scopedInterceptors[e] || (scopedInterceptors[e] = {}), t) : isPlainObject(e) && mergeInterceptorHook(globalInterceptors, e)
  }), AddInterceptorProtocol),
  removeInterceptor = defineSyncApi(API_REMOVE_INTERCEPTOR, ((e, t) => {
    isString(e) ? isPlainObject(t) ? removeInterceptorHook(scopedInterceptors[e], t) : delete scopedInterceptors[e] : isPlainObject(e) && removeInterceptorHook(globalInterceptors, e)
  }), RemoveInterceptorProtocol),
  interceptors = {},
  API_ON = "$on",
  OnProtocol = [{
    name: "event",
    type: String,
    required: !0
  }, {
    name: "callback",
    type: Function,
    required: !0
  }],
  API_ONCE = "$once",
  OnceProtocol = OnProtocol,
  API_OFF = "$off",
  OffProtocol = [{
    name: "event",
    type: [String, Array]
  }, {
    name: "callback",
    type: Function
  }],
  API_EMIT = "$emit",
  EmitProtocol = [{
    name: "event",
    type: String,
    required: !0
  }],
  emitter = new E$1,
  $on = defineSyncApi(API_ON, ((e, t) => (emitter.on(e, t), () => emitter.off(e, t))), OnProtocol),
  $once = defineSyncApi(API_ONCE, ((e, t) => (emitter.once(e, t), () => emitter.off(e, t))), OnceProtocol),
  $off = defineSyncApi(API_OFF, ((e, t) => {
    e ? (isArray$3(e) || (e = [e]), e.forEach((e => emitter.off(e, t)))) : emitter.e = {}
  }), OffProtocol),
  $emit = defineSyncApi(API_EMIT, ((e, ...t) => {
    emitter.emit(e, ...t)
  }), EmitProtocol);
let cid, cidErrMsg, enabled;

function normalizePushMessage(e) {
  try {
    return JSON.parse(e)
  } catch (e) {}
  return e
}

function invokePushCallback(e) {
  if ("enabled" === e.type) enabled = !0;
  else if ("clientId" === e.type) cid = e.cid, cidErrMsg = e.errMsg, invokeGetPushCidCallbacks(cid, e.errMsg);
  else if ("pushMsg" === e.type) {
    const t = {
      type: "receive",
      data: normalizePushMessage(e.message)
    };
    for (let e = 0; e < onPushMessageCallbacks.length; e++) {
      if ((0, onPushMessageCallbacks[e])(t), t.stopped) break
    }
  } else "click" === e.type && onPushMessageCallbacks.forEach((t => {
    t({
      type: "click",
      data: normalizePushMessage(e.message)
    })
  }))
}
const getPushCidCallbacks = [];

function invokeGetPushCidCallbacks(e, t) {
  getPushCidCallbacks.forEach((n => {
    n(e, t)
  })), getPushCidCallbacks.length = 0
}
const API_GET_PUSH_CLIENT_ID = "getPushClientId",
  getPushClientId = defineAsyncApi(API_GET_PUSH_CLIENT_ID, ((e, {
    resolve: t,
    reject: n
  }) => {
    Promise.resolve().then((() => {
      void 0 === enabled && (enabled = !1, cid = "", cidErrMsg = "unipush is not enabled"), getPushCidCallbacks.push(((e, r) => {
        e ? t({
          cid: e
        }) : n(r)
      })), void 0 !== cid && invokeGetPushCidCallbacks(cid, cidErrMsg)
    }))
  })),
  onPushMessageCallbacks = [],
  onPushMessage = e => {
    -1 === onPushMessageCallbacks.indexOf(e) && onPushMessageCallbacks.push(e)
  },
  offPushMessage = e => {
    if (e) {
      const t = onPushMessageCallbacks.indexOf(e);
      t > -1 && onPushMessageCallbacks.splice(t, 1)
    } else onPushMessageCallbacks.length = 0
  },
  SYNC_API_RE = /^\$|getLocale|setLocale|sendNativeEvent|restoreGlobal|requireGlobal|getCurrentSubNVue|getMenuButtonBoundingClientRect|^report|interceptors|Interceptor$|getSubNVueById|requireNativePlugin|upx2px|hideKeyboard|canIUse|^create|Sync$|Manager$|base64ToArrayBuffer|arrayBufferToBase64|getDeviceInfo|getAppBaseInfo|getWindowInfo|getSystemSetting|getAppAuthorizeSetting/,
  CONTEXT_API_RE = /^create|Manager$/,
  CONTEXT_API_RE_EXC = ["createBLEConnection"],
  ASYNC_API = ["createBLEConnection"],
  CALLBACK_API_RE = /^on|^off/;

function isContextApi(e) {
  return CONTEXT_API_RE.test(e) && -1 === CONTEXT_API_RE_EXC.indexOf(e)
}

function isSyncApi(e) {
  return SYNC_API_RE.test(e) && -1 === ASYNC_API.indexOf(e)
}

function isCallbackApi(e) {
  return CALLBACK_API_RE.test(e) && "onPush" !== e
}

function shouldPromise(e) {
  return !(isContextApi(e) || isSyncApi(e) || isCallbackApi(e))
}

function promisify(e, t) {
  return shouldPromise(e) && isFunction(t) ? function(n = {}, ...r) {
    return isFunction(n.success) || isFunction(n.fail) || isFunction(n.complete) ? wrapperReturnValue(e, invokeApi(e, t, n, r)) : wrapperReturnValue(e, handlePromise(new Promise(((o, i) => {
      invokeApi(e, t, extend({}, n, {
        success: o,
        fail: i
      }), r)
    }))))
  } : t
}
Promise.prototype.finally || (Promise.prototype.finally = function(e) {
  const t = this.constructor;
  return this.then((n => t.resolve(e && e()).then((() => n))), (n => t.resolve(e && e()).then((() => {
    throw n
  }))))
});
const CALLBACKS = ["success", "fail", "cancel", "complete"];

function initWrapper(e) {
  function t(e, t, n) {
    return function(o) {
      return t(r(e, o, n))
    }
  }

  function n(e, n, r = {}, o = {}, i = !1) {
    if (isPlainObject(n)) {
      const a = !0 === i ? n : {};
      isFunction(r) && (r = r(n, a) || {});
      for (const s in n)
        if (hasOwn(r, s)) {
          let t = r[s];
          isFunction(t) && (t = t(n[s], n, a)), t ? isString(t) ? a[t] = n[s] : isPlainObject(t) && (a[t.name ? t.name : s] = t.value) : console.warn(`微信小程序 ${e} 暂不支持 ${s}`)
        } else if (-1 !== CALLBACKS.indexOf(s)) {
        const r = n[s];
        isFunction(r) && (a[s] = t(e, r, o))
      } else i || hasOwn(a, s) || (a[s] = n[s]);
      return a
    }
    return isFunction(n) && (n = t(e, n, o)), n
  }

  function r(t, r, o, i = !1) {
    return isFunction(e.returnValue) && (r = e.returnValue(t, r)), n(t, r, o, {}, i)
  }
  return function(t, o) {
    if (!hasOwn(e, t)) return o;
    const i = e[t];
    return i ? function(e, o) {
      let a = i;
      isFunction(i) && (a = i(e));
      const s = [e = n(t, e, a.args, a.returnValue)];
      void 0 !== o && s.push(o);
      const c = wx[a.name || t].apply(wx, s);
      return isSyncApi(t) ? r(t, c, a.returnValue, isContextApi(t)) : c
    } : function() {
      console.error(`微信小程序 暂不支持${t}`)
    }
  }
}
const getLocale = () => {
    const e = getApp({
      allowDefault: !0
    });
    return e && e.$vm ? e.$vm.$locale : normalizeLocale(wx.getSystemInfoSync().language) || LOCALE_EN
  },
  setLocale = e => {
    const t = getApp();
    if (!t) return !1;
    return t.$vm.$locale !== e && (t.$vm.$locale = e, onLocaleChangeCallbacks.forEach((t => t({
      locale: e
    }))), !0)
  },
  onLocaleChangeCallbacks = [],
  onLocaleChange = e => {
    -1 === onLocaleChangeCallbacks.indexOf(e) && onLocaleChangeCallbacks.push(e)
  };
"undefined" != typeof global && (global.getLocale = getLocale);
const baseApis = {
  $on: $on,
  $off: $off,
  $once: $once,
  $emit: $emit,
  upx2px: upx2px,
  interceptors: interceptors,
  addInterceptor: addInterceptor,
  removeInterceptor: removeInterceptor,
  onCreateVueApp: onCreateVueApp,
  invokeCreateVueAppHook: invokeCreateVueAppHook,
  getLocale: getLocale,
  setLocale: setLocale,
  onLocaleChange: onLocaleChange,
  getPushClientId: getPushClientId,
  onPushMessage: onPushMessage,
  offPushMessage: offPushMessage,
  invokePushCallback: invokePushCallback
};

function initUni(e, t) {
  const n = initWrapper(t);
  return new Proxy({}, {
    get: (t, r) => hasOwn(t, r) ? t[r] : hasOwn(e, r) ? promisify(r, e[r]) : hasOwn(baseApis, r) ? promisify(r, baseApis[r]) : promisify(r, n(r, wx[r]))
  })
}

function initGetProvider(e) {
  return function({
    service: t,
    success: n,
    fail: r,
    complete: o
  }) {
    let i;
    e[t] ? (i = {
      errMsg: "getProvider:ok",
      service: t,
      provider: e[t]
    }, isFunction(n) && n(i)) : (i = {
      errMsg: "getProvider:fail:服务[" + t + "]不存在"
    }, isFunction(r) && r(i)), isFunction(o) && o(i)
  }
}
const UUID_KEY = "__DC_STAT_UUID";
let deviceId;

function useDeviceId(e = wx) {
  return function(t, n) {
    deviceId = deviceId || e.getStorageSync(UUID_KEY), deviceId || (deviceId = Date.now() + "" + Math.floor(1e7 * Math.random()), wx.setStorage({
      key: UUID_KEY,
      data: deviceId
    })), n.deviceId = deviceId
  }
}

function addSafeAreaInsets(e, t) {
  if (e.safeArea) {
    const n = e.safeArea;
    t.safeAreaInsets = {
      top: n.top,
      left: n.left,
      right: e.windowWidth - n.right,
      bottom: e.screenHeight - n.bottom
    }
  }
}

function populateParameters(e, t) {
  const {
    brand: n = "",
    model: r = "",
    system: o = "",
    language: i = "",
    theme: a,
    version: s,
    platform: c,
    fontSizeSetting: l,
    SDKVersion: u,
    pixelRatio: p,
    deviceOrientation: d
  } = e;
  let f = "",
    h = "";
  f = o.split(" ")[0] || "", h = o.split(" ")[1] || "";
  let m = s,
    g = getGetDeviceType(e, r),
    v = getDeviceBrand(n),
    y = getHostName(e),
    b = d,
    x = p,
    k = u;
  const _ = i.replace(/_/g, "-"),
    w = {
      appId: "wxc53e069917cafc6a",
      appName: "片刻留光",
      appVersion: "1.0.0",
      appVersionCode: "100",
      appLanguage: getAppLanguage(_),
      uniCompileVersion: "3.5.3",
      uniRuntimeVersion: "3.5.3",
      uniPlatform: {}.UNI_SUB_PLATFORM || "mp-weixin",
      deviceBrand: v,
      deviceModel: r,
      deviceType: g,
      devicePixelRatio: x,
      deviceOrientation: b,
      osName: f.toLocaleLowerCase(),
      osVersion: h,
      hostTheme: a,
      hostVersion: m,
      hostLanguage: _,
      hostName: y,
      hostSDKVersion: k,
      hostFontSizeSetting: l,
      windowTop: 0,
      windowBottom: 0,
      osLanguage: void 0,
      osTheme: void 0,
      ua: void 0,
      hostPackageName: void 0,
      browserName: void 0,
      browserVersion: void 0
    };
  extend(t, w)
}

function getGetDeviceType(e, t) {
  let n = e.deviceType || "phone";
  {
    const e = {
        ipad: "pad",
        windows: "pc",
        mac: "pc"
      },
      r = Object.keys(e),
      o = t.toLocaleLowerCase();
    for (let t = 0; t < r.length; t++) {
      const i = r[t];
      if (-1 !== o.indexOf(i)) {
        n = e[i];
        break
      }
    }
  }
  return n
}

function getDeviceBrand(e) {
  let t = e;
  return t && (t = t.toLocaleLowerCase()), t
}

function getAppLanguage(e) {
  return getLocale ? getLocale() : e
}

function getHostName(e) {
  let t = e.hostName || "WeChat";
  return e.environment ? t = e.environment : e.host && e.host.env && (t = e.host.env), t
}
const getSystemInfo = {
    returnValue: (e, t) => {
      addSafeAreaInsets(e, t), useDeviceId()(e, t), populateParameters(e, t)
    }
  },
  getSystemInfoSync = getSystemInfo,
  redirectTo = {},
  previewImage = {
    args(e, t) {
      let n = parseInt(e.current);
      if (isNaN(n)) return;
      const r = e.urls;
      if (!isArray$3(r)) return;
      const o = r.length;
      return o ? (n < 0 ? n = 0 : n >= o && (n = o - 1), n > 0 ? (t.current = r[n], t.urls = r.filter(((e, t) => !(t < n) || e !== r[n]))) : t.current = r[0], {
        indicator: !1,
        loop: !1
      }) : void 0
    }
  },
  showActionSheet = {
    args(e, t) {
      t.alertText = e.title
    }
  },
  getDeviceInfo = {
    returnValue: (e, t) => {
      const {
        brand: n,
        model: r
      } = e;
      let o = getGetDeviceType(e, r),
        i = getDeviceBrand(n);
      useDeviceId()(e, t), t = sortObject(extend(t, {
        deviceType: o,
        deviceBrand: i,
        deviceModel: r
      }))
    }
  },
  getAppBaseInfo = {
    returnValue: (e, t) => {
      const {
        version: n,
        language: r,
        SDKVersion: o,
        theme: i
      } = e;
      let a = getHostName(e),
        s = r.replace(/_/g, "-");
      t = sortObject(extend(t, {
        hostVersion: n,
        hostLanguage: s,
        hostName: a,
        hostSDKVersion: o,
        hostTheme: i,
        appId: "wxc53e069917cafc6a",
        appName: "片刻留光",
        appVersion: "1.0.0",
        appVersionCode: "100",
        appLanguage: getAppLanguage(s)
      }))
    }
  },
  getWindowInfo = {
    returnValue: (e, t) => {
      addSafeAreaInsets(e, t), t = sortObject(extend(t, {
        windowTop: 0,
        windowBottom: 0
      }))
    }
  },
  getAppAuthorizeSetting = {
    returnValue: function(e, t) {
      const {
        locationReducedAccuracy: n
      } = e;
      t.locationAccuracy = "unsupported", !0 === n ? t.locationAccuracy = "reduced" : !1 === n && (t.locationAccuracy = "full")
    }
  },
  mocks$1 = ["__route__", "__wxExparserNodeId__", "__wxWebviewId__"],
  getProvider = initGetProvider({
    oauth: ["weixin"],
    share: ["weixin"],
    payment: ["wxpay"],
    push: ["weixin"]
  });

function initComponentMocks(e) {
  const t = Object.create(null);
  return mocks$1.forEach((n => {
    t[n] = e[n]
  })), t
}

function createSelectorQuery() {
  const e = wx.createSelectorQuery(),
    t = e.in;
  return e.in = function(e) {
    return t.call(this, initComponentMocks(e))
  }, e
}
var shims = Object.freeze({
    __proto__: null,
    getProvider: getProvider,
    createSelectorQuery: createSelectorQuery
  }),
  protocols = Object.freeze({
    __proto__: null,
    redirectTo: redirectTo,
    previewImage: previewImage,
    getSystemInfo: getSystemInfo,
    getSystemInfoSync: getSystemInfoSync,
    showActionSheet: showActionSheet,
    getDeviceInfo: getDeviceInfo,
    getAppBaseInfo: getAppBaseInfo,
    getWindowInfo: getWindowInfo,
    getAppAuthorizeSetting: getAppAuthorizeSetting
  }),
  index$1 = initUni(shims, protocols);

function warn(e, ...t) {
  console.warn(`[Vue warn] ${e}`, ...t)
}
let activeEffectScope$1;
class EffectScope {
  constructor(e = !1) {
    this.active = !0, this.effects = [], this.cleanups = [], !e && activeEffectScope$1 && (this.parent = activeEffectScope$1, this.index = (activeEffectScope$1.scopes || (activeEffectScope$1.scopes = [])).push(this) - 1)
  }
  run(e) {
    if (this.active) {
      const t = activeEffectScope$1;
      try {
        return activeEffectScope$1 = this, e()
      } finally {
        activeEffectScope$1 = t
      }
    } else warn("cannot run an inactive effect scope.")
  }
  on() {
    activeEffectScope$1 = this
  }
  off() {
    activeEffectScope$1 = this.parent
  }
  stop(e) {
    if (this.active) {
      let t, n;
      for (t = 0, n = this.effects.length; t < n; t++) this.effects[t].stop();
      for (t = 0, n = this.cleanups.length; t < n; t++) this.cleanups[t]();
      if (this.scopes)
        for (t = 0, n = this.scopes.length; t < n; t++) this.scopes[t].stop(!0);
      if (this.parent && !e) {
        const e = this.parent.scopes.pop();
        e && e !== this && (this.parent.scopes[this.index] = e, e.index = this.index)
      }
      this.active = !1
    }
  }
}

function effectScope(e) {
  return new EffectScope(e)
}

function recordEffectScope$1(e, t = activeEffectScope$1) {
  t && t.active && t.effects.push(e)
}
const createDep$1 = e => {
    const t = new Set(e);
    return t.w = 0, t.n = 0, t
  },
  wasTracked$1 = e => (e.w & trackOpBit$1) > 0,
  newTracked$1 = e => (e.n & trackOpBit$1) > 0,
  initDepMarkers$1 = ({
    deps: e
  }) => {
    if (e.length)
      for (let t = 0; t < e.length; t++) e[t].w |= trackOpBit$1
  },
  finalizeDepMarkers$1 = e => {
    const {
      deps: t
    } = e;
    if (t.length) {
      let n = 0;
      for (let r = 0; r < t.length; r++) {
        const o = t[r];
        wasTracked$1(o) && !newTracked$1(o) ? o.delete(e) : t[n++] = o, o.w &= ~trackOpBit$1, o.n &= ~trackOpBit$1
      }
      t.length = n
    }
  },
  targetMap = new WeakMap;
let effectTrackDepth$1 = 0,
  trackOpBit$1 = 1;
const maxMarkerBits$1 = 30;
let activeEffect$1;
const ITERATE_KEY = Symbol("iterate"),
  MAP_KEY_ITERATE_KEY = Symbol("Map key iterate");
class ReactiveEffect$1 {
  constructor(e, t = null, n) {
    this.fn = e, this.scheduler = t, this.active = !0, this.deps = [], this.parent = void 0, recordEffectScope$1(this, n)
  }
  run() {
    if (!this.active) return this.fn();
    let e = activeEffect$1,
      t = shouldTrack$1;
    for (; e;) {
      if (e === this) return;
      e = e.parent
    }
    try {
      return this.parent = activeEffect$1, activeEffect$1 = this, shouldTrack$1 = !0, trackOpBit$1 = 1 << ++effectTrackDepth$1, effectTrackDepth$1 <= maxMarkerBits$1 ? initDepMarkers$1(this) : cleanupEffect$1(this), this.fn()
    } finally {
      effectTrackDepth$1 <= maxMarkerBits$1 && finalizeDepMarkers$1(this), trackOpBit$1 = 1 << --effectTrackDepth$1, activeEffect$1 = this.parent, shouldTrack$1 = t, this.parent = void 0, this.deferStop && this.stop()
    }
  }
  stop() {
    activeEffect$1 === this ? this.deferStop = !0 : this.active && (cleanupEffect$1(this), this.onStop && this.onStop(), this.active = !1)
  }
}

function cleanupEffect$1(e) {
  const {
    deps: t
  } = e;
  if (t.length) {
    for (let n = 0; n < t.length; n++) t[n].delete(e);
    t.length = 0
  }
}
let shouldTrack$1 = !0;
const trackStack = [];

function pauseTracking() {
  trackStack.push(shouldTrack$1), shouldTrack$1 = !1
}

function resetTracking() {
  const e = trackStack.pop();
  shouldTrack$1 = void 0 === e || e
}

function track(e, t, n) {
  if (shouldTrack$1 && activeEffect$1) {
    let r = targetMap.get(e);
    r || targetMap.set(e, r = new Map);
    let o = r.get(n);
    o || r.set(n, o = createDep$1());
    trackEffects$1(o, {
      effect: activeEffect$1,
      target: e,
      type: t,
      key: n
    })
  }
}

function trackEffects$1(e, t) {
  let n = !1;
  effectTrackDepth$1 <= maxMarkerBits$1 ? newTracked$1(e) || (e.n |= trackOpBit$1, n = !wasTracked$1(e)) : n = !e.has(activeEffect$1), n && (e.add(activeEffect$1), activeEffect$1.deps.push(e), activeEffect$1.onTrack && activeEffect$1.onTrack(Object.assign({
    effect: activeEffect$1
  }, t)))
}

function trigger(e, t, n, r, o, i) {
  const a = targetMap.get(e);
  if (!a) return;
  let s = [];
  if ("clear" === t) s = [...a.values()];
  else if ("length" === n && isArray$3(e)) a.forEach(((e, t) => {
    ("length" === t || t >= r) && s.push(e)
  }));
  else switch (void 0 !== n && s.push(a.get(n)), t) {
    case "add":
      isArray$3(e) ? isIntegerKey(n) && s.push(a.get("length")) : (s.push(a.get(ITERATE_KEY)), isMap(e) && s.push(a.get(MAP_KEY_ITERATE_KEY)));
      break;
    case "delete":
      isArray$3(e) || (s.push(a.get(ITERATE_KEY)), isMap(e) && s.push(a.get(MAP_KEY_ITERATE_KEY)));
      break;
    case "set":
      isMap(e) && s.push(a.get(ITERATE_KEY))
  }
  const c = {
    target: e,
    type: t,
    key: n,
    newValue: r,
    oldValue: o,
    oldTarget: i
  };
  if (1 === s.length) s[0] && triggerEffects$1(s[0], c);
  else {
    const e = [];
    for (const t of s) t && e.push(...t);
    triggerEffects$1(createDep$1(e), c)
  }
}

function triggerEffects$1(e, t) {
  const n = isArray$3(e) ? e : [...e];
  for (const e of n) e.computed && triggerEffect$1(e, t);
  for (const e of n) e.computed || triggerEffect$1(e, t)
}

function triggerEffect$1(e, t) {
  (e !== activeEffect$1 || e.allowRecurse) && (e.onTrigger && e.onTrigger(extend({
    effect: e
  }, t)), e.scheduler ? e.scheduler() : e.run())
}
const isNonTrackableKeys = makeMap("__proto__,__v_isRef,__isVue"),
  builtInSymbols = new Set(Object.getOwnPropertyNames(Symbol).filter((e => "arguments" !== e && "caller" !== e)).map((e => Symbol[e])).filter(isSymbol)),
  get = createGetter(),
  shallowGet = createGetter(!1, !0),
  readonlyGet = createGetter(!0),
  shallowReadonlyGet = createGetter(!0, !0),
  arrayInstrumentations = createArrayInstrumentations();

function createArrayInstrumentations() {
  const e = {};
  return ["includes", "indexOf", "lastIndexOf"].forEach((t => {
    e[t] = function(...e) {
      const n = toRaw$1(this);
      for (let e = 0, t = this.length; e < t; e++) track(n, "get", e + "");
      const r = n[t](...e);
      return -1 === r || !1 === r ? n[t](...e.map(toRaw$1)) : r
    }
  })), ["push", "pop", "shift", "unshift", "splice"].forEach((t => {
    e[t] = function(...e) {
      pauseTracking();
      const n = toRaw$1(this)[t].apply(this, e);
      return resetTracking(), n
    }
  })), e
}

function createGetter(e = !1, t = !1) {
  return function(n, r, o) {
    if ("__v_isReactive" === r) return !e;
    if ("__v_isReadonly" === r) return e;
    if ("__v_isShallow" === r) return t;
    if ("__v_raw" === r && o === (e ? t ? shallowReadonlyMap : readonlyMap : t ? shallowReactiveMap : reactiveMap).get(n)) return n;
    const i = isArray$3(n);
    if (!e && i && hasOwn(arrayInstrumentations, r)) return Reflect.get(arrayInstrumentations, r, o);
    const a = Reflect.get(n, r, o);
    return (isSymbol(r) ? builtInSymbols.has(r) : isNonTrackableKeys(r)) ? a : (e || track(n, "get", r), t ? a : isRef(a) ? i && isIntegerKey(r) ? a : a.value : isObject$1(a) ? e ? readonly(a) : reactive(a) : a)
  }
}
const set$1 = createSetter(),
  shallowSet = createSetter(!0);

function createSetter(e = !1) {
  return function(t, n, r, o) {
    let i = t[n];
    if (isReadonly(i) && isRef(i) && !isRef(r)) return !1;
    if (!e && !isReadonly(r) && (isShallow(r) || (r = toRaw$1(r), i = toRaw$1(i)), !isArray$3(t) && isRef(i) && !isRef(r))) return i.value = r, !0;
    const a = isArray$3(t) && isIntegerKey(n) ? Number(n) < t.length : hasOwn(t, n),
      s = Reflect.set(t, n, r, o);
    return t === toRaw$1(o) && (a ? hasChanged(r, i) && trigger(t, "set", n, r, i) : trigger(t, "add", n, r)), s
  }
}

function deleteProperty(e, t) {
  const n = hasOwn(e, t),
    r = e[t],
    o = Reflect.deleteProperty(e, t);
  return o && n && trigger(e, "delete", t, void 0, r), o
}

function has$3(e, t) {
  const n = Reflect.has(e, t);
  return isSymbol(t) && builtInSymbols.has(t) || track(e, "has", t), n
}

function ownKeys(e) {
  return track(e, "iterate", isArray$3(e) ? "length" : ITERATE_KEY), Reflect.ownKeys(e)
}
const mutableHandlers = {
    get: get,
    set: set$1,
    deleteProperty: deleteProperty,
    has: has$3,
    ownKeys: ownKeys
  },
  readonlyHandlers = {
    get: readonlyGet,
    set: (e, t) => (warn(`Set operation on key "${String(t)}" failed: target is readonly.`, e), !0),
    deleteProperty: (e, t) => (warn(`Delete operation on key "${String(t)}" failed: target is readonly.`, e), !0)
  },
  shallowReactiveHandlers = extend({}, mutableHandlers, {
    get: shallowGet,
    set: shallowSet
  }),
  shallowReadonlyHandlers = extend({}, readonlyHandlers, {
    get: shallowReadonlyGet
  }),
  toShallow = e => e,
  getProto = e => Reflect.getPrototypeOf(e);

function get$1(e, t, n = !1, r = !1) {
  const o = toRaw$1(e = e.__v_raw),
    i = toRaw$1(t);
  n || (t !== i && track(o, "get", t), track(o, "get", i));
  const {
    has: a
  } = getProto(o), s = r ? toShallow : n ? toReadonly : toReactive;
  return a.call(o, t) ? s(e.get(t)) : a.call(o, i) ? s(e.get(i)) : void(e !== o && e.get(t))
}

function has$1$1(e, t = !1) {
  const n = this.__v_raw,
    r = toRaw$1(n),
    o = toRaw$1(e);
  return t || (e !== o && track(r, "has", e), track(r, "has", o)), e === o ? n.has(e) : n.has(e) || n.has(o)
}

function size(e, t = !1) {
  return e = e.__v_raw, !t && track(toRaw$1(e), "iterate", ITERATE_KEY), Reflect.get(e, "size", e)
}

function add(e) {
  e = toRaw$1(e);
  const t = toRaw$1(this);
  return getProto(t).has.call(t, e) || (t.add(e), trigger(t, "add", e, e)), this
}

function set$1$1(e, t) {
  t = toRaw$1(t);
  const n = toRaw$1(this),
    {
      has: r,
      get: o
    } = getProto(n);
  let i = r.call(n, e);
  i ? checkIdentityKeys(n, r, e) : (e = toRaw$1(e), i = r.call(n, e));
  const a = o.call(n, e);
  return n.set(e, t), i ? hasChanged(t, a) && trigger(n, "set", e, t, a) : trigger(n, "add", e, t), this
}

function deleteEntry(e) {
  const t = toRaw$1(this),
    {
      has: n,
      get: r
    } = getProto(t);
  let o = n.call(t, e);
  o ? checkIdentityKeys(t, n, e) : (e = toRaw$1(e), o = n.call(t, e));
  const i = r ? r.call(t, e) : void 0,
    a = t.delete(e);
  return o && trigger(t, "delete", e, void 0, i), a
}

function clear() {
  const e = toRaw$1(this),
    t = 0 !== e.size,
    n = isMap(e) ? new Map(e) : new Set(e),
    r = e.clear();
  return t && trigger(e, "clear", void 0, void 0, n), r
}

function createForEach(e, t) {
  return function(n, r) {
    const o = this,
      i = o.__v_raw,
      a = toRaw$1(i),
      s = t ? toShallow : e ? toReadonly : toReactive;
    return !e && track(a, "iterate", ITERATE_KEY), i.forEach(((e, t) => n.call(r, s(e), s(t), o)))
  }
}

function createIterableMethod(e, t, n) {
  return function(...r) {
    const o = this.__v_raw,
      i = toRaw$1(o),
      a = isMap(i),
      s = "entries" === e || e === Symbol.iterator && a,
      c = "keys" === e && a,
      l = o[e](...r),
      u = n ? toShallow : t ? toReadonly : toReactive;
    return !t && track(i, "iterate", c ? MAP_KEY_ITERATE_KEY : ITERATE_KEY), {
      next() {
        const {
          value: e,
          done: t
        } = l.next();
        return t ? {
          value: e,
          done: t
        } : {
          value: s ? [u(e[0]), u(e[1])] : u(e),
          done: t
        }
      },
      [Symbol.iterator]() {
        return this
      }
    }
  }
}

function createReadonlyMethod(e) {
  return function(...t) {
    {
      const n = t[0] ? `on key "${t[0]}" ` : "";
      console.warn(`${capitalize(e)} operation ${n}failed: target is readonly.`, toRaw$1(this))
    }
    return "delete" !== e && this
  }
}

function createInstrumentations() {
  const e = {
      get(e) {
        return get$1(this, e)
      },
      get size() {
        return size(this)
      },
      has: has$1$1,
      add: add,
      set: set$1$1,
      delete: deleteEntry,
      clear: clear,
      forEach: createForEach(!1, !1)
    },
    t = {
      get(e) {
        return get$1(this, e, !1, !0)
      },
      get size() {
        return size(this)
      },
      has: has$1$1,
      add: add,
      set: set$1$1,
      delete: deleteEntry,
      clear: clear,
      forEach: createForEach(!1, !0)
    },
    n = {
      get(e) {
        return get$1(this, e, !0)
      },
      get size() {
        return size(this, !0)
      },
      has(e) {
        return has$1$1.call(this, e, !0)
      },
      add: createReadonlyMethod("add"),
      set: createReadonlyMethod("set"),
      delete: createReadonlyMethod("delete"),
      clear: createReadonlyMethod("clear"),
      forEach: createForEach(!0, !1)
    },
    r = {
      get(e) {
        return get$1(this, e, !0, !0)
      },
      get size() {
        return size(this, !0)
      },
      has(e) {
        return has$1$1.call(this, e, !0)
      },
      add: createReadonlyMethod("add"),
      set: createReadonlyMethod("set"),
      delete: createReadonlyMethod("delete"),
      clear: createReadonlyMethod("clear"),
      forEach: createForEach(!0, !0)
    };
  return ["keys", "values", "entries", Symbol.iterator].forEach((o => {
    e[o] = createIterableMethod(o, !1, !1), n[o] = createIterableMethod(o, !0, !1), t[o] = createIterableMethod(o, !1, !0), r[o] = createIterableMethod(o, !0, !0)
  })), [e, n, t, r]
}
const [mutableInstrumentations, readonlyInstrumentations, shallowInstrumentations, shallowReadonlyInstrumentations] = createInstrumentations();

function createInstrumentationGetter(e, t) {
  const n = t ? e ? shallowReadonlyInstrumentations : shallowInstrumentations : e ? readonlyInstrumentations : mutableInstrumentations;
  return (t, r, o) => "__v_isReactive" === r ? !e : "__v_isReadonly" === r ? e : "__v_raw" === r ? t : Reflect.get(hasOwn(n, r) && r in t ? n : t, r, o)
}
const mutableCollectionHandlers = {
    get: createInstrumentationGetter(!1, !1)
  },
  shallowCollectionHandlers = {
    get: createInstrumentationGetter(!1, !0)
  },
  readonlyCollectionHandlers = {
    get: createInstrumentationGetter(!0, !1)
  },
  shallowReadonlyCollectionHandlers = {
    get: createInstrumentationGetter(!0, !0)
  };

function checkIdentityKeys(e, t, n) {
  const r = toRaw$1(n);
  if (r !== n && t.call(e, r)) {
    const t = toRawType(e);
    console.warn(`Reactive ${t} contains both the raw and reactive versions of the same object${"Map"===t?" as keys":""}, which can lead to inconsistencies. Avoid differentiating between the raw and reactive versions of an object and only use the reactive version if possible.`)
  }
}
const reactiveMap = new WeakMap,
  shallowReactiveMap = new WeakMap,
  readonlyMap = new WeakMap,
  shallowReadonlyMap = new WeakMap;

function targetTypeMap(e) {
  switch (e) {
    case "Object":
    case "Array":
      return 1;
    case "Map":
    case "Set":
    case "WeakMap":
    case "WeakSet":
      return 2;
    default:
      return 0
  }
}

function getTargetType(e) {
  return e.__v_skip || !Object.isExtensible(e) ? 0 : targetTypeMap(toRawType(e))
}

function reactive(e) {
  return isReadonly(e) ? e : createReactiveObject(e, !1, mutableHandlers, mutableCollectionHandlers, reactiveMap)
}

function shallowReactive(e) {
  return createReactiveObject(e, !1, shallowReactiveHandlers, shallowCollectionHandlers, shallowReactiveMap)
}

function readonly(e) {
  return createReactiveObject(e, !0, readonlyHandlers, readonlyCollectionHandlers, readonlyMap)
}

function shallowReadonly(e) {
  return createReactiveObject(e, !0, shallowReadonlyHandlers, shallowReadonlyCollectionHandlers, shallowReadonlyMap)
}

function createReactiveObject(e, t, n, r, o) {
  if (!isObject$1(e)) return console.warn(`value cannot be made reactive: ${String(e)}`), e;
  if (e.__v_raw && (!t || !e.__v_isReactive)) return e;
  const i = o.get(e);
  if (i) return i;
  const a = getTargetType(e);
  if (0 === a) return e;
  const s = new Proxy(e, 2 === a ? r : n);
  return o.set(e, s), s
}

function isReactive(e) {
  return isReadonly(e) ? isReactive(e.__v_raw) : !(!e || !e.__v_isReactive)
}

function isReadonly(e) {
  return !(!e || !e.__v_isReadonly)
}

function isShallow(e) {
  return !(!e || !e.__v_isShallow)
}

function isProxy(e) {
  return isReactive(e) || isReadonly(e)
}

function toRaw$1(e) {
  const t = e && e.__v_raw;
  return t ? toRaw$1(t) : e
}

function markRaw(e) {
  return def(e, "__v_skip", !0), e
}
const toReactive = e => isObject$1(e) ? reactive(e) : e,
  toReadonly = e => isObject$1(e) ? readonly(e) : e;

function trackRefValue$1(e) {
  shouldTrack$1 && activeEffect$1 && trackEffects$1((e = toRaw$1(e)).dep || (e.dep = createDep$1()), {
    target: e,
    type: "get",
    key: "value"
  })
}

function triggerRefValue$1(e, t) {
  (e = toRaw$1(e)).dep && triggerEffects$1(e.dep, {
    target: e,
    type: "set",
    key: "value",
    newValue: t
  })
}

function isRef(e) {
  return !(!e || !0 !== e.__v_isRef)
}

function ref(e) {
  return createRef(e, !1)
}

function createRef(e, t) {
  return isRef(e) ? e : new RefImpl(e, t)
}
class RefImpl {
  constructor(e, t) {
    this.__v_isShallow = t, this.dep = void 0, this.__v_isRef = !0, this._rawValue = t ? e : toRaw$1(e), this._value = t ? e : toReactive(e)
  }
  get value() {
    return trackRefValue$1(this), this._value
  }
  set value(e) {
    e = this.__v_isShallow ? e : toRaw$1(e), hasChanged(e, this._rawValue) && (this._rawValue = e, this._value = this.__v_isShallow ? e : toReactive(e), triggerRefValue$1(this, e))
  }
}

function unref(e) {
  return isRef(e) ? e.value : e
}
const shallowUnwrapHandlers = {
  get: (e, t, n) => unref(Reflect.get(e, t, n)),
  set: (e, t, n, r) => {
    const o = e[t];
    return isRef(o) && !isRef(n) ? (o.value = n, !0) : Reflect.set(e, t, n, r)
  }
};

function proxyRefs(e) {
  return isReactive(e) ? e : new Proxy(e, shallowUnwrapHandlers)
}
class ComputedRefImpl$1 {
  constructor(e, t, n, r) {
    this._setter = t, this.dep = void 0, this.__v_isRef = !0, this._dirty = !0, this.effect = new ReactiveEffect$1(e, (() => {
      this._dirty || (this._dirty = !0, triggerRefValue$1(this))
    })), this.effect.computed = this, this.effect.active = this._cacheable = !r, this.__v_isReadonly = n
  }
  get value() {
    const e = toRaw$1(this);
    return trackRefValue$1(e), !e._dirty && e._cacheable || (e._dirty = !1, e._value = e.effect.run()), e._value
  }
  set value(e) {
    this._setter(e)
  }
}

function computed$1(e, t, n = !1) {
  let r, o;
  const i = isFunction(e);
  i ? (r = e, o = () => {
    console.warn("Write operation failed: computed value is readonly")
  }) : (r = e.get, o = e.set);
  const a = new ComputedRefImpl$1(r, o, i || !o, n);
  return t && !n && (a.effect.onTrack = t.onTrack, a.effect.onTrigger = t.onTrigger), a
}
const stack = [];

function pushWarningContext(e) {
  stack.push(e)
}

function popWarningContext() {
  stack.pop()
}

function warn$1(e, ...t) {
  pauseTracking();
  const n = stack.length ? stack[stack.length - 1].component : null,
    r = n && n.appContext.config.warnHandler,
    o = getComponentTrace();
  if (r) callWithErrorHandling(r, n, 11, [e + t.join(""), n && n.proxy, o.map((({
    vnode: e
  }) => `at <${formatComponentName(n,e.type)}>`)).join("\n"), o]);
  else {
    const n = [`[Vue warn]: ${e}`, ...t];
    o.length && n.push("\n", ...formatTrace(o)), console.warn(...n)
  }
  resetTracking()
}

function getComponentTrace() {
  let e = stack[stack.length - 1];
  if (!e) return [];
  const t = [];
  for (; e;) {
    const n = t[0];
    n && n.vnode === e ? n.recurseCount++ : t.push({
      vnode: e,
      recurseCount: 0
    });
    const r = e.component && e.component.parent;
    e = r && r.vnode
  }
  return t
}

function formatTrace(e) {
  const t = [];
  return e.forEach(((e, n) => {
    t.push(...0 === n ? [] : ["\n"], ...formatTraceEntry(e))
  })), t
}

function formatTraceEntry({
  vnode: e,
  recurseCount: t
}) {
  const n = t > 0 ? `... (${t} recursive calls)` : "",
    r = !!e.component && null == e.component.parent,
    o = ` at <${formatComponentName(e.component,e.type,r)}`,
    i = ">" + n;
  return e.props ? [o, ...formatProps(e.props), i] : [o + i]
}

function formatProps(e) {
  const t = [],
    n = Object.keys(e);
  return n.slice(0, 3).forEach((n => {
    t.push(...formatProp(n, e[n]))
  })), n.length > 3 && t.push(" ..."), t
}

function formatProp(e, t, n) {
  return isString(t) ? (t = JSON.stringify(t), n ? t : [`${e}=${t}`]) : "number" == typeof t || "boolean" == typeof t || null == t ? n ? t : [`${e}=${t}`] : isRef(t) ? (t = formatProp(e, toRaw$1(t.value), !0), n ? t : [`${e}=Ref<`, t, ">"]) : isFunction(t) ? [`${e}=fn${t.name?`<${t.name}>`:""}`] : (t = toRaw$1(t), n ? t : [`${e}=`, t])
}
const ErrorTypeStrings = {
  sp: "serverPrefetch hook",
  bc: "beforeCreate hook",
  c: "created hook",
  bm: "beforeMount hook",
  m: "mounted hook",
  bu: "beforeUpdate hook",
  u: "updated",
  bum: "beforeUnmount hook",
  um: "unmounted hook",
  a: "activated hook",
  da: "deactivated hook",
  ec: "errorCaptured hook",
  rtc: "renderTracked hook",
  rtg: "renderTriggered hook",
  0: "setup function",
  1: "render function",
  2: "watcher getter",
  3: "watcher callback",
  4: "watcher cleanup function",
  5: "native event handler",
  6: "component event handler",
  7: "vnode hook",
  8: "directive hook",
  9: "transition hook",
  10: "app errorHandler",
  11: "app warnHandler",
  12: "ref function",
  13: "async component loader",
  14: "scheduler flush. This is likely a Vue internals bug. Please open an issue at https://new-issue.vuejs.org/?repo=vuejs/core"
};

function callWithErrorHandling(e, t, n, r) {
  let o;
  try {
    o = r ? e(...r) : e()
  } catch (e) {
    handleError(e, t, n)
  }
  return o
}

function callWithAsyncErrorHandling(e, t, n, r) {
  if (isFunction(e)) {
    const o = callWithErrorHandling(e, t, n, r);
    return o && isPromise$1(o) && o.catch((e => {
      handleError(e, t, n)
    })), o
  }
  const o = [];
  for (let i = 0; i < e.length; i++) o.push(callWithAsyncErrorHandling(e[i], t, n, r));
  return o
}

function handleError(e, t, n, r = !0) {
  const o = t ? t.vnode : null;
  if (t) {
    let r = t.parent;
    const o = t.proxy,
      i = ErrorTypeStrings[n] || n;
    for (; r;) {
      const t = r.ec;
      if (t)
        for (let n = 0; n < t.length; n++)
          if (!1 === t[n](e, o, i)) return;
      r = r.parent
    }
    const a = t.appContext.config.errorHandler;
    if (a) return void callWithErrorHandling(a, null, 10, [e, o, i])
  }
  logError(e, n, o, r)
}

function logError(e, t, n, r = !0) {
  {
    const r = ErrorTypeStrings[t] || t;
    n && pushWarningContext(n), warn$1("Unhandled error" + (r ? ` during execution of ${r}` : "")), n && popWarningContext(), console.error(e)
  }
}
let isFlushing = !1,
  isFlushPending = !1;
const queue = [];
let flushIndex = 0;
const pendingPreFlushCbs = [];
let activePreFlushCbs = null,
  preFlushIndex = 0;
const pendingPostFlushCbs = [];
let activePostFlushCbs = null,
  postFlushIndex = 0;
const resolvedPromise = Promise.resolve();
let currentFlushPromise = null,
  currentPreFlushParentJob = null;
const RECURSION_LIMIT = 100;

function nextTick(e) {
  const t = currentFlushPromise || resolvedPromise;
  return e ? t.then(this ? e.bind(this) : e) : t
}

function findInsertionIndex(e) {
  let t = flushIndex + 1,
    n = queue.length;
  for (; t < n;) {
    const r = t + n >>> 1;
    getId(queue[r]) < e ? t = r + 1 : n = r
  }
  return t
}

function queueJob(e) {
  queue.length && queue.includes(e, isFlushing && e.allowRecurse ? flushIndex + 1 : flushIndex) || e === currentPreFlushParentJob || (null == e.id ? queue.push(e) : queue.splice(findInsertionIndex(e.id), 0, e), queueFlush())
}

function queueFlush() {
  isFlushing || isFlushPending || (isFlushPending = !0, currentFlushPromise = resolvedPromise.then(flushJobs))
}

function hasQueueJob(e) {
  return queue.indexOf(e) > -1
}

function invalidateJob(e) {
  const t = queue.indexOf(e);
  t > flushIndex && queue.splice(t, 1)
}

function queueCb(e, t, n, r) {
  isArray$3(e) ? n.push(...e) : t && t.includes(e, e.allowRecurse ? r + 1 : r) || n.push(e), queueFlush()
}

function queuePreFlushCb(e) {
  queueCb(e, activePreFlushCbs, pendingPreFlushCbs, preFlushIndex)
}

function queuePostFlushCb(e) {
  queueCb(e, activePostFlushCbs, pendingPostFlushCbs, postFlushIndex)
}

function flushPreFlushCbs(e, t = null) {
  if (pendingPreFlushCbs.length) {
    for (currentPreFlushParentJob = t, activePreFlushCbs = [...new Set(pendingPreFlushCbs)], pendingPreFlushCbs.length = 0, e = e || new Map, preFlushIndex = 0; preFlushIndex < activePreFlushCbs.length; preFlushIndex++) checkRecursiveUpdates(e, activePreFlushCbs[preFlushIndex]) || activePreFlushCbs[preFlushIndex]();
    activePreFlushCbs = null, preFlushIndex = 0, currentPreFlushParentJob = null, flushPreFlushCbs(e, t)
  }
}

function flushPostFlushCbs(e) {
  if (flushPreFlushCbs(), pendingPostFlushCbs.length) {
    const t = [...new Set(pendingPostFlushCbs)];
    if (pendingPostFlushCbs.length = 0, activePostFlushCbs) return void activePostFlushCbs.push(...t);
    for (activePostFlushCbs = t, e = e || new Map, activePostFlushCbs.sort(((e, t) => getId(e) - getId(t))), postFlushIndex = 0; postFlushIndex < activePostFlushCbs.length; postFlushIndex++) checkRecursiveUpdates(e, activePostFlushCbs[postFlushIndex]) || activePostFlushCbs[postFlushIndex]();
    activePostFlushCbs = null, postFlushIndex = 0
  }
}
const getId = e => null == e.id ? 1 / 0 : e.id;

function flushJobs(e) {
  isFlushPending = !1, isFlushing = !0, flushPreFlushCbs(e = e || new Map), queue.sort(((e, t) => getId(e) - getId(t)));
  const t = t => checkRecursiveUpdates(e, t);
  try {
    for (flushIndex = 0; flushIndex < queue.length; flushIndex++) {
      const e = queue[flushIndex];
      if (e && !1 !== e.active) {
        if (t(e)) continue;
        callWithErrorHandling(e, null, 14)
      }
    }
  } finally {
    flushIndex = 0, queue.length = 0, flushPostFlushCbs(e), isFlushing = !1, currentFlushPromise = null, (queue.length || pendingPreFlushCbs.length || pendingPostFlushCbs.length) && flushJobs(e)
  }
}

function checkRecursiveUpdates(e, t) {
  if (e.has(t)) {
    const n = e.get(t);
    if (n > RECURSION_LIMIT) {
      const e = t.ownerInstance,
        n = e && getComponentName(e.type);
      return warn$1(`Maximum recursive updates exceeded${n?` in component <${n}>`:""}. This means you have a reactive effect that is mutating its own dependencies and thus recursively triggering itself. Possible sources include component template, render function, updated hook or watcher source function.`), !0
    }
    e.set(t, n + 1)
  } else e.set(t, 1)
}

function emit(e, ...t) {}

function devtoolsComponentEmit(e, t, n) {
  emit("component:emit", e.appContext.app, e, t, n)
}

function emit$1(e, t, ...n) {
  if (e.isUnmounted) return;
  const r = e.vnode.props || EMPTY_OBJ;
  {
    const {
      emitsOptions: r,
      propsOptions: [o]
    } = e;
    if (r)
      if (t in r) {
        const e = r[t];
        if (isFunction(e)) {
          e(...n) || warn$1(`Invalid event arguments: event validation failed for event "${t}".`)
        }
      } else o && toHandlerKey(t) in o || warn$1(`Component emitted event "${t}" but it is neither declared in the emits option nor as an "${toHandlerKey(t)}" prop.`)
  }
  let o = n;
  const i = t.startsWith("update:"),
    a = i && t.slice(7);
  if (a && a in r) {
    const e = `${"modelValue"===a?"model":a}Modifiers`,
      {
        number: t,
        trim: i
      } = r[e] || EMPTY_OBJ;
    i && (o = n.map((e => e.trim()))), t && (o = n.map(toNumber))
  }
  devtoolsComponentEmit(e, t, o);
  {
    const n = t.toLowerCase();
    n !== t && r[toHandlerKey(n)] && warn$1(`Event "${n}" is emitted in component ${formatComponentName(e,e.type)} but the handler is registered for "${t}". Note that HTML attributes are case-insensitive and you cannot use v-on to listen to camelCase events when using in-DOM templates. You should probably use "${hyphenate(t)}" instead of "${t}".`)
  }
  let s, c = r[s = toHandlerKey(t)] || r[s = toHandlerKey(camelize(t))];
  !c && i && (c = r[s = toHandlerKey(hyphenate(t))]), c && callWithAsyncErrorHandling(c, e, 6, o);
  const l = r[s + "Once"];
  if (l) {
    if (e.emitted) {
      if (e.emitted[s]) return
    } else e.emitted = {};
    e.emitted[s] = !0, callWithAsyncErrorHandling(l, e, 6, o)
  }
}

function normalizeEmitsOptions(e, t, n = !1) {
  const r = t.emitsCache,
    o = r.get(e);
  if (void 0 !== o) return o;
  const i = e.emits;
  let a = {},
    s = !1;
  if (!isFunction(e)) {
    const r = e => {
      const n = normalizeEmitsOptions(e, t, !0);
      n && (s = !0, extend(a, n))
    };
    !n && t.mixins.length && t.mixins.forEach(r), e.extends && r(e.extends), e.mixins && e.mixins.forEach(r)
  }
  return i || s ? (isArray$3(i) ? i.forEach((e => a[e] = null)) : extend(a, i), r.set(e, a), a) : (r.set(e, null), null)
}

function isEmitListener(e, t) {
  return !(!e || !isOn(t)) && (t = t.slice(2).replace(/Once$/, ""), hasOwn(e, t[0].toLowerCase() + t.slice(1)) || hasOwn(e, hyphenate(t)) || hasOwn(e, t))
}
let currentRenderingInstance = null;

function setCurrentRenderingInstance(e) {
  const t = currentRenderingInstance;
  return currentRenderingInstance = e, e && e.type.__scopeId, t
}

function provide(e, t) {
  if (currentInstance) {
    let n = currentInstance.provides;
    const r = currentInstance.parent && currentInstance.parent.provides;
    r === n && (n = currentInstance.provides = Object.create(r)), n[e] = t, "app" === currentInstance.type.mpType && currentInstance.appContext.app.provide(e, t)
  } else warn$1("provide() can only be used inside setup().")
}

function inject(e, t, n = !1) {
  const r = currentInstance || currentRenderingInstance;
  if (r) {
    const o = null == r.parent ? r.vnode.appContext && r.vnode.appContext.provides : r.parent.provides;
    if (o && e in o) return o[e];
    if (arguments.length > 1) return n && isFunction(t) ? t.call(r.proxy) : t;
    warn$1(`injection "${String(e)}" not found.`)
  } else warn$1("inject() can only be used inside setup() or functional components.")
}
const INITIAL_WATCHER_VALUE = {};

function watch(e, t, n) {
  return isFunction(t) || warn$1("`watch(fn, options?)` signature has been moved to a separate API. Use `watchEffect(fn, options?)` instead. `watch` now only supports `watch(source, cb, options?) signature."), doWatch(e, t, n)
}

function doWatch(e, t, {
  immediate: n,
  deep: r,
  flush: o,
  onTrack: i,
  onTrigger: a
} = EMPTY_OBJ) {
  t || (void 0 !== n && warn$1('watch() "immediate" option is only respected when using the watch(source, callback, options?) signature.'), void 0 !== r && warn$1('watch() "deep" option is only respected when using the watch(source, callback, options?) signature.'));
  const s = e => {
      warn$1("Invalid watch source: ", e, "A watch source can only be a getter/effect function, a ref, a reactive object, or an array of these types.")
    },
    c = currentInstance;
  let l, u, p = !1,
    d = !1;
  if (isRef(e) ? (l = () => e.value, p = isShallow(e)) : isReactive(e) ? (l = () => e, r = !0) : isArray$3(e) ? (d = !0, p = e.some((e => isReactive(e) || isShallow(e))), l = () => e.map((e => isRef(e) ? e.value : isReactive(e) ? traverse(e) : isFunction(e) ? callWithErrorHandling(e, c, 2) : void s(e)))) : isFunction(e) ? l = t ? () => callWithErrorHandling(e, c, 2) : () => {
      if (!c || !c.isUnmounted) return u && u(), callWithAsyncErrorHandling(e, c, 3, [f])
    } : (l = NOOP, s(e)), t && r) {
    const e = l;
    l = () => traverse(e())
  }
  let f = e => {
      u = v.onStop = () => {
        callWithErrorHandling(e, c, 4)
      }
    },
    h = d ? [] : INITIAL_WATCHER_VALUE;
  const m = () => {
    if (v.active)
      if (t) {
        const e = v.run();
        (r || p || (d ? e.some(((e, t) => hasChanged(e, h[t]))) : hasChanged(e, h))) && (u && u(), callWithAsyncErrorHandling(t, c, 3, [e, h === INITIAL_WATCHER_VALUE ? void 0 : h, f]), h = e)
      } else v.run()
  };
  let g;
  m.allowRecurse = !!t, g = "sync" === o ? m : "post" === o ? () => queuePostRenderEffect(m, c && c.suspense) : () => {
    !c || c.isMounted ? queuePreFlushCb(m) : m()
  };
  const v = new ReactiveEffect$1(l, g);
  return v.onTrack = i, v.onTrigger = a, t ? n ? m() : h = v.run() : "post" === o ? queuePostRenderEffect(v.run.bind(v), c && c.suspense) : v.run(), () => {
    v.stop(), c && c.scope && remove(c.scope.effects, v)
  }
}

function instanceWatch(e, t, n) {
  const r = this.proxy,
    o = isString(e) ? e.includes(".") ? createPathGetter(r, e) : () => r[e] : e.bind(r, r);
  let i;
  isFunction(t) ? i = t : (i = t.handler, n = t);
  const a = currentInstance;
  setCurrentInstance(this);
  const s = doWatch(o, i.bind(r), n);
  return a ? setCurrentInstance(a) : unsetCurrentInstance(), s
}

function createPathGetter(e, t) {
  const n = t.split(".");
  return () => {
    let t = e;
    for (let e = 0; e < n.length && t; e++) t = t[n[e]];
    return t
  }
}

function traverse(e, t) {
  if (!isObject$1(e) || e.__v_skip) return e;
  if ((t = t || new Set).has(e)) return e;
  if (t.add(e), isRef(e)) traverse(e.value, t);
  else if (isArray$3(e))
    for (let n = 0; n < e.length; n++) traverse(e[n], t);
  else if (isSet(e) || isMap(e)) e.forEach((e => {
    traverse(e, t)
  }));
  else if (isPlainObject(e))
    for (const n in e) traverse(e[n], t);
  return e
}

function defineComponent(e) {
  return isFunction(e) ? {
    setup: e,
    name: e.name
  } : e
}
const isKeepAlive = e => e.type.__isKeepAlive;

function onActivated(e, t) {
  registerKeepAliveHook(e, "a", t)
}

function onDeactivated(e, t) {
  registerKeepAliveHook(e, "da", t)
}

function registerKeepAliveHook(e, t, n = currentInstance) {
  const r = e.__wdc || (e.__wdc = () => {
    let t = n;
    for (; t;) {
      if (t.isDeactivated) return;
      t = t.parent
    }
    return e()
  });
  if (injectHook(t, r, n), n) {
    let e = n.parent;
    for (; e && e.parent;) isKeepAlive(e.parent.vnode) && injectToKeepAliveRoot(r, t, n, e), e = e.parent
  }
}

function injectToKeepAliveRoot(e, t, n, r) {
  const o = injectHook(t, e, r, !0);
  onUnmounted((() => {
    remove(r[t], o)
  }), n)
}

function injectHook(e, t, n = currentInstance, r = !1) {
  if (n) {
    isRootHook(e) && (n = n.root);
    const o = n[e] || (n[e] = []),
      i = t.__weh || (t.__weh = (...r) => {
        if (n.isUnmounted) return;
        pauseTracking(), setCurrentInstance(n);
        const o = callWithAsyncErrorHandling(t, n, e, r);
        return unsetCurrentInstance(), resetTracking(), o
      });
    return r ? o.unshift(i) : o.push(i), i
  }
  warn$1(`${toHandlerKey((ErrorTypeStrings[e]||e.replace(/^on/,"")).replace(/ hook$/,""))} is called when there is no active component instance to be associated with. Lifecycle injection APIs can only be used during execution of setup().`)
}
const createHook$1 = e => (t, n = currentInstance) => (!isInSSRComponentSetup || "sp" === e) && injectHook(e, t, n),
  onBeforeMount = createHook$1("bm"),
  onMounted = createHook$1("m"),
  onBeforeUpdate = createHook$1("bu"),
  onUpdated = createHook$1("u"),
  onBeforeUnmount = createHook$1("bum"),
  onUnmounted = createHook$1("um"),
  onServerPrefetch = createHook$1("sp"),
  onRenderTriggered = createHook$1("rtg"),
  onRenderTracked = createHook$1("rtc");

function onErrorCaptured(e, t = currentInstance) {
  injectHook("ec", e, t)
}

function validateDirectiveName(e) {
  isBuiltInDirective(e) && warn$1("Do not use built-in directive ids as custom directive id: " + e)
}
const COMPONENTS = "components";

function resolveComponent(e, t) {
  return resolveAsset(COMPONENTS, e, !0, t) || e
}

function resolveAsset(e, t, n = !0, r = !1) {
  const o = currentRenderingInstance || currentInstance;
  if (o) {
    const i = o.type;
    if (e === COMPONENTS) {
      const e = getComponentName(i, !1);
      if (e && (e === t || e === camelize(t) || e === capitalize(camelize(t)))) return i
    }
    const a = resolve(o[e] || i[e], t) || resolve(o.appContext[e], t);
    if (!a && r) return i;
    if (n && !a) {
      const n = e === COMPONENTS ? "\nIf this is a native custom element, make sure to exclude it from component resolution via compilerOptions.isCustomElement." : "";
      warn$1(`Failed to resolve ${e.slice(0,-1)}: ${t}${n}`)
    }
    return a
  }
  warn$1(`resolve${capitalize(e.slice(0,-1))} can only be used in render() or setup().`)
}

function resolve(e, t) {
  return e && (e[t] || e[camelize(t)] || e[capitalize(camelize(t))])
}
const getPublicInstance = e => e ? isStatefulComponent(e) ? getExposeProxy(e) || e.proxy : getPublicInstance(e.parent) : null,
  publicPropertiesMap = extend(Object.create(null), {
    $: e => e,
    $el: e => e.__$el || (e.__$el = {}),
    $data: e => e.data,
    $props: e => shallowReadonly(e.props),
    $attrs: e => shallowReadonly(e.attrs),
    $slots: e => shallowReadonly(e.slots),
    $refs: e => shallowReadonly(e.refs),
    $parent: e => getPublicInstance(e.parent),
    $root: e => getPublicInstance(e.root),
    $emit: e => e.emit,
    $options: e => resolveMergedOptions(e),
    $forceUpdate: e => e.f || (e.f = () => queueJob(e.update)),
    $watch: e => instanceWatch.bind(e)
  }),
  isReservedPrefix = e => "_" === e || "$" === e,
  PublicInstanceProxyHandlers = {
    get({
      _: e
    }, t) {
      const {
        ctx: n,
        setupState: r,
        data: o,
        props: i,
        accessCache: a,
        type: s,
        appContext: c
      } = e;
      if ("__isVue" === t) return !0;
      if (r !== EMPTY_OBJ && r.__isScriptSetup && hasOwn(r, t)) return r[t];
      let l;
      if ("$" !== t[0]) {
        const s = a[t];
        if (void 0 !== s) switch (s) {
          case 1:
            return r[t];
          case 2:
            return o[t];
          case 4:
            return n[t];
          case 3:
            return i[t]
        } else {
          if (r !== EMPTY_OBJ && hasOwn(r, t)) return a[t] = 1, r[t];
          if (o !== EMPTY_OBJ && hasOwn(o, t)) return a[t] = 2, o[t];
          if ((l = e.propsOptions[0]) && hasOwn(l, t)) return a[t] = 3, i[t];
          if (n !== EMPTY_OBJ && hasOwn(n, t)) return a[t] = 4, n[t];
          shouldCacheAccess && (a[t] = 0)
        }
      }
      const u = publicPropertiesMap[t];
      let p, d;
      return u ? ("$attrs" === t && track(e, "get", t), u(e)) : (p = s.__cssModules) && (p = p[t]) ? p : n !== EMPTY_OBJ && hasOwn(n, t) ? (a[t] = 4, n[t]) : (d = c.config.globalProperties, hasOwn(d, t) ? d[t] : void(!currentRenderingInstance || isString(t) && 0 === t.indexOf("__v") || (o !== EMPTY_OBJ && isReservedPrefix(t[0]) && hasOwn(o, t) ? warn$1(`Property ${JSON.stringify(t)} must be accessed via $data because it starts with a reserved character ("$" or "_") and is not proxied on the render context.`) : e === currentRenderingInstance && warn$1(`Property ${JSON.stringify(t)} was accessed during render but is not defined on instance.`))))
    },
    set({
      _: e
    }, t, n) {
      const {
        data: r,
        setupState: o,
        ctx: i
      } = e;
      return o !== EMPTY_OBJ && hasOwn(o, t) ? (o[t] = n, !0) : r !== EMPTY_OBJ && hasOwn(r, t) ? (r[t] = n, !0) : hasOwn(e.props, t) ? (warn$1(`Attempting to mutate prop "${t}". Props are readonly.`, e), !1) : "$" === t[0] && t.slice(1) in e ? (warn$1(`Attempting to mutate public property "${t}". Properties starting with $ are reserved and readonly.`, e), !1) : (t in e.appContext.config.globalProperties ? Object.defineProperty(i, t, {
        enumerable: !0,
        configurable: !0,
        value: n
      }) : i[t] = n, !0)
    },
    has({
      _: {
        data: e,
        setupState: t,
        accessCache: n,
        ctx: r,
        appContext: o,
        propsOptions: i
      }
    }, a) {
      let s;
      return !!n[a] || e !== EMPTY_OBJ && hasOwn(e, a) || t !== EMPTY_OBJ && hasOwn(t, a) || (s = i[0]) && hasOwn(s, a) || hasOwn(r, a) || hasOwn(publicPropertiesMap, a) || hasOwn(o.config.globalProperties, a)
    },
    defineProperty(e, t, n) {
      return null != n.get ? e._.accessCache[t] = 0 : hasOwn(n, "value") && this.set(e, t, n.value, null), Reflect.defineProperty(e, t, n)
    }
  };

function createDevRenderContext(e) {
  const t = {};
  return Object.defineProperty(t, "_", {
    configurable: !0,
    enumerable: !1,
    get: () => e
  }), Object.keys(publicPropertiesMap).forEach((n => {
    Object.defineProperty(t, n, {
      configurable: !0,
      enumerable: !1,
      get: () => publicPropertiesMap[n](e),
      set: NOOP
    })
  })), t
}

function exposePropsOnRenderContext(e) {
  const {
    ctx: t,
    propsOptions: [n]
  } = e;
  n && Object.keys(n).forEach((n => {
    Object.defineProperty(t, n, {
      enumerable: !0,
      configurable: !0,
      get: () => e.props[n],
      set: NOOP
    })
  }))
}

function exposeSetupStateOnRenderContext(e) {
  const {
    ctx: t,
    setupState: n
  } = e;
  Object.keys(toRaw$1(n)).forEach((e => {
    if (!n.__isScriptSetup) {
      if (isReservedPrefix(e[0])) return void warn$1(`setup() return property ${JSON.stringify(e)} should not start with "$" or "_" which are reserved prefixes for Vue internals.`);
      Object.defineProperty(t, e, {
        enumerable: !0,
        configurable: !0,
        get: () => n[e],
        set: NOOP
      })
    }
  }))
}

function createDuplicateChecker() {
  const e = Object.create(null);
  return (t, n) => {
    e[n] ? warn$1(`${t} property "${n}" is already defined in ${e[n]}.`) : e[n] = t
  }
}
PublicInstanceProxyHandlers.ownKeys = e => (warn$1("Avoid app logic that relies on enumerating keys on a component instance. The keys will be empty in production mode to avoid performance overhead."), Reflect.ownKeys(e));
let shouldCacheAccess = !0;

function applyOptions$1(e) {
  const t = resolveMergedOptions(e),
    n = e.proxy,
    r = e.ctx;
  shouldCacheAccess = !1, t.beforeCreate && callHook$1(t.beforeCreate, e, "bc");
  const {
    data: o,
    computed: i,
    methods: a,
    watch: s,
    provide: c,
    inject: l,
    created: u,
    beforeMount: p,
    mounted: d,
    beforeUpdate: f,
    updated: h,
    activated: m,
    deactivated: g,
    beforeDestroy: v,
    beforeUnmount: y,
    destroyed: b,
    unmounted: x,
    render: k,
    renderTracked: _,
    renderTriggered: w,
    errorCaptured: C,
    serverPrefetch: S,
    expose: E,
    inheritAttrs: A,
    components: O,
    directives: T,
    filters: R
  } = t, P = createDuplicateChecker();
  {
    const [t] = e.propsOptions;
    if (t)
      for (const e in t) P("Props", e)
  }
  if (l && resolveInjections(l, r, P, e.appContext.config.unwrapInjectedRef), a)
    for (const e in a) {
      const t = a[e];
      isFunction(t) ? (Object.defineProperty(r, e, {
        value: t.bind(n),
        configurable: !0,
        enumerable: !0,
        writable: !0
      }), P("Methods", e)) : warn$1(`Method "${e}" has type "${typeof t}" in the component definition. Did you reference the function correctly?`)
    }
  if (o) {
    isFunction(o) || warn$1("The data option must be a function. Plain object usage is no longer supported.");
    const t = o.call(n, n);
    if (isPromise$1(t) && warn$1("data() returned a Promise - note data() cannot be async; If you intend to perform data fetching before component renders, use async setup() + <Suspense>."), isObject$1(t)) {
      e.data = reactive(t);
      for (const e in t) P("Data", e), isReservedPrefix(e[0]) || Object.defineProperty(r, e, {
        configurable: !0,
        enumerable: !0,
        get: () => t[e],
        set: NOOP
      })
    } else warn$1("data() should return an object.")
  }
  if (shouldCacheAccess = !0, i)
    for (const e in i) {
      const t = i[e],
        o = isFunction(t) ? t.bind(n, n) : isFunction(t.get) ? t.get.bind(n, n) : NOOP;
      o === NOOP && warn$1(`Computed property "${e}" has no getter.`);
      const a = !isFunction(t) && isFunction(t.set) ? t.set.bind(n) : () => {
          warn$1(`Write operation failed: computed property "${e}" is readonly.`)
        },
        s = computed$1$1({
          get: o,
          set: a
        });
      Object.defineProperty(r, e, {
        enumerable: !0,
        configurable: !0,
        get: () => s.value,
        set: e => s.value = e
      }), P("Computed", e)
    }
  if (s)
    for (const e in s) createWatcher(s[e], r, n, e);
  if (c) {
    const e = isFunction(c) ? c.call(n) : c;
    Reflect.ownKeys(e).forEach((t => {
      provide(t, e[t])
    }))
  }

  function I(e, t) {
    isArray$3(t) ? t.forEach((t => e(t.bind(n)))) : t && e(t.bind(n))
  }
  if (u && callHook$1(u, e, "c"), I(onBeforeMount, p), I(onMounted, d), I(onBeforeUpdate, f), I(onUpdated, h), I(onActivated, m), I(onDeactivated, g), I(onErrorCaptured, C), I(onRenderTracked, _), I(onRenderTriggered, w), I(onBeforeUnmount, y), I(onUnmounted, x), I(onServerPrefetch, S), isArray$3(E))
    if (E.length) {
      const t = e.exposed || (e.exposed = {});
      E.forEach((e => {
        Object.defineProperty(t, e, {
          get: () => n[e],
          set: t => n[e] = t
        })
      }))
    } else e.exposed || (e.exposed = {});
  k && e.render === NOOP && (e.render = k), null != A && (e.inheritAttrs = A), O && (e.components = O), T && (e.directives = T), e.ctx.$onApplyOptions && e.ctx.$onApplyOptions(t, e, n)
}

function resolveInjections(e, t, n = NOOP, r = !1) {
  isArray$3(e) && (e = normalizeInject(e));
  for (const o in e) {
    const i = e[o];
    let a;
    a = isObject$1(i) ? "default" in i ? inject(i.from || o, i.default, !0) : inject(i.from || o) : inject(i), isRef(a) ? r ? Object.defineProperty(t, o, {
      enumerable: !0,
      configurable: !0,
      get: () => a.value,
      set: e => a.value = e
    }) : (warn$1(`injected property "${o}" is a ref and will be auto-unwrapped and no longer needs \`.value\` in the next minor release. To opt-in to the new behavior now, set \`app.config.unwrapInjectedRef = true\` (this config is temporary and will not be needed in the future.)`), t[o] = a) : t[o] = a, n("Inject", o)
  }
}

function callHook$1(e, t, n) {
  callWithAsyncErrorHandling(isArray$3(e) ? e.map((e => e.bind(t.proxy))) : e.bind(t.proxy), t, n)
}

function createWatcher(e, t, n, r) {
  const o = r.includes(".") ? createPathGetter(n, r) : () => n[r];
  if (isString(e)) {
    const n = t[e];
    isFunction(n) ? watch(o, n) : warn$1(`Invalid watch handler specified by key "${e}"`, n)
  } else if (isFunction(e)) watch(o, e.bind(n));
  else if (isObject$1(e))
    if (isArray$3(e)) e.forEach((e => createWatcher(e, t, n, r)));
    else {
      const r = isFunction(e.handler) ? e.handler.bind(n) : t[e.handler];
      isFunction(r) ? watch(o, r, e) : warn$1(`Invalid watch handler specified by key "${e.handler}"`, r)
    }
  else warn$1(`Invalid watch option: "${r}"`, e)
}

function resolveMergedOptions(e) {
  const t = e.type,
    {
      mixins: n,
      extends: r
    } = t,
    {
      mixins: o,
      optionsCache: i,
      config: {
        optionMergeStrategies: a
      }
    } = e.appContext,
    s = i.get(t);
  let c;
  return s ? c = s : o.length || n || r ? (c = {}, o.length && o.forEach((e => mergeOptions(c, e, a, !0))), mergeOptions(c, t, a)) : c = t, i.set(t, c), c
}

function mergeOptions(e, t, n, r = !1) {
  const {
    mixins: o,
    extends: i
  } = t;
  i && mergeOptions(e, i, n, !0), o && o.forEach((t => mergeOptions(e, t, n, !0)));
  for (const o in t)
    if (r && "expose" === o) warn$1('"expose" option is ignored when declared in mixins or extends. It should only be declared in the base component itself.');
    else {
      const r = internalOptionMergeStrats[o] || n && n[o];
      e[o] = r ? r(e[o], t[o]) : t[o]
    } return e
}
const internalOptionMergeStrats = {
  data: mergeDataFn,
  props: mergeObjectOptions,
  emits: mergeObjectOptions,
  methods: mergeObjectOptions,
  computed: mergeObjectOptions,
  beforeCreate: mergeAsArray$1,
  created: mergeAsArray$1,
  beforeMount: mergeAsArray$1,
  mounted: mergeAsArray$1,
  beforeUpdate: mergeAsArray$1,
  updated: mergeAsArray$1,
  beforeDestroy: mergeAsArray$1,
  beforeUnmount: mergeAsArray$1,
  destroyed: mergeAsArray$1,
  unmounted: mergeAsArray$1,
  activated: mergeAsArray$1,
  deactivated: mergeAsArray$1,
  errorCaptured: mergeAsArray$1,
  serverPrefetch: mergeAsArray$1,
  components: mergeObjectOptions,
  directives: mergeObjectOptions,
  watch: mergeWatchOptions,
  provide: mergeDataFn,
  inject: mergeInject
};

function mergeDataFn(e, t) {
  return t ? e ? function() {
    return extend(isFunction(e) ? e.call(this, this) : e, isFunction(t) ? t.call(this, this) : t)
  } : t : e
}

function mergeInject(e, t) {
  return mergeObjectOptions(normalizeInject(e), normalizeInject(t))
}

function normalizeInject(e) {
  if (isArray$3(e)) {
    const t = {};
    for (let n = 0; n < e.length; n++) t[e[n]] = e[n];
    return t
  }
  return e
}

function mergeAsArray$1(e, t) {
  return e ? [...new Set([].concat(e, t))] : t
}

function mergeObjectOptions(e, t) {
  return e ? extend(extend(Object.create(null), e), t) : t
}

function mergeWatchOptions(e, t) {
  if (!e) return t;
  if (!t) return e;
  const n = extend(Object.create(null), e);
  for (const r in t) n[r] = mergeAsArray$1(e[r], t[r]);
  return n
}

function initProps$1(e, t, n, r = !1) {
  const o = {},
    i = {};
  e.propsDefaults = Object.create(null), setFullProps(e, t, o, i);
  for (const t in e.propsOptions[0]) t in o || (o[t] = void 0);
  validateProps(t || {}, o, e), n ? e.props = r ? o : shallowReactive(o) : e.type.props ? e.props = o : e.props = i, e.attrs = i
}

function updateProps(e, t, n, r) {
  const {
    props: o,
    attrs: i,
    vnode: {
      patchFlag: a
    }
  } = e, s = toRaw$1(o), [c] = e.propsOptions;
  let l = !1;
  if (e.type.__hmrId || e.parent && e.parent.type.__hmrId || !(r || a > 0) || 16 & a) {
    let r;
    setFullProps(e, t, o, i) && (l = !0);
    for (const i in s) t && (hasOwn(t, i) || (r = hyphenate(i)) !== i && hasOwn(t, r)) || (c ? !n || void 0 === n[i] && void 0 === n[r] || (o[i] = resolvePropValue(c, s, i, void 0, e, !0)) : delete o[i]);
    if (i !== s)
      for (const e in i) t && hasOwn(t, e) || (delete i[e], l = !0)
  } else if (8 & a) {
    const n = e.vnode.dynamicProps;
    for (let r = 0; r < n.length; r++) {
      let a = n[r];
      if (isEmitListener(e.emitsOptions, a)) continue;
      const u = t[a];
      if (c)
        if (hasOwn(i, a)) u !== i[a] && (i[a] = u, l = !0);
        else {
          const t = camelize(a);
          o[t] = resolvePropValue(c, s, t, u, e, !1)
        }
      else u !== i[a] && (i[a] = u, l = !0)
    }
  }
  l && trigger(e, "set", "$attrs"), validateProps(t || {}, o, e)
}

function setFullProps(e, t, n, r) {
  const [o, i] = e.propsOptions;
  let a, s = !1;
  if (t)
    for (let c in t) {
      if (isReservedProp(c)) continue;
      const l = t[c];
      let u;
      o && hasOwn(o, u = camelize(c)) ? i && i.includes(u) ? (a || (a = {}))[u] = l : n[u] = l : isEmitListener(e.emitsOptions, c) || c in r && l === r[c] || (r[c] = l, s = !0)
    }
  if (i) {
    const t = toRaw$1(n),
      r = a || EMPTY_OBJ;
    for (let a = 0; a < i.length; a++) {
      const s = i[a];
      n[s] = resolvePropValue(o, t, s, r[s], e, !hasOwn(r, s))
    }
  }
  return s
}

function resolvePropValue(e, t, n, r, o, i) {
  const a = e[n];
  if (null != a) {
    const e = hasOwn(a, "default");
    if (e && void 0 === r) {
      const e = a.default;
      if (a.type !== Function && isFunction(e)) {
        const {
          propsDefaults: i
        } = o;
        n in i ? r = i[n] : (setCurrentInstance(o), r = i[n] = e.call(null, t), unsetCurrentInstance())
      } else r = e
    }
    a[0] && (i && !e ? r = !1 : !a[1] || "" !== r && r !== hyphenate(n) || (r = !0))
  }
  return r
}

function normalizePropsOptions(e, t, n = !1) {
  const r = t.propsCache,
    o = r.get(e);
  if (o) return o;
  const i = e.props,
    a = {},
    s = [];
  let c = !1;
  if (!isFunction(e)) {
    const r = e => {
      c = !0;
      const [n, r] = normalizePropsOptions(e, t, !0);
      extend(a, n), r && s.push(...r)
    };
    !n && t.mixins.length && t.mixins.forEach(r), e.extends && r(e.extends), e.mixins && e.mixins.forEach(r)
  }
  if (!i && !c) return r.set(e, EMPTY_ARR), EMPTY_ARR;
  if (isArray$3(i))
    for (let e = 0; e < i.length; e++) {
      isString(i[e]) || warn$1("props must be strings when using array syntax.", i[e]);
      const t = camelize(i[e]);
      validatePropName(t) && (a[t] = EMPTY_OBJ)
    } else if (i) {
      isObject$1(i) || warn$1("invalid props options", i);
      for (const e in i) {
        const t = camelize(e);
        if (validatePropName(t)) {
          const n = i[e],
            r = a[t] = isArray$3(n) || isFunction(n) ? {
              type: n
            } : n;
          if (r) {
            const e = getTypeIndex(Boolean, r.type),
              n = getTypeIndex(String, r.type);
            r[0] = e > -1, r[1] = n < 0 || e < n, (e > -1 || hasOwn(r, "default")) && s.push(t)
          }
        }
      }
    } const l = [a, s];
  return r.set(e, l), l
}

function validatePropName(e) {
  return "$" !== e[0] || (warn$1(`Invalid prop name: "${e}" is a reserved property.`), !1)
}

function getType(e) {
  const t = e && e.toString().match(/^\s*function (\w+)/);
  return t ? t[1] : null === e ? "null" : ""
}

function isSameType(e, t) {
  return getType(e) === getType(t)
}

function getTypeIndex(e, t) {
  return isArray$3(t) ? t.findIndex((t => isSameType(t, e))) : isFunction(t) && isSameType(t, e) ? 0 : -1
}

function validateProps(e, t, n) {
  const r = toRaw$1(t),
    o = n.propsOptions[0];
  for (const t in o) {
    let n = o[t];
    null != n && validateProp(t, r[t], n, !hasOwn(e, t) && !hasOwn(e, hyphenate(t)))
  }
}

function validateProp(e, t, n, r) {
  const {
    type: o,
    required: i,
    validator: a
  } = n;
  if (i && r) warn$1('Missing required prop: "' + e + '"');
  else if (null != t || n.required) {
    if (null != o && !0 !== o) {
      let n = !1;
      const r = isArray$3(o) ? o : [o],
        i = [];
      for (let e = 0; e < r.length && !n; e++) {
        const {
          valid: o,
          expectedType: a
        } = assertType(t, r[e]);
        i.push(a || ""), n = o
      }
      if (!n) return void warn$1(getInvalidTypeMessage(e, t, i))
    }
    a && !a(t) && warn$1('Invalid prop: custom validator check failed for prop "' + e + '".')
  }
}
const isSimpleType = makeMap("String,Number,Boolean,Function,Symbol,BigInt");

function assertType(e, t) {
  let n;
  const r = getType(t);
  if (isSimpleType(r)) {
    const o = typeof e;
    n = o === r.toLowerCase(), n || "object" !== o || (n = e instanceof t)
  } else n = "Object" === r ? isObject$1(e) : "Array" === r ? isArray$3(e) : "null" === r ? null === e : e instanceof t;
  return {
    valid: n,
    expectedType: r
  }
}

function getInvalidTypeMessage(e, t, n) {
  let r = `Invalid prop: type check failed for prop "${e}". Expected ${n.map(capitalize).join(" | ")}`;
  const o = n[0],
    i = toRawType(t),
    a = styleValue(t, o),
    s = styleValue(t, i);
  return 1 === n.length && isExplicable(o) && !isBoolean(o, i) && (r += ` with value ${a}`), r += `, got ${i} `, isExplicable(i) && (r += `with value ${s}.`), r
}

function styleValue(e, t) {
  return "String" === t ? `"${e}"` : "Number" === t ? `${Number(e)}` : `${e}`
}

function isExplicable(e) {
  return ["string", "number", "boolean"].some((t => e.toLowerCase() === t))
}

function isBoolean(...e) {
  return e.some((e => "boolean" === e.toLowerCase()))
}

function createAppContext() {
  return {
    app: null,
    config: {
      isNativeTag: NO,
      performance: !1,
      globalProperties: {},
      optionMergeStrategies: {},
      errorHandler: void 0,
      warnHandler: void 0,
      compilerOptions: {}
    },
    mixins: [],
    components: {},
    directives: {},
    provides: Object.create(null),
    optionsCache: new WeakMap,
    propsCache: new WeakMap,
    emitsCache: new WeakMap
  }
}
let uid = 0;

function createAppAPI(e, t) {
  return function(e, t = null) {
    isFunction(e) || (e = Object.assign({}, e)), null == t || isObject$1(t) || (warn$1("root props passed to app.mount() must be an object."), t = null);
    const n = createAppContext(),
      r = new Set,
      o = n.app = {
        _uid: uid++,
        _component: e,
        _props: t,
        _container: null,
        _context: n,
        _instance: null,
        version: version,
        get config() {
          return n.config
        },
        set config(e) {
          warn$1("app.config cannot be replaced. Modify individual options instead.")
        },
        use: (e, ...t) => (r.has(e) ? warn$1("Plugin has already been applied to target app.") : e && isFunction(e.install) ? (r.add(e), e.install(o, ...t)) : isFunction(e) ? (r.add(e), e(o, ...t)) : warn$1('A plugin must either be a function or an object with an "install" function.'), o),
        mixin: e => (n.mixins.includes(e) ? warn$1("Mixin has already been applied to target app" + (e.name ? `: ${e.name}` : "")) : n.mixins.push(e), o),
        component: (e, t) => (validateComponentName(e, n.config), t ? (n.components[e] && warn$1(`Component "${e}" has already been registered in target app.`), n.components[e] = t, o) : n.components[e]),
        directive: (e, t) => (validateDirectiveName(e), t ? (n.directives[e] && warn$1(`Directive "${e}" has already been registered in target app.`), n.directives[e] = t, o) : n.directives[e]),
        mount() {},
        unmount() {},
        provide: (e, t) => (e in n.provides && warn$1(`App already provides property with key "${String(e)}". It will be overwritten with the new value.`), n.provides[e] = t, o)
      };
    return o
  }
}
const queuePostRenderEffect = queuePostFlushCb;

function isVNode(e) {
  return !!e && !0 === e.__v_isVNode
}
const InternalObjectKey = "__vInternal";

function guardReactiveProps(e) {
  return e ? isProxy(e) || InternalObjectKey in e ? extend({}, e) : e : null
}
const emptyAppContext = createAppContext();
let uid$1 = 0;

function createComponentInstance(e, t, n) {
  const r = e.type,
    o = (t ? t.appContext : e.appContext) || emptyAppContext,
    i = {
      uid: uid$1++,
      vnode: e,
      type: r,
      parent: t,
      appContext: o,
      root: null,
      next: null,
      subTree: null,
      effect: null,
      update: null,
      scope: new EffectScope(!0),
      render: null,
      proxy: null,
      exposed: null,
      exposeProxy: null,
      withProxy: null,
      provides: t ? t.provides : Object.create(o.provides),
      accessCache: null,
      renderCache: [],
      components: null,
      directives: null,
      propsOptions: normalizePropsOptions(r, o),
      emitsOptions: normalizeEmitsOptions(r, o),
      emit: null,
      emitted: null,
      propsDefaults: EMPTY_OBJ,
      inheritAttrs: r.inheritAttrs,
      ctx: EMPTY_OBJ,
      data: EMPTY_OBJ,
      props: EMPTY_OBJ,
      attrs: EMPTY_OBJ,
      slots: EMPTY_OBJ,
      refs: EMPTY_OBJ,
      setupState: EMPTY_OBJ,
      setupContext: null,
      suspense: n,
      suspenseId: n ? n.pendingId : 0,
      asyncDep: null,
      asyncResolved: !1,
      isMounted: !1,
      isUnmounted: !1,
      isDeactivated: !1,
      bc: null,
      c: null,
      bm: null,
      m: null,
      bu: null,
      u: null,
      um: null,
      bum: null,
      da: null,
      a: null,
      rtg: null,
      rtc: null,
      ec: null,
      sp: null
    };
  return i.ctx = createDevRenderContext(i), i.root = t ? t.root : i, i.emit = emit$1.bind(null, i), e.ce && e.ce(i), i
}
let currentInstance = null;
const getCurrentInstance = () => currentInstance || currentRenderingInstance,
  setCurrentInstance = e => {
    currentInstance = e, e.scope.on()
  },
  unsetCurrentInstance = () => {
    currentInstance && currentInstance.scope.off(), currentInstance = null
  },
  isBuiltInTag = makeMap("slot,component");

function validateComponentName(e, t) {
  const n = t.isNativeTag || NO;
  (isBuiltInTag(e) || n(e)) && warn$1("Do not use built-in or reserved HTML elements as component id: " + e)
}

function isStatefulComponent(e) {
  return 4 & e.vnode.shapeFlag
}
let isInSSRComponentSetup = !1,
  compile;

function setupComponent(e, t = !1) {
  isInSSRComponentSetup = t;
  const {
    props: n
  } = e.vnode, r = isStatefulComponent(e);
  initProps$1(e, n, r, t);
  const o = r ? setupStatefulComponent(e, t) : void 0;
  return isInSSRComponentSetup = !1, o
}

function setupStatefulComponent(e, t) {
  const n = e.type;
  if (n.name && validateComponentName(n.name, e.appContext.config), n.components) {
    const t = Object.keys(n.components);
    for (let n = 0; n < t.length; n++) validateComponentName(t[n], e.appContext.config)
  }
  if (n.directives) {
    const e = Object.keys(n.directives);
    for (let t = 0; t < e.length; t++) validateDirectiveName(e[t])
  }
  n.compilerOptions && isRuntimeOnly() && warn$1('"compilerOptions" is only supported when using a build of Vue that includes the runtime compiler. Since you are using a runtime-only build, the options should be passed via your build tool config instead.'), e.accessCache = Object.create(null), e.proxy = markRaw(new Proxy(e.ctx, PublicInstanceProxyHandlers)), exposePropsOnRenderContext(e);
  const {
    setup: r
  } = n;
  if (r) {
    const n = e.setupContext = r.length > 1 ? createSetupContext(e) : null;
    setCurrentInstance(e), pauseTracking();
    const o = callWithErrorHandling(r, e, 0, [shallowReadonly(e.props), n]);
    resetTracking(), unsetCurrentInstance(), isPromise$1(o) ? (o.then(unsetCurrentInstance, unsetCurrentInstance), warn$1("setup() returned a Promise, but the version of Vue you are using does not support it yet.")) : handleSetupResult(e, o, t)
  } else finishComponentSetup(e, t)
}

function handleSetupResult(e, t, n) {
  isFunction(t) ? e.render = t : isObject$1(t) ? (isVNode(t) && warn$1("setup() should not return VNodes directly - return a render function instead."), e.devtoolsRawSetupState = t, e.setupState = proxyRefs(t), exposeSetupStateOnRenderContext(e)) : void 0 !== t && warn$1("setup() should return an object. Received: " + (null === t ? "null" : typeof t)), finishComponentSetup(e, n)
}
const isRuntimeOnly = () => !compile;

function finishComponentSetup(e, t, n) {
  const r = e.type;
  e.render || (e.render = r.render || NOOP), setCurrentInstance(e), pauseTracking(), applyOptions$1(e), resetTracking(), unsetCurrentInstance(), r.render || e.render !== NOOP || t || (r.template ? warn$1('Component provided template option but runtime compilation is not supported in this build of Vue. Configure your bundler to alias "vue" to "vue/dist/vue.esm-bundler.js".') : warn$1("Component is missing template or render function."))
}

function createAttrsProxy(e) {
  return new Proxy(e.attrs, {
    get: (t, n) => (track(e, "get", "$attrs"), t[n]),
    set: () => (warn$1("setupContext.attrs is readonly."), !1),
    deleteProperty: () => (warn$1("setupContext.attrs is readonly."), !1)
  })
}

function createSetupContext(e) {
  const t = t => {
    e.exposed && warn$1("expose() should be called only once per setup()."), e.exposed = t || {}
  };
  let n;
  return Object.freeze({
    get attrs() {
      return n || (n = createAttrsProxy(e))
    },
    get slots() {
      return shallowReadonly(e.slots)
    },
    get emit() {
      return (t, ...n) => e.emit(t, ...n)
    },
    expose: t
  })
}

function getExposeProxy(e) {
  if (e.exposed) return e.exposeProxy || (e.exposeProxy = new Proxy(proxyRefs(markRaw(e.exposed)), {
    get: (t, n) => n in t ? t[n] : e.proxy[n]
  }))
}
const classifyRE = /(?:^|[-_])(\w)/g,
  classify = e => e.replace(classifyRE, (e => e.toUpperCase())).replace(/[-_]/g, "");

function getComponentName(e, t = !0) {
  return isFunction(e) ? e.displayName || e.name : e.name || t && e.__name
}

function formatComponentName(e, t, n = !1) {
  let r = getComponentName(t);
  if (!r && t.__file) {
    const e = t.__file.match(/([^/\\]+)\.\w+$/);
    e && (r = e[1])
  }
  if (!r && e && e.parent) {
    const n = e => {
      for (const n in e)
        if (e[n] === t) return n
    };
    r = n(e.components || e.parent.type.components) || n(e.appContext.components)
  }
  return r ? classify(r) : n ? "App" : "Anonymous"
}
const computed$1$1 = (e, t) => computed$1(e, t, isInSSRComponentSetup);

function useSlots() {
  return getContext().slots
}

function getContext() {
  const e = getCurrentInstance();
  return e || warn$1("useContext() called without active instance."), e.setupContext || (e.setupContext = createSetupContext(e))
}
const version = "3.2.37";

function unwrapper(e) {
  return unref(e)
}
const ARRAYTYPE = "[object Array]",
  OBJECTTYPE = "[object Object]";

function diff(e, t) {
  const n = {};
  return syncKeys(e, t), _diff(e, t, "", n), n
}

function syncKeys(e, t) {
  if ((e = unwrapper(e)) === t) return;
  const n = toTypeString(e),
    r = toTypeString(t);
  if (n == OBJECTTYPE && r == OBJECTTYPE)
    for (let n in t) {
      const r = e[n];
      void 0 === r ? e[n] = null : syncKeys(r, t[n])
    } else n == ARRAYTYPE && r == ARRAYTYPE && e.length >= t.length && t.forEach(((t, n) => {
      syncKeys(e[n], t)
    }))
}

function _diff(e, t, n, r) {
  if ((e = unwrapper(e)) === t) return;
  const o = toTypeString(e),
    i = toTypeString(t);
  if (o == OBJECTTYPE)
    if (i != OBJECTTYPE || Object.keys(e).length < Object.keys(t).length) setResult(r, n, e);
    else
      for (let o in e) {
        const i = unwrapper(e[o]),
          a = t[o],
          s = toTypeString(i),
          c = toTypeString(a);
        if (s != ARRAYTYPE && s != OBJECTTYPE) i != a && setResult(r, ("" == n ? "" : n + ".") + o, i);
        else if (s == ARRAYTYPE) c != ARRAYTYPE || i.length < a.length ? setResult(r, ("" == n ? "" : n + ".") + o, i) : i.forEach(((e, t) => {
          _diff(e, a[t], ("" == n ? "" : n + ".") + o + "[" + t + "]", r)
        }));
        else if (s == OBJECTTYPE)
          if (c != OBJECTTYPE || Object.keys(i).length < Object.keys(a).length) setResult(r, ("" == n ? "" : n + ".") + o, i);
          else
            for (let e in i) _diff(i[e], a[e], ("" == n ? "" : n + ".") + o + "." + e, r)
      } else o == ARRAYTYPE ? i != ARRAYTYPE || e.length < t.length ? setResult(r, n, e) : e.forEach(((e, o) => {
        _diff(e, t[o], n + "[" + o + "]", r)
      })) : setResult(r, n, e)
}

function setResult(e, t, n) {
  e[t] = n
}

function hasComponentEffect(e) {
  return queue.includes(e.update)
}

function flushCallbacks(e) {
  const t = e.ctx,
    n = t.__next_tick_callbacks;
  if (n && n.length) {
    if ({}.VUE_APP_DEBUG) {
      const r = t.$scope;
      console.log("[" + +new Date + "][" + (r.is || r.route) + "][" + e.uid + "]:flushCallbacks[" + n.length + "]")
    }
    const r = n.slice(0);
    n.length = 0;
    for (let e = 0; e < r.length; e++) r[e]()
  }
}

function nextTick$1(e, t) {
  const n = e.ctx;
  if (!n.__next_tick_pending && !hasComponentEffect(e)) {
    if ({}.VUE_APP_DEBUG) {
      const t = n.$scope;
      console.log("[" + +new Date + "][" + (t.is || t.route) + "][" + e.uid + "]:nextVueTick")
    }
    return nextTick(t && t.bind(e.proxy))
  }
  if ({}.VUE_APP_DEBUG) {
    const t = n.$scope;
    console.log("[" + +new Date + "][" + (t.is || t.route) + "][" + e.uid + "]:nextMPTick")
  }
  let r;
  return n.__next_tick_callbacks || (n.__next_tick_callbacks = []), n.__next_tick_callbacks.push((() => {
    t ? callWithErrorHandling(t.bind(e.proxy), e, 14) : r && r(e.proxy)
  })), new Promise((e => {
    r = e
  }))
}

function clone(e, t) {
  const n = typeof(e = unwrapper(e));
  if ("object" === n && null !== e) {
    let n = t.get(e);
    if (void 0 !== n) return n;
    if (isArray$3(e)) {
      const r = e.length;
      n = new Array(r), t.set(e, n);
      for (let o = 0; o < r; o++) n[o] = clone(e[o], t)
    } else {
      n = {}, t.set(e, n);
      for (const r in e) hasOwn(e, r) && (n[r] = clone(e[r], t))
    }
    return n
  }
  if ("symbol" !== n) return e
}

function deepCopy$1(e) {
  return clone(e, "undefined" != typeof WeakMap ? new WeakMap : new Map)
}

function getMPInstanceData(e, t) {
  const n = e.data,
    r = Object.create(null);
  return t.forEach((e => {
    r[e] = n[e]
  })), r
}

function patch(e, t, n) {
  if (!t) return;
  t = deepCopy$1(t);
  const r = e.ctx,
    o = r.mpType;
  if ("page" === o || "component" === o) {
    t.r0 = 1;
    const o = r.$scope,
      i = Object.keys(t),
      a = diff(t, n || getMPInstanceData(o, i));
    Object.keys(a).length ? (r.__next_tick_pending = !0, o.setData(a, (() => {
      r.__next_tick_pending = !1, flushCallbacks(e)
    })), flushPreFlushCbs(void 0, e.update)) : flushCallbacks(e)
  }
}

function initAppConfig(e) {
  e.globalProperties.$nextTick = function(e) {
    return nextTick$1(this.$, e)
  }
}

function onApplyOptions(e, t, n) {
  t.appContext.config.globalProperties.$applyOptions(e, t, n);
  const r = e.computed;
  if (r) {
    const e = Object.keys(r);
    if (e.length) {
      const n = t.ctx;
      n.$computedKeys || (n.$computedKeys = []), n.$computedKeys.push(...e)
    }
  }
  delete t.ctx.$onApplyOptions
}

function setRef$1(e, t = !1) {
  const {
    setupState: n,
    $templateRefs: r,
    ctx: {
      $scope: o,
      $mpPlatform: i
    }
  } = e;
  if ("mp-alipay" === i) return;
  if (!r || !o) return;
  if (t) return r.forEach((e => setTemplateRef(e, null, n)));
  const a = "mp-baidu" === i || "mp-toutiao" === i,
    s = e => {
      const t = o.selectAllComponents(".r").concat(o.selectAllComponents(".r-i-f"));
      return e.filter((e => {
        const r = findComponentPublicInstance(t, e.i);
        return !(!a || null !== r) || (setTemplateRef(e, r, n), !1)
      }))
    },
    c = () => {
      const t = s(r);
      t.length && e.proxy && e.proxy.$scope && e.proxy.$scope.setData({
        r1: 1
      }, (() => {
        s(t)
      }))
    };
  o._$setRef ? o._$setRef(c) : nextTick$1(e, c)
}

function findComponentPublicInstance(e, t) {
  const n = e.find((e => e && (e.properties || e.props).uI === t));
  if (n) {
    const e = n.$vm;
    return getExposeProxy(e.$) || e
  }
  return null
}

function setTemplateRef({
  r: e,
  f: t
}, n, r) {
  if (isFunction(e)) e(n, {});
  else {
    const o = isString(e),
      i = isRef(e);
    if (o || i)
      if (t) {
        if (!i) return;
        isArray$3(e.value) || (e.value = []);
        const t = e.value;
        if (-1 === t.indexOf(n)) {
          if (t.push(n), !n) return;
          onBeforeUnmount((() => remove(t, n)), n.$)
        }
      } else o ? hasOwn(r, e) && (r[e] = n) : isRef(e) ? e.value = n : warnRef(e);
    else warnRef(e)
  }
}

function warnRef(e) {
  warn$1("Invalid template ref type:", e, `(${typeof e})`)
}
var MPType, MPType2;
MPType2 = MPType || (MPType = {}), MPType2.APP = "app", MPType2.PAGE = "page", MPType2.COMPONENT = "component";
const queuePostRenderEffect$1 = queuePostFlushCb;

function mountComponent(e, t) {
  const n = e.component = createComponentInstance(e, t.parentComponent, null);
  return n.ctx.$onApplyOptions = onApplyOptions, n.ctx.$children = [], "app" === t.mpType && (n.render = NOOP), t.onBeforeSetup && t.onBeforeSetup(n, t), pushWarningContext(e), setupComponent(n), t.parentComponent && n.proxy && t.parentComponent.ctx.$children.push(getExposeProxy(n) || n.proxy), setupRenderEffect(n), popWarningContext(), n.proxy
}
const getFunctionalFallthrough = e => {
  let t;
  for (const n in e)("class" === n || "style" === n || isOn(n)) && ((t || (t = {}))[n] = e[n]);
  return t
};

function renderComponentRoot(e) {
  const {
    type: t,
    vnode: n,
    proxy: r,
    withProxy: o,
    props: i,
    propsOptions: [a],
    slots: s,
    attrs: c,
    emit: l,
    render: u,
    renderCache: p,
    data: d,
    setupState: f,
    ctx: h,
    uid: m,
    appContext: {
      app: {
        config: {
          globalProperties: {
            pruneComponentPropsCache: g
          }
        }
      }
    },
    inheritAttrs: v
  } = e;
  let y;
  e.$templateRefs = [], e.$ei = 0, g(m), e.__counter = 0 === e.__counter ? 1 : 0;
  const b = setCurrentRenderingInstance(e);
  try {
    if (4 & n.shapeFlag) {
      fallthroughAttrs(v, i, a, c);
      const e = o || r;
      y = u.call(e, e, p, i, f, d, h)
    } else {
      fallthroughAttrs(v, i, a, t.props ? c : getFunctionalFallthrough(c));
      const e = t;
      y = e.length > 1 ? e(i, {
        attrs: c,
        slots: s,
        emit: l
      }) : e(i, null)
    }
  } catch (t) {
    handleError(t, e, 1), y = !1
  }
  return setRef$1(e), setCurrentRenderingInstance(b), y
}

function fallthroughAttrs(e, t, n, r) {
  if (t && r && !1 !== e) {
    const e = Object.keys(r).filter((e => "class" !== e && "style" !== e));
    if (!e.length) return;
    n && e.some(isModelListener) ? e.forEach((e => {
      isModelListener(e) && e.slice(9) in n || (t[e] = r[e])
    })) : e.forEach((e => t[e] = r[e]))
  }
}
const updateComponentPreRender = e => {
  pauseTracking(), flushPreFlushCbs(void 0, e.update), resetTracking()
};

function componentUpdateScopedSlotsFn() {
  const e = this.$scopedSlotsData;
  if (!e || 0 === e.length) return;
  const t = this.ctx.$scope,
    n = t.data,
    r = Object.create(null);
  e.forEach((({
    path: e,
    index: t,
    data: o
  }) => {
    const i = getValueByDataPath(n, e),
      a = isString(t) ? `${e}.${t}` : `${e}[${t}]`;
    if (void 0 === i || void 0 === i[t]) r[a] = o;
    else {
      const e = diff(o, i[t]);
      Object.keys(e).forEach((t => {
        r[a + "." + t] = e[t]
      }))
    }
  })), e.length = 0, Object.keys(r).length && t.setData(r)
}

function toggleRecurse({
  effect: e,
  update: t
}, n) {
  e.allowRecurse = t.allowRecurse = n
}

function setupRenderEffect(e) {
  const t = componentUpdateScopedSlotsFn.bind(e);
  e.$updateScopedSlots = () => nextTick((() => queueJob(t)));
  const n = e.effect = new ReactiveEffect$1((() => {
      if (e.isMounted) {
        const {
          bu: t,
          u: n
        } = e;
        toggleRecurse(e, !1), updateComponentPreRender(e), t && invokeArrayFns$1(t), toggleRecurse(e, !0), patch(e, renderComponentRoot(e)), n && queuePostRenderEffect$1(n)
      } else onBeforeUnmount((() => {
        setRef$1(e, !0)
      }), e), patch(e, renderComponentRoot(e))
    }), (() => queueJob(e.update)), e.scope),
    r = e.update = n.run.bind(n);
  r.id = e.uid, toggleRecurse(e, !0), n.onTrack = e.rtc ? t => invokeArrayFns$1(e.rtc, t) : void 0, n.onTrigger = e.rtg ? t => invokeArrayFns$1(e.rtg, t) : void 0, r.ownerInstance = e, r()
}

function unmountComponent(e) {
  const {
    bum: t,
    scope: n,
    update: r,
    um: o
  } = e;
  t && invokeArrayFns$1(t), n.stop(), r && (r.active = !1), o && queuePostRenderEffect$1(o), queuePostRenderEffect$1((() => {
    e.isUnmounted = !0
  }))
}
const oldCreateApp = createAppAPI();

function createVueApp(e, t = null) {
  const n = oldCreateApp(e, t),
    r = n._context;
  initAppConfig(r.config);
  const o = e => (e.appContext = r, e.shapeFlag = 6, e),
    i = function(e, t) {
      return mountComponent(o(e), t)
    },
    a = function(e) {
      return e && unmountComponent(e.$)
    };
  return n.mount = function() {
    e.render = NOOP;
    const t = mountComponent(o({
      type: e
    }), {
      mpType: MPType.APP,
      mpInstance: null,
      parentComponent: null,
      slots: [],
      props: null
    });
    return n._instance = t.$, t.$app = n, t.$createComponent = i, t.$destroyComponent = a, r.$appInstance = t, t
  }, n.unmount = function() {
    warn$1("Cannot unmount an app.")
  }, n
}

function injectLifecycleHook(e, t, n, r) {
  isFunction(t) && injectHook(e, t.bind(n), r)
}

function initHooks$1(e, t, n) {
  (e.mpType || n.$mpType) && Object.keys(e).forEach((r => {
    if (0 === r.indexOf("on")) {
      const o = e[r];
      isArray$3(o) ? o.forEach((e => injectLifecycleHook(r, e, n, t))) : injectLifecycleHook(r, o, n, t)
    }
  }))
}

function applyOptions$2(e, t, n) {
  initHooks$1(e, t, n)
}

function set(e, t, n) {
  return e[t] = n
}

function createErrorHandler(e) {
  return function(t, n, r) {
    if (!n) throw t;
    const o = e._instance;
    if (!o || !o.proxy) throw t;
    o.proxy.$callHook(ON_ERROR, t)
  }
}

function mergeAsArray(e, t) {
  return e ? [...new Set([].concat(e, t))] : t
}

function initOptionMergeStrategies(e) {
  UniLifecycleHooks.forEach((t => {
    e[t] = mergeAsArray
  }))
}
let realAtob;
const b64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=",
  b64re = /^(?:[A-Za-z\d+/]{4})*?(?:[A-Za-z\d+/]{2}(?:==)?|[A-Za-z\d+/]{3}=?)?$/;

function b64DecodeUnicode(e) {
  return decodeURIComponent(realAtob(e).split("").map((function(e) {
    return "%" + ("00" + e.charCodeAt(0).toString(16)).slice(-2)
  })).join(""))
}

function getCurrentUserInfo() {
  const e = index$1.getStorageSync("uni_id_token") || "",
    t = e.split(".");
  if (!e || 3 !== t.length) return {
    uid: null,
    role: [],
    permission: [],
    tokenExpired: 0
  };
  let n;
  try {
    n = JSON.parse(b64DecodeUnicode(t[1]))
  } catch (e) {
    throw new Error("获取当前用户信息出错，详细错误信息为：" + e.message)
  }
  return n.tokenExpired = 1e3 * n.exp, delete n.exp, delete n.iat, n
}

function uniIdMixin(e) {
  e.uniIDHasRole = function(e) {
    const {
      role: t
    } = getCurrentUserInfo();
    return t.indexOf(e) > -1
  }, e.uniIDHasPermission = function(e) {
    const {
      permission: t
    } = getCurrentUserInfo();
    return this.uniIDHasRole("admin") || t.indexOf(e) > -1
  }, e.uniIDTokenValid = function() {
    const {
      tokenExpired: e
    } = getCurrentUserInfo();
    return e > Date.now()
  }
}

function initApp(e) {
  const t = e._context.config;
  isFunction(e._component.onError) && (t.errorHandler = createErrorHandler(e)), initOptionMergeStrategies(t.optionMergeStrategies);
  const n = t.globalProperties;
  uniIdMixin(n), n.$set = set, n.$applyOptions = applyOptions$2, index$1.invokeCreateVueAppHook(e)
}
realAtob = "function" != typeof atob ? function(e) {
  if (e = String(e).replace(/[\t\n\f\r ]+/g, ""), !b64re.test(e)) throw new Error("Failed to execute 'atob' on 'Window': The string to be decoded is not correctly encoded.");
  var t;
  e += "==".slice(2 - (3 & e.length));
  for (var n, r, o = "", i = 0; i < e.length;) t = b64.indexOf(e.charAt(i++)) << 18 | b64.indexOf(e.charAt(i++)) << 12 | (n = b64.indexOf(e.charAt(i++))) << 6 | (r = b64.indexOf(e.charAt(i++))), o += 64 === n ? String.fromCharCode(t >> 16 & 255) : 64 === r ? String.fromCharCode(t >> 16 & 255, t >> 8 & 255) : String.fromCharCode(t >> 16 & 255, t >> 8 & 255, 255 & t);
  return o
} : atob;
const propsCaches = Object.create(null);

function renderProps(e) {
  const {
    uid: t,
    __counter: n
  } = getCurrentInstance();
  return t + "," + ((propsCaches[t] || (propsCaches[t] = [])).push(guardReactiveProps(e)) - 1) + "," + n
}

function pruneComponentPropsCache(e) {
  delete propsCaches[e]
}

function findComponentPropsData(e) {
  if (!e) return;
  const [t, n] = e.split(",");
  return propsCaches[t] ? propsCaches[t][parseInt(n)] : void 0
}
var plugin = {
  install(e) {
    initApp(e), e.config.globalProperties.pruneComponentPropsCache = pruneComponentPropsCache;
    const t = e.mount;
    e.mount = function(n) {
      const r = t.call(e, n),
        o = getCreateApp();
      return o ? o(r) : "undefined" != typeof createMiniProgramApp && createMiniProgramApp(r), r
    }
  }
};

function getCreateApp() {
  const e = {}.UNI_MP_PLUGIN ? "createPluginApp" : {}.UNI_SUBPACKAGE ? "createSubpackageApp" : "createApp";
  return "undefined" != typeof global ? global[e] : "undefined" != typeof my ? my[e] : void 0
}

function vOn(e, t) {
  const n = getCurrentInstance(),
    r = n.ctx,
    o = void 0 === t || "mp-weixin" !== r.$mpPlatform && "mp-qq" !== r.$mpPlatform || !isString(t) && "number" != typeof t ? "" : "_" + t,
    i = "e" + n.$ei++ + o,
    a = r.$scope;
  if (!e) return delete a[i], i;
  const s = a[i];
  return s ? s.value = e : a[i] = createInvoker(e, n), i
}

function createInvoker(e, t) {
  const n = e => {
    patchMPEvent(e);
    let r = [e];
    e.detail && e.detail.__args__ && (r = e.detail.__args__);
    const o = n.value,
      i = () => callWithAsyncErrorHandling(patchStopImmediatePropagation(e, o), t, 5, r),
      a = e.target,
      s = !!a && (!!a.dataset && "true" === a.dataset.eventsync);
    if (!bubbles.includes(e.type) || s) {
      const t = i();
      if ("input" === e.type && (isArray$3(t) || isPromise$1(t))) return;
      return t
    }
    setTimeout(i)
  };
  return n.value = e, n
}
const bubbles = ["tap", "longpress", "longtap", "transitionend", "animationstart", "animationiteration", "animationend", "touchforcechange"];

function patchMPEvent(e) {
  e.type && e.target && (e.preventDefault = NOOP, e.stopPropagation = NOOP, e.stopImmediatePropagation = NOOP, hasOwn(e, "detail") || (e.detail = {}), hasOwn(e, "markerId") && (e.detail = "object" == typeof e.detail ? e.detail : {}, e.detail.markerId = e.markerId), isPlainObject(e.detail) && hasOwn(e.detail, "checked") && !hasOwn(e.detail, "value") && (e.detail.value = e.detail.checked), isPlainObject(e.detail) && (e.target = extend({}, e.target, e.detail)))
}

function patchStopImmediatePropagation(e, t) {
  if (isArray$3(t)) {
    const n = e.stopImmediatePropagation;
    return e.stopImmediatePropagation = () => {
      n && n.call(e), e._stopped = !0
    }, t.map((e => t => !t._stopped && e(t)))
  }
  return t
}

function vFor(e, t) {
  let n;
  if (isArray$3(e) || isString(e)) {
    n = new Array(e.length);
    for (let r = 0, o = e.length; r < o; r++) n[r] = t(e[r], r, r)
  } else if ("number" == typeof e) {
    if (!Number.isInteger(e)) return warn$1(`The v-for range expect an integer value but got ${e}.`), [];
    n = new Array(e);
    for (let r = 0; r < e; r++) n[r] = t(r + 1, r, r)
  } else if (isObject$1(e))
    if (e[Symbol.iterator]) n = Array.from(e, ((e, n) => t(e, n, n)));
    else {
      const r = Object.keys(e);
      n = new Array(r.length);
      for (let o = 0, i = r.length; o < i; o++) {
        const i = r[o];
        n[o] = t(e[i], i, o)
      }
    }
  else n = [];
  return n
}

function renderSlot(e, t = {}, n) {
  const r = getCurrentInstance(),
    {
      parent: o,
      isMounted: i,
      ctx: {
        $scope: a
      }
    } = r,
    s = (a.properties || a.props).uI;
  if (!s) return;
  if (!o && !i) return void onMounted((() => {
    renderSlot(e, t, n)
  }), r);
  const c = findScopedSlotInvoker(s, r);
  c && c(e, t, n)
}

function findScopedSlotInvoker(e, t) {
  let n = t.parent;
  for (; n;) {
    const t = n.$ssi;
    if (t && t[e]) return t[e];
    n = n.parent
  }
}

function withScopedSlot(e, {
  name: t,
  path: n,
  vueId: r
}) {
  const o = getCurrentInstance();
  e.path = n;
  const i = o.$ssi || (o.$ssi = {}),
    a = i[r] || (i[r] = createScopedSlotInvoker(o));
  return a.slots[t] ? a.slots[t].fn = e : a.slots[t] = {
    fn: e
  }, getValueByDataPath(o.ctx.$scope.data, n)
}

function createScopedSlotInvoker(e) {
  const t = (n, r, o) => {
    const i = t.slots[n];
    if (!i) return;
    const a = void 0 !== o;
    o = o || 0;
    const s = setCurrentRenderingInstance(e),
      c = i.fn(r, n + (a ? "-" + o : ""), o),
      l = i.fn.path;
    setCurrentRenderingInstance(s), (e.$scopedSlotsData || (e.$scopedSlotsData = [])).push({
      path: l,
      index: o,
      data: c
    }), e.$updateScopedSlots()
  };
  return t.slots = {}, t
}

function stringifyStyle(e) {
  return isString(e) ? e : stringify$2(normalizeStyle(e))
}

function stringify$2(e) {
  let t = "";
  if (!e || isString(e)) return t;
  for (const n in e) t += `${n.startsWith("--")?n:hyphenate(n)}:${e[n]};`;
  return t
}

function setRef(e, t, n = {}) {
  const {
    $templateRefs: r
  } = getCurrentInstance();
  r.push({
    i: t,
    r: e,
    k: n.k,
    f: n.f
  })
}
const o = (e, t) => vOn(e, t),
  f = (e, t) => vFor(e, t),
  r = (e, t, n) => renderSlot(e, t, n),
  w = (e, t) => withScopedSlot(e, t),
  s = e => stringifyStyle(e),
  e = (e, ...t) => extend(e, ...t),
  n = e => normalizeClass(e),
  t = e => toDisplayString(e),
  p = e => renderProps(e),
  sr = (e, t, n) => setRef(e, t, n);

function createApp$1(e, t = null) {
  return e && (e.mpType = "app"), createVueApp(e, t).use(plugin)
}
const createSSRApp = createApp$1,
  eventChannels = {},
  eventChannelStack = [];

function getEventChannel(e) {
  if (e) {
    const t = eventChannels[e];
    return delete eventChannels[e], t
  }
  return eventChannelStack.shift()
}
const MP_METHODS = ["createSelectorQuery", "createIntersectionObserver", "selectAllComponents", "selectComponent"];

function createEmitFn(e, t) {
  return function(n, ...r) {
    const o = t.$scope;
    if (o && n) {
      const e = {
        __args__: r
      };
      o.triggerEvent(n, e)
    }
    return e.apply(this, [n, ...r])
  }
}

function initBaseInstance(e, t) {
  const n = e.ctx;
  n.mpType = t.mpType, n.$mpType = t.mpType, n.$mpPlatform = "mp-weixin", n.$scope = t.mpInstance, n.$mp = {}, n._self = {}, e.slots = {}, isArray$3(t.slots) && t.slots.length && (t.slots.forEach((t => {
    e.slots[t] = !0
  })), e.slots[SLOT_DEFAULT_NAME] && (e.slots.default = !0)), n.getOpenerEventChannel = function() {
    return t.mpInstance.getOpenerEventChannel()
  }, n.$hasHook = hasHook, n.$callHook = callHook, e.emit = createEmitFn(e.emit, n)
}

function initComponentInstance(e, t) {
  initBaseInstance(e, t);
  const n = e.ctx;
  MP_METHODS.forEach((e => {
    n[e] = function(...t) {
      const r = n.$scope;
      if (r && r[e]) return r[e].apply(r, t)
    }
  }))
}

function initMocks(e, t, n) {
  const r = e.ctx;
  n.forEach((n => {
    hasOwn(t, n) && (e[n] = r[n] = t[n])
  }))
}

function hasHook(e) {
  const t = this.$[e];
  return !(!t || !t.length)
}

function callHook(e, t) {
  "mounted" === e ? (callHook.call(this, "bm"), this.$.isMounted = !0, e = "m") : "onLoad" === e && t && t.__id__ && (this.__eventChannel__ = getEventChannel(t.__id__), delete t.__id__);
  const n = this.$[e];
  return n && invokeArrayFns(n, t)
}
const PAGE_INIT_HOOKS = [ON_LOAD, ON_SHOW, ON_HIDE, ON_UNLOAD, ON_RESIZE, ON_TAB_ITEM_TAP, ON_REACH_BOTTOM, ON_PULL_DOWN_REFRESH, ON_ADD_TO_FAVORITES];

function findHooks(e, t = new Set) {
  if (e) {
    Object.keys(e).forEach((n => {
      0 === n.indexOf("on") && isFunction(e[n]) && t.add(n)
    }));
    {
      const {
        extends: n,
        mixins: r
      } = e;
      r && r.forEach((e => findHooks(e, t))), n && findHooks(n, t)
    }
  }
  return t
}

function initHook(e, t, n) {
  -1 !== n.indexOf(t) || hasOwn(e, t) || (e[t] = function(e) {
    return this.$vm && this.$vm.$callHook(t, e)
  })
}
const EXCLUDE_HOOKS = [ON_READY];

function initHooks(e, t, n = EXCLUDE_HOOKS) {
  t.forEach((t => initHook(e, t, n)))
}

function initUnknownHooks(e, t, n = EXCLUDE_HOOKS) {
  findHooks(t).forEach((t => initHook(e, t, n)))
}

function initRuntimeHooks(e, t) {
  if (!t) return;
  Object.keys(MINI_PROGRAM_PAGE_RUNTIME_HOOKS).forEach((n => {
    t & MINI_PROGRAM_PAGE_RUNTIME_HOOKS[n] && initHook(e, n, [])
  }))
}
const findMixinRuntimeHooks = once((() => {
  const e = [],
    t = getApp({
      allowDefault: !0
    });
  if (t && t.$vm && t.$vm.$) {
    const n = t.$vm.$.appContext.mixins;
    if (isArray$3(n)) {
      const t = Object.keys(MINI_PROGRAM_PAGE_RUNTIME_HOOKS);
      n.forEach((n => {
        t.forEach((t => {
          hasOwn(n, t) && !e.includes(t) && e.push(t)
        }))
      }))
    }
  }
  return e
}));

function initMixinRuntimeHooks(e) {
  initHooks(e, findMixinRuntimeHooks())
}
const HOOKS = [ON_SHOW, ON_HIDE, ON_ERROR, ON_THEME_CHANGE, ON_PAGE_NOT_FOUND, ON_UNHANDLE_REJECTION];

function parseApp(e, t) {
  const n = e.$,
    r = {
      globalData: e.$options && e.$options.globalData || {},
      $vm: e,
      onLaunch(t) {
        this.$vm = e;
        const r = n.ctx;
        this.$vm && r.$scope || (initBaseInstance(n, {
          mpType: "app",
          mpInstance: this,
          slots: []
        }), r.globalData = this.globalData, e.$callHook(ON_LAUNCH, t))
      }
    };
  initLocale(e);
  const o = e.$.type;
  initHooks(r, HOOKS), initUnknownHooks(r, o);
  {
    const e = o.methods;
    e && extend(r, e)
  }
  return t && t.parse(r), r
}

function initCreateApp(e) {
  return function(t) {
    return App(parseApp(t, e))
  }
}

function initCreateSubpackageApp(e) {
  return function(t) {
    const n = parseApp(t, e),
      r = getApp({
        allowDefault: !0
      });
    t.$.ctx.$scope = r;
    const o = r.globalData;
    o && Object.keys(n.globalData).forEach((e => {
      hasOwn(o, e) || (o[e] = n.globalData[e])
    })), Object.keys(n).forEach((e => {
      hasOwn(r, e) || (r[e] = n[e])
    })), initAppLifecycle(n, t), {}.UNI_SUBPACKAGE && ((wx.$subpackages || (wx.$subpackages = {}))[{}.UNI_SUBPACKAGE] = {
      $vm: t
    })
  }
}

function initAppLifecycle(e, t) {
  if (isFunction(e.onLaunch)) {
    const t = wx.getLaunchOptionsSync && wx.getLaunchOptionsSync();
    e.onLaunch(t)
  }
  isFunction(e.onShow) && wx.onAppShow && wx.onAppShow((e => {
    t.$callHook("onShow", e)
  })), isFunction(e.onHide) && wx.onAppHide && wx.onAppHide((e => {
    t.$callHook("onHide", e)
  }))
}

function initLocale(e) {
  const t = ref(normalizeLocale(wx.getSystemInfoSync().language) || LOCALE_EN);
  Object.defineProperty(e, "$locale", {
    get: () => t.value,
    set(e) {
      t.value = e
    }
  })
}

function initVueIds(e, t) {
  if (!e) return;
  const n = e.split(","),
    r = n.length;
  1 === r ? t._$vueId = n[0] : 2 === r && (t._$vueId = n[0], t._$vuePid = n[1])
}
const EXTRAS = ["externalClasses"];

function initExtraOptions(e, t) {
  EXTRAS.forEach((n => {
    hasOwn(t, n) && (e[n] = t[n])
  }))
}

function initWxsCallMethods(e, t) {
  isArray$3(t) && t.forEach((t => {
    e[t] = function(e) {
      return this.$vm[t](e)
    }
  }))
}

function selectAllComponents(e, t, n) {
  e.selectAllComponents(t).forEach((e => {
    const t = e.properties.uR;
    n[t] = e.$vm || e
  }))
}

function initRefs(e, t) {
  Object.defineProperty(e, "refs", {
    get() {
      const e = {};
      selectAllComponents(t, ".r", e);
      return t.selectAllComponents(".r-i-f").forEach((t => {
        const n = t.properties.uR;
        n && (e[n] || (e[n] = []), e[n].push(t.$vm || t))
      })), e
    }
  })
}

function findVmByVueId(e, t) {
  const n = e.$children;
  for (let e = n.length - 1; e >= 0; e--) {
    const r = n[e];
    if (r.$scope._$vueId === t) return r
  }
  let r;
  for (let e = n.length - 1; e >= 0; e--)
    if (r = findVmByVueId(n[e], t), r) return r
}
const builtInProps = ["eO", "uR", "uRIF", "uI", "uT", "uP", "uS"];

function initDefaultProps(e = !1) {
  const t = {};
  return e || (builtInProps.forEach((e => {
    t[e] = {
      type: null,
      value: ""
    }
  })), t.uS = {
    type: null,
    value: [],
    observer: function(e) {
      const t = Object.create(null);
      e && e.forEach((e => {
        t[e] = !0
      })), this.setData({
        $slots: t
      })
    }
  }), t
}

function initVirtualHostProps(e) {
  const t = {};
  return e && e.virtualHost && (t.virtualHostStyle = {
    type: null,
    value: ""
  }, t.virtualHostClass = {
    type: null,
    value: ""
  }), t
}

function initProps(e) {
  e.properties || (e.properties = {}), extend(e.properties, initDefaultProps(), initVirtualHostProps(e.options))
}
const PROP_TYPES = [String, Number, Boolean, Object, Array, null];

function parsePropType(e, t) {
  return isArray$3(e) && 1 === e.length ? e[0] : e
}

function normalizePropType(e, t) {
  const n = parsePropType(e);
  return -1 !== PROP_TYPES.indexOf(n) ? n : null
}

function initPageProps({
  properties: e
}, t) {
  isArray$3(t) ? t.forEach((t => {
    e[t] = {
      type: String,
      value: ""
    }
  })) : isPlainObject(t) && Object.keys(t).forEach((n => {
    const r = t[n];
    if (isPlainObject(r)) {
      let t = r.default;
      isFunction(t) && (t = t());
      const o = r.type;
      r.type = normalizePropType(o), e[n] = {
        type: r.type,
        value: t
      }
    } else e[n] = {
      type: normalizePropType(r)
    }
  }))
}

function findPropsData(e, t) {
  return (t ? findPagePropsData(e) : findComponentPropsData(e.uP)) || {}
}

function findPagePropsData(e) {
  const t = {};
  return isPlainObject(e) && Object.keys(e).forEach((n => {
    -1 === builtInProps.indexOf(n) && (t[n] = e[n])
  })), t
}

function initData(e) {
  return {}
}

function initPropsObserver(e) {
  const t = function() {
    const e = this.properties.uP;
    e && (this.$vm ? updateComponentProps(e, this.$vm.$) : "m" === this.properties.uT && updateMiniProgramComponentProperties(e, this))
  };
  e.observers || (e.observers = {}), e.observers.uP = t
}

function updateMiniProgramComponentProperties(e, t) {
  const n = t.properties,
    r = findComponentPropsData(e) || {};
  hasPropsChanged(n, r, !1) && t.setData(r)
}

function updateComponentProps(e, t) {
  const n = toRaw$1(t.props),
    r = findComponentPropsData(e) || {};
  hasPropsChanged(n, r) && (updateProps(t, r, n, !1), hasQueueJob(t.update) && invalidateJob(t.update), t.update())
}

function hasPropsChanged(e, t, n = !0) {
  const r = Object.keys(t);
  if (n && r.length !== Object.keys(e).length) return !0;
  for (let n = 0; n < r.length; n++) {
    const o = r[n];
    if (t[o] !== e[o]) return !0
  }
  return !1
}

function initBehaviors(e) {
  const t = e.behaviors;
  let n = e.props;
  n || (e.props = n = []);
  const r = [];
  return isArray$3(t) && t.forEach((e => {
    r.push(e.replace("uni://", "wx://")), "uni://form-field" === e && (isArray$3(n) ? (n.push("name"), n.push("value")) : (n.name = {
      type: String,
      default: ""
    }, n.value = {
      type: [String, Number, Boolean, Array, Object, Date],
      default: ""
    }))
  })), r
}

function applyOptions(e, t) {
  e.data = initData(), e.behaviors = initBehaviors(t)
}

function parseComponent(e, {
  parse: t,
  mocks: n,
  isPage: r,
  initRelation: o,
  handleLink: i,
  initLifetimes: a
}) {
  const s = {
    multipleSlots: !0,
    addGlobalClass: !0,
    pureDataPattern: /^uP$/
  };
  (e = e.default || e).options && extend(s, e.options);
  const c = {
    options: s,
    lifetimes: a({
      mocks: n,
      isPage: r,
      initRelation: o,
      vueOptions: e
    }),
    pageLifetimes: {
      show() {
        this.$vm && this.$vm.$callHook("onPageShow")
      },
      hide() {
        this.$vm && this.$vm.$callHook("onPageHide")
      },
      resize(e) {
        this.$vm && this.$vm.$callHook("onPageResize", e)
      }
    },
    methods: {
      __l: i
    }
  };
  return applyOptions(c, e), initProps(c), initPropsObserver(c), initExtraOptions(c, e), initWxsCallMethods(c.methods, e.wxsCallMethods), t && t(c, {
    handleLink: i
  }), c
}

function initCreateComponent(e) {
  return function(t) {
    return Component(parseComponent(t, e))
  }
}
let $createComponentFn, $destroyComponentFn;

function getAppVm() {
  return {}.UNI_MP_PLUGIN ? wx.$vm : {}.UNI_SUBPACKAGE ? wx.$subpackages[{}.UNI_SUBPACKAGE].$vm : getApp().$vm
}

function $createComponent(e, t) {
  $createComponentFn || ($createComponentFn = getAppVm().$createComponent);
  const n = $createComponentFn(e, t);
  return getExposeProxy(n.$) || n
}

function $destroyComponent(e) {
  return $destroyComponentFn || ($destroyComponentFn = getApp().$vm.$destroyComponent), $destroyComponentFn(e)
}

function parsePage(e, t) {
  const {
    parse: n,
    mocks: r,
    isPage: o,
    initRelation: i,
    handleLink: a,
    initLifetimes: s
  } = t, c = parseComponent(e, {
    mocks: r,
    isPage: o,
    initRelation: i,
    handleLink: a,
    initLifetimes: s
  });
  initPageProps(c, (e.default || e).props);
  const l = c.methods;
  return l.onLoad = function(e) {
    return this.options = e, this.$page = {
      fullPath: addLeadingSlash(this.route + stringifyQuery(e))
    }, this.$vm && this.$vm.$callHook(ON_LOAD, e)
  }, initHooks(l, PAGE_INIT_HOOKS), initUnknownHooks(l, e), initRuntimeHooks(l, e.__runtimeHooks), initMixinRuntimeHooks(l), n && n(c, {
    handleLink: a
  }), c
}

function initCreatePage(e) {
  return function(t) {
    return Component(parsePage(t, e))
  }
}

function initCreatePluginApp(e) {
  return function(t) {
    initAppLifecycle(parseApp(t, e), t), {}.UNI_MP_PLUGIN && (wx.$vm = t)
  }
}
const MPPage = Page,
  MPComponent = Component;

function initTriggerEvent(e) {
  const t = e.triggerEvent;
  e.triggerEvent = function(n, ...r) {
    return t.apply(e, [customizeEvent(n), ...r])
  }
}

function initMiniProgramHook(e, t, n) {
  const r = t[e];
  t[e] = r ? function(...e) {
    return initTriggerEvent(this), r.apply(this, e)
  } : function() {
    initTriggerEvent(this)
  }
}

function initLifetimes({
  mocks: e,
  isPage: t,
  initRelation: n,
  vueOptions: r
}) {
  return {
    attached() {
      let o = this.properties;
      initVueIds(o.uI, this);
      const i = {
        vuePid: this._$vuePid
      };
      n(this, i);
      const a = this,
        s = t(a);
      let c = o;
      this.$vm = $createComponent({
        type: r,
        props: findPropsData(c, s)
      }, {
        mpType: s ? "page" : "component",
        mpInstance: a,
        slots: o.uS || {},
        parentComponent: i.parent && i.parent.$,
        onBeforeSetup(t, n) {
          initRefs(t, a), initMocks(t, a, e), initComponentInstance(t, n)
        }
      })
    },
    ready() {
      this.$vm && (this.$vm.$callHook("mounted"), this.$vm.$callHook(ON_READY))
    },
    detached() {
      this.$vm && (pruneComponentPropsCache(this.$vm.$.uid), $destroyComponent(this.$vm))
    }
  }
}
Page = function(e) {
  return initMiniProgramHook(ON_LOAD, e), MPPage(e)
}, Component = function(e) {
  initMiniProgramHook("created", e);
  return e.properties && e.properties.uP || (initProps(e), initPropsObserver(e)), MPComponent(e)
};
const mocks = ["__route__", "__wxExparserNodeId__", "__wxWebviewId__"];

function isPage(e) {
  return !!e.route
}

function initRelation(e, t) {
  e.triggerEvent("__l", t)
}

function handleLink(e) {
  const t = e.detail || e.value,
    n = t.vuePid;
  let r;
  n && (r = findVmByVueId(this.$vm, n)), r || (r = this.$vm), t.parent = r
}
var parseOptions = Object.freeze({
  __proto__: null,
  mocks: mocks,
  isPage: isPage,
  initRelation: initRelation,
  handleLink: handleLink,
  initLifetimes: initLifetimes
});
const createApp = initCreateApp(),
  createPage = initCreatePage(parseOptions),
  createComponent = initCreateComponent(parseOptions),
  createPluginApp = initCreatePluginApp(),
  createSubpackageApp = initCreateSubpackageApp();
wx.createApp = global.createApp = createApp, wx.createPage = createPage, wx.createComponent = createComponent, wx.createPluginApp = global.createPluginApp = createPluginApp, wx.createSubpackageApp = global.createSubpackageApp = createSubpackageApp;
const createHook = e => (t, n = getCurrentInstance()) => {
    !isInSSRComponentSetup && injectHook(e, t, n)
  },
  onShow = createHook(ON_SHOW),
  onHide = createHook(ON_HIDE),
  onLaunch = createHook(ON_LAUNCH),
  onLoad = createHook(ON_LOAD),
  onReady = createHook(ON_READY),
  onUnload = createHook(ON_UNLOAD),
  onPageScroll = createHook(ON_PAGE_SCROLL),
  onReachBottom = createHook(ON_REACH_BOTTOM),
  onPullDownRefresh = createHook(ON_PULL_DOWN_REFRESH),
  onShareTimeline = createHook(ON_SHARE_TIMELINE),
  onAddToFavorites = createHook(ON_ADD_TO_FAVORITES),
  onShareAppMessage = createHook(ON_SHARE_APP_MESSAGE);
/*!
 * vuex v4.1.0
 * (c) 2022 Evan You
 * @license MIT
 */
var storeKey = "store";

function useStore(e) {
  return void 0 === e && (e = null), inject(null !== e ? e : storeKey)
}

function find(e, t) {
  return e.filter(t)[0]
}

function deepCopy(e, t) {
  if (void 0 === t && (t = []), null === e || "object" != typeof e) return e;
  var n = find(t, (function(t) {
    return t.original === e
  }));
  if (n) return n.copy;
  var r = Array.isArray(e) ? [] : {};
  return t.push({
    original: e,
    copy: r
  }), Object.keys(e).forEach((function(n) {
    r[n] = deepCopy(e[n], t)
  })), r
}

function forEachValue(e, t) {
  Object.keys(e).forEach((function(n) {
    return t(e[n], n)
  }))
}

function isObject(e) {
  return null !== e && "object" == typeof e
}

function isPromise(e) {
  return e && "function" == typeof e.then
}

function assert(e, t) {
  if (!e) throw new Error("[vuex] " + t)
}

function partial(e, t) {
  return function() {
    return e(t)
  }
}

function genericSubscribe(e, t, n) {
  return t.indexOf(e) < 0 && (n && n.prepend ? t.unshift(e) : t.push(e)),
    function() {
      var n = t.indexOf(e);
      n > -1 && t.splice(n, 1)
    }
}

function resetStore(e, t) {
  e._actions = Object.create(null), e._mutations = Object.create(null), e._wrappedGetters = Object.create(null), e._modulesNamespaceMap = Object.create(null);
  var n = e.state;
  installModule(e, n, [], e._modules.root, !0), resetStoreState(e, n, t)
}

function resetStoreState(e, t, n) {
  var r = e._state,
    o = e._scope;
  e.getters = {}, e._makeLocalGettersCache = Object.create(null);
  var i = e._wrappedGetters,
    a = {},
    s = {},
    c = effectScope(!0);
  c.run((function() {
    forEachValue(i, (function(t, n) {
      a[n] = partial(t, e), s[n] = computed$1$1((function() {
        return a[n]()
      })), Object.defineProperty(e.getters, n, {
        get: function() {
          return s[n].value
        },
        enumerable: !0
      })
    }))
  })), e._state = reactive({
    data: t
  }), e._scope = c, e.strict && enableStrictMode(e), r && n && e._withCommit((function() {
    r.data = null
  })), o && o.stop()
}

function installModule(e, t, n, r, o) {
  var i = !n.length,
    a = e._modules.getNamespace(n);
  if (r.namespaced && (e._modulesNamespaceMap[a] && console.error("[vuex] duplicate namespace " + a + " for the namespaced module " + n.join("/")), e._modulesNamespaceMap[a] = r), !i && !o) {
    var s = getNestedState(t, n.slice(0, -1)),
      c = n[n.length - 1];
    e._withCommit((function() {
      c in s && console.warn('[vuex] state field "' + c + '" was overridden by a module with the same name at "' + n.join(".") + '"'), s[c] = r.state
    }))
  }
  var l = r.context = makeLocalContext(e, a, n);
  r.forEachMutation((function(t, n) {
    registerMutation(e, a + n, t, l)
  })), r.forEachAction((function(t, n) {
    var r = t.root ? n : a + n,
      o = t.handler || t;
    registerAction(e, r, o, l)
  })), r.forEachGetter((function(t, n) {
    registerGetter(e, a + n, t, l)
  })), r.forEachChild((function(r, i) {
    installModule(e, t, n.concat(i), r, o)
  }))
}

function makeLocalContext(e, t, n) {
  var r = "" === t,
    o = {
      dispatch: r ? e.dispatch : function(n, r, o) {
        var i = unifyObjectStyle(n, r, o),
          a = i.payload,
          s = i.options,
          c = i.type;
        if (s && s.root || (c = t + c, e._actions[c])) return e.dispatch(c, a);
        console.error("[vuex] unknown local action type: " + i.type + ", global type: " + c)
      },
      commit: r ? e.commit : function(n, r, o) {
        var i = unifyObjectStyle(n, r, o),
          a = i.payload,
          s = i.options,
          c = i.type;
        s && s.root || (c = t + c, e._mutations[c]) ? e.commit(c, a, s) : console.error("[vuex] unknown local mutation type: " + i.type + ", global type: " + c)
      }
    };
  return Object.defineProperties(o, {
    getters: {
      get: r ? function() {
        return e.getters
      } : function() {
        return makeLocalGetters(e, t)
      }
    },
    state: {
      get: function() {
        return getNestedState(e.state, n)
      }
    }
  }), o
}

function makeLocalGetters(e, t) {
  if (!e._makeLocalGettersCache[t]) {
    var n = {},
      r = t.length;
    Object.keys(e.getters).forEach((function(o) {
      if (o.slice(0, r) === t) {
        var i = o.slice(r);
        Object.defineProperty(n, i, {
          get: function() {
            return e.getters[o]
          },
          enumerable: !0
        })
      }
    })), e._makeLocalGettersCache[t] = n
  }
  return e._makeLocalGettersCache[t]
}

function registerMutation(e, t, n, r) {
  (e._mutations[t] || (e._mutations[t] = [])).push((function(t) {
    n.call(e, r.state, t)
  }))
}

function registerAction(e, t, n, r) {
  (e._actions[t] || (e._actions[t] = [])).push((function(t) {
    var o = n.call(e, {
      dispatch: r.dispatch,
      commit: r.commit,
      getters: r.getters,
      state: r.state,
      rootGetters: e.getters,
      rootState: e.state
    }, t);
    return isPromise(o) || (o = Promise.resolve(o)), e._devtoolHook ? o.catch((function(t) {
      throw e._devtoolHook.emit("vuex:error", t), t
    })) : o
  }))
}

function registerGetter(e, t, n, r) {
  e._wrappedGetters[t] ? console.error("[vuex] duplicate getter key: " + t) : e._wrappedGetters[t] = function(e) {
    return n(r.state, r.getters, e.state, e.getters)
  }
}

function enableStrictMode(e) {
  watch((function() {
    return e._state.data
  }), (function() {
    assert(e._committing, "do not mutate vuex store state outside mutation handlers.")
  }), {
    deep: !0,
    flush: "sync"
  })
}

function getNestedState(e, t) {
  return t.reduce((function(e, t) {
    return e[t]
  }), e)
}

function unifyObjectStyle(e, t, n) {
  return isObject(e) && e.type && (n = t, t = e, e = e.type), assert("string" == typeof e, "expects string as the type, but found " + typeof e + "."), {
    type: e,
    payload: t,
    options: n
  }
}
var Module = function(e, t) {
    this.runtime = t, this._children = Object.create(null), this._rawModule = e;
    var n = e.state;
    this.state = ("function" == typeof n ? n() : n) || {}
  },
  prototypeAccessors$1 = {
    namespaced: {
      configurable: !0
    }
  };
prototypeAccessors$1.namespaced.get = function() {
  return !!this._rawModule.namespaced
}, Module.prototype.addChild = function(e, t) {
  this._children[e] = t
}, Module.prototype.removeChild = function(e) {
  delete this._children[e]
}, Module.prototype.getChild = function(e) {
  return this._children[e]
}, Module.prototype.hasChild = function(e) {
  return e in this._children
}, Module.prototype.update = function(e) {
  this._rawModule.namespaced = e.namespaced, e.actions && (this._rawModule.actions = e.actions), e.mutations && (this._rawModule.mutations = e.mutations), e.getters && (this._rawModule.getters = e.getters)
}, Module.prototype.forEachChild = function(e) {
  forEachValue(this._children, e)
}, Module.prototype.forEachGetter = function(e) {
  this._rawModule.getters && forEachValue(this._rawModule.getters, e)
}, Module.prototype.forEachAction = function(e) {
  this._rawModule.actions && forEachValue(this._rawModule.actions, e)
}, Module.prototype.forEachMutation = function(e) {
  this._rawModule.mutations && forEachValue(this._rawModule.mutations, e)
}, Object.defineProperties(Module.prototype, prototypeAccessors$1);
var ModuleCollection = function(e) {
  this.register([], e, !1)
};

function update(e, t, n) {
  if (assertRawModule(e, n), t.update(n), n.modules)
    for (var r in n.modules) {
      if (!t.getChild(r)) return void console.warn("[vuex] trying to add a new module '" + r + "' on hot reloading, manual reload is needed");
      update(e.concat(r), t.getChild(r), n.modules[r])
    }
}
ModuleCollection.prototype.get = function(e) {
  return e.reduce((function(e, t) {
    return e.getChild(t)
  }), this.root)
}, ModuleCollection.prototype.getNamespace = function(e) {
  var t = this.root;
  return e.reduce((function(e, n) {
    return e + ((t = t.getChild(n)).namespaced ? n + "/" : "")
  }), "")
}, ModuleCollection.prototype.update = function(e) {
  update([], this.root, e)
}, ModuleCollection.prototype.register = function(e, t, n) {
  var r = this;
  void 0 === n && (n = !0), assertRawModule(e, t);
  var o = new Module(t, n);
  0 === e.length ? this.root = o : this.get(e.slice(0, -1)).addChild(e[e.length - 1], o);
  t.modules && forEachValue(t.modules, (function(t, o) {
    r.register(e.concat(o), t, n)
  }))
}, ModuleCollection.prototype.unregister = function(e) {
  var t = this.get(e.slice(0, -1)),
    n = e[e.length - 1],
    r = t.getChild(n);
  r ? r.runtime && t.removeChild(n) : console.warn("[vuex] trying to unregister module '" + n + "', which is not registered")
}, ModuleCollection.prototype.isRegistered = function(e) {
  var t = this.get(e.slice(0, -1)),
    n = e[e.length - 1];
  return !!t && t.hasChild(n)
};
var functionAssert = {
    assert: function(e) {
      return "function" == typeof e
    },
    expected: "function"
  },
  objectAssert = {
    assert: function(e) {
      return "function" == typeof e || "object" == typeof e && "function" == typeof e.handler
    },
    expected: 'function or object with "handler" function'
  },
  assertTypes = {
    getters: functionAssert,
    mutations: functionAssert,
    actions: objectAssert
  };

function assertRawModule(e, t) {
  Object.keys(assertTypes).forEach((function(n) {
    if (t[n]) {
      var r = assertTypes[n];
      forEachValue(t[n], (function(t, o) {
        assert(r.assert(t), makeAssertionMessage(e, n, o, t, r.expected))
      }))
    }
  }))
}

function makeAssertionMessage(e, t, n, r, o) {
  var i = t + " should be " + o + ' but "' + t + "." + n + '"';
  return e.length > 0 && (i += ' in module "' + e.join(".") + '"'), i += " is " + JSON.stringify(r) + "."
}

function createStore(e) {
  return new Store(e)
}
var Store = function e(t) {
    var n = this;
    void 0 === t && (t = {}), assert("undefined" != typeof Promise, "vuex requires a Promise polyfill in this browser."), assert(this instanceof e, "store must be called with the new operator.");
    var r = t.plugins;
    void 0 === r && (r = []);
    var o = t.strict;
    void 0 === o && (o = !1);
    var i = t.devtools;
    this._committing = !1, this._actions = Object.create(null), this._actionSubscribers = [], this._mutations = Object.create(null), this._wrappedGetters = Object.create(null), this._modules = new ModuleCollection(t), this._modulesNamespaceMap = Object.create(null), this._subscribers = [], this._makeLocalGettersCache = Object.create(null), this._scope = null, this._devtools = i;
    var a = this,
      s = this.dispatch,
      c = this.commit;
    this.dispatch = function(e, t) {
      return s.call(a, e, t)
    }, this.commit = function(e, t, n) {
      return c.call(a, e, t, n)
    }, this.strict = o;
    var l = this._modules.root.state;
    installModule(this, l, [], this._modules.root), resetStoreState(this, l), r.forEach((function(e) {
      return e(n)
    }))
  },
  prototypeAccessors = {
    state: {
      configurable: !0
    }
  };
Store.prototype.install = function(e, t) {
  e.provide(t || storeKey, this), e.config.globalProperties.$store = this, void 0 === this._devtools || this._devtools
}, prototypeAccessors.state.get = function() {
  return this._state.data
}, prototypeAccessors.state.set = function(e) {
  assert(!1, "use store.replaceState() to explicit replace store state.")
}, Store.prototype.commit = function(e, t, n) {
  var r = this,
    o = unifyObjectStyle(e, t, n),
    i = o.type,
    a = o.payload,
    s = o.options,
    c = {
      type: i,
      payload: a
    },
    l = this._mutations[i];
  l ? (this._withCommit((function() {
    l.forEach((function(e) {
      e(a)
    }))
  })), this._subscribers.slice().forEach((function(e) {
    return e(c, r.state)
  })), s && s.silent && console.warn("[vuex] mutation type: " + i + ". Silent option has been removed. Use the filter functionality in the vue-devtools")) : console.error("[vuex] unknown mutation type: " + i)
}, Store.prototype.dispatch = function(e, t) {
  var n = this,
    r = unifyObjectStyle(e, t),
    o = r.type,
    i = r.payload,
    a = {
      type: o,
      payload: i
    },
    s = this._actions[o];
  if (s) {
    try {
      this._actionSubscribers.slice().filter((function(e) {
        return e.before
      })).forEach((function(e) {
        return e.before(a, n.state)
      }))
    } catch (e) {
      console.warn("[vuex] error in before action subscribers: "), console.error(e)
    }
    var c = s.length > 1 ? Promise.all(s.map((function(e) {
      return e(i)
    }))) : s[0](i);
    return new Promise((function(e, t) {
      c.then((function(t) {
        try {
          n._actionSubscribers.filter((function(e) {
            return e.after
          })).forEach((function(e) {
            return e.after(a, n.state)
          }))
        } catch (e) {
          console.warn("[vuex] error in after action subscribers: "), console.error(e)
        }
        e(t)
      }), (function(e) {
        try {
          n._actionSubscribers.filter((function(e) {
            return e.error
          })).forEach((function(t) {
            return t.error(a, n.state, e)
          }))
        } catch (e) {
          console.warn("[vuex] error in error action subscribers: "), console.error(e)
        }
        t(e)
      }))
    }))
  }
  console.error("[vuex] unknown action type: " + o)
}, Store.prototype.subscribe = function(e, t) {
  return genericSubscribe(e, this._subscribers, t)
}, Store.prototype.subscribeAction = function(e, t) {
  return genericSubscribe("function" == typeof e ? {
    before: e
  } : e, this._actionSubscribers, t)
}, Store.prototype.watch = function(e, t, n) {
  var r = this;
  return assert("function" == typeof e, "store.watch only accepts a function."), watch((function() {
    return e(r.state, r.getters)
  }), t, Object.assign({}, n))
}, Store.prototype.replaceState = function(e) {
  var t = this;
  this._withCommit((function() {
    t._state.data = e
  }))
}, Store.prototype.registerModule = function(e, t, n) {
  void 0 === n && (n = {}), "string" == typeof e && (e = [e]), assert(Array.isArray(e), "module path must be a string or an Array."), assert(e.length > 0, "cannot register the root module by using registerModule."), this._modules.register(e, t), installModule(this, this.state, e, this._modules.get(e), n.preserveState), resetStoreState(this, this.state)
}, Store.prototype.unregisterModule = function(e) {
  var t = this;
  "string" == typeof e && (e = [e]), assert(Array.isArray(e), "module path must be a string or an Array."), this._modules.unregister(e), this._withCommit((function() {
    delete getNestedState(t.state, e.slice(0, -1))[e[e.length - 1]]
  })), resetStore(this)
}, Store.prototype.hasModule = function(e) {
  return "string" == typeof e && (e = [e]), assert(Array.isArray(e), "module path must be a string or an Array."), this._modules.isRegistered(e)
}, Store.prototype.hotUpdate = function(e) {
  this._modules.update(e), resetStore(this, !0)
}, Store.prototype._withCommit = function(e) {
  var t = this._committing;
  this._committing = !0, e(), this._committing = t
}, Object.defineProperties(Store.prototype, prototypeAccessors);
var mapState = normalizeNamespace((function(e, t) {
    var n = {};
    return isValidMap(t) || console.error("[vuex] mapState: mapper parameter must be either an Array or an Object"), normalizeMap(t).forEach((function(t) {
      var r = t.key,
        o = t.val;
      n[r] = function() {
        var t = this.$store.state,
          n = this.$store.getters;
        if (e) {
          var r = getModuleByNamespace(this.$store, "mapState", e);
          if (!r) return;
          t = r.context.state, n = r.context.getters
        }
        return "function" == typeof o ? o.call(this, t, n) : t[o]
      }, n[r].vuex = !0
    })), n
  })),
  mapMutations = normalizeNamespace((function(e, t) {
    var n = {};
    return isValidMap(t) || console.error("[vuex] mapMutations: mapper parameter must be either an Array or an Object"), normalizeMap(t).forEach((function(t) {
      var r = t.key,
        o = t.val;
      n[r] = function() {
        for (var t = [], n = arguments.length; n--;) t[n] = arguments[n];
        var r = this.$store.commit;
        if (e) {
          var i = getModuleByNamespace(this.$store, "mapMutations", e);
          if (!i) return;
          r = i.context.commit
        }
        return "function" == typeof o ? o.apply(this, [r].concat(t)) : r.apply(this.$store, [o].concat(t))
      }
    })), n
  })),
  mapGetters = normalizeNamespace((function(e, t) {
    var n = {};
    return isValidMap(t) || console.error("[vuex] mapGetters: mapper parameter must be either an Array or an Object"), normalizeMap(t).forEach((function(t) {
      var r = t.key,
        o = t.val;
      o = e + o, n[r] = function() {
        if (!e || getModuleByNamespace(this.$store, "mapGetters", e)) {
          if (o in this.$store.getters) return this.$store.getters[o];
          console.error("[vuex] unknown getter: " + o)
        }
      }, n[r].vuex = !0
    })), n
  })),
  mapActions = normalizeNamespace((function(e, t) {
    var n = {};
    return isValidMap(t) || console.error("[vuex] mapActions: mapper parameter must be either an Array or an Object"), normalizeMap(t).forEach((function(t) {
      var r = t.key,
        o = t.val;
      n[r] = function() {
        for (var t = [], n = arguments.length; n--;) t[n] = arguments[n];
        var r = this.$store.dispatch;
        if (e) {
          var i = getModuleByNamespace(this.$store, "mapActions", e);
          if (!i) return;
          r = i.context.dispatch
        }
        return "function" == typeof o ? o.apply(this, [r].concat(t)) : r.apply(this.$store, [o].concat(t))
      }
    })), n
  })),
  createNamespacedHelpers = function(e) {
    return {
      mapState: mapState.bind(null, e),
      mapGetters: mapGetters.bind(null, e),
      mapMutations: mapMutations.bind(null, e),
      mapActions: mapActions.bind(null, e)
    }
  };

function normalizeMap(e) {
  return isValidMap(e) ? Array.isArray(e) ? e.map((function(e) {
    return {
      key: e,
      val: e
    }
  })) : Object.keys(e).map((function(t) {
    return {
      key: t,
      val: e[t]
    }
  })) : []
}

function isValidMap(e) {
  return Array.isArray(e) || isObject(e)
}

function normalizeNamespace(e) {
  return function(t, n) {
    return "string" != typeof t ? (n = t, t = "") : "/" !== t.charAt(t.length - 1) && (t += "/"), e(t, n)
  }
}

function getModuleByNamespace(e, t, n) {
  var r = e._modulesNamespaceMap[n];
  return r || console.error("[vuex] module namespace not found in " + t + "(): " + n), r
}

function createLogger(e) {
  void 0 === e && (e = {});
  var t = e.collapsed;
  void 0 === t && (t = !0);
  var n = e.filter;
  void 0 === n && (n = function(e, t, n) {
    return !0
  });
  var r = e.transformer;
  void 0 === r && (r = function(e) {
    return e
  });
  var o = e.mutationTransformer;
  void 0 === o && (o = function(e) {
    return e
  });
  var i = e.actionFilter;
  void 0 === i && (i = function(e, t) {
    return !0
  });
  var a = e.actionTransformer;
  void 0 === a && (a = function(e) {
    return e
  });
  var s = e.logMutations;
  void 0 === s && (s = !0);
  var c = e.logActions;
  void 0 === c && (c = !0);
  var l = e.logger;
  return void 0 === l && (l = console),
    function(e) {
      var u = deepCopy(e.state);
      void 0 !== l && (s && e.subscribe((function(e, i) {
        var a = deepCopy(i);
        if (n(e, u, a)) {
          var s = getFormattedTime(),
            c = o(e),
            p = "mutation " + e.type + s;
          startMessage(l, p, t), l.log("%c prev state", "color: #9E9E9E; font-weight: bold", r(u)), l.log("%c mutation", "color: #03A9F4; font-weight: bold", c), l.log("%c next state", "color: #4CAF50; font-weight: bold", r(a)), endMessage(l)
        }
        u = a
      })), c && e.subscribeAction((function(e, n) {
        if (i(e, n)) {
          var r = getFormattedTime(),
            o = a(e),
            s = "action " + e.type + r;
          startMessage(l, s, t), l.log("%c action", "color: #03A9F4; font-weight: bold", o), endMessage(l)
        }
      })))
    }
}

function startMessage(e, t, n) {
  var r = n ? e.groupCollapsed : e.group;
  try {
    r.call(e, t)
  } catch (n) {
    e.log(t)
  }
}

function endMessage(e) {
  try {
    e.groupEnd()
  } catch (t) {
    e.log("—— log end ——")
  }
}

function getFormattedTime() {
  var e = new Date;
  return " @ " + pad(e.getHours(), 2) + ":" + pad(e.getMinutes(), 2) + ":" + pad(e.getSeconds(), 2) + "." + pad(e.getMilliseconds(), 3)
}

function repeat(e, t) {
  return new Array(t + 1).join(e)
}

function pad(e, t) {
  return repeat("0", t - e.toString().length) + e
}
var index = {
    version: "4.1.0",
    Store: Store,
    storeKey: storeKey,
    createStore: createStore,
    useStore: useStore,
    mapState: mapState,
    mapMutations: mapMutations,
    mapGetters: mapGetters,
    mapActions: mapActions,
    createNamespacedHelpers: createNamespacedHelpers,
    createLogger: createLogger
  },
  commonjsGlobal = "undefined" != typeof globalThis ? globalThis : "undefined" != typeof window ? window : "undefined" != typeof global ? global : "undefined" != typeof self ? self : {};

function getDefaultExportFromCjs(e) {
  return e && e.__esModule && Object.prototype.hasOwnProperty.call(e, "default") ? e.default : e
}
var replace = String.prototype.replace,
  percentTwenties = /%20/g,
  Format = {
    RFC1738: "RFC1738",
    RFC3986: "RFC3986"
  },
  formats$3 = {
    default: Format.RFC3986,
    formatters: {
      RFC1738: function(e) {
        return replace.call(e, percentTwenties, "+")
      },
      RFC3986: function(e) {
        return String(e)
      }
    },
    RFC1738: Format.RFC1738,
    RFC3986: Format.RFC3986
  },
  formats$2 = formats$3,
  has$2 = Object.prototype.hasOwnProperty,
  isArray$2 = Array.isArray,
  hexTable = function() {
    for (var e = [], t = 0; t < 256; ++t) e.push("%" + ((t < 16 ? "0" : "") + t.toString(16)).toUpperCase());
    return e
  }(),
  compactQueue = function(e) {
    for (; e.length > 1;) {
      var t = e.pop(),
        n = t.obj[t.prop];
      if (isArray$2(n)) {
        for (var r = [], o = 0; o < n.length; ++o) void 0 !== n[o] && r.push(n[o]);
        t.obj[t.prop] = r
      }
    }
  },
  arrayToObject = function(e, t) {
    for (var n = t && t.plainObjects ? Object.create(null) : {}, r = 0; r < e.length; ++r) void 0 !== e[r] && (n[r] = e[r]);
    return n
  },
  merge = function e(t, n, r) {
    if (!n) return t;
    if ("object" != typeof n) {
      if (isArray$2(t)) t.push(n);
      else {
        if (!t || "object" != typeof t) return [t, n];
        (r && (r.plainObjects || r.allowPrototypes) || !has$2.call(Object.prototype, n)) && (t[n] = !0)
      }
      return t
    }
    if (!t || "object" != typeof t) return [t].concat(n);
    var o = t;
    return isArray$2(t) && !isArray$2(n) && (o = arrayToObject(t, r)), isArray$2(t) && isArray$2(n) ? (n.forEach((function(n, o) {
      if (has$2.call(t, o)) {
        var i = t[o];
        i && "object" == typeof i && n && "object" == typeof n ? t[o] = e(i, n, r) : t.push(n)
      } else t[o] = n
    })), t) : Object.keys(n).reduce((function(t, o) {
      var i = n[o];
      return has$2.call(t, o) ? t[o] = e(t[o], i, r) : t[o] = i, t
    }), o)
  },
  assign = function(e, t) {
    return Object.keys(t).reduce((function(e, n) {
      return e[n] = t[n], e
    }), e)
  },
  decode = function(e, t, n) {
    var r = e.replace(/\+/g, " ");
    if ("iso-8859-1" === n) return r.replace(/%[0-9a-f]{2}/gi, unescape);
    try {
      return decodeURIComponent(r)
    } catch (e) {
      return r
    }
  },
  encode = function(e, t, n, r, o) {
    if (0 === e.length) return e;
    var i = e;
    if ("symbol" == typeof e ? i = Symbol.prototype.toString.call(e) : "string" != typeof e && (i = String(e)), "iso-8859-1" === n) return escape(i).replace(/%u[0-9a-f]{4}/gi, (function(e) {
      return "%26%23" + parseInt(e.slice(2), 16) + "%3B"
    }));
    for (var a = "", s = 0; s < i.length; ++s) {
      var c = i.charCodeAt(s);
      45 === c || 46 === c || 95 === c || 126 === c || c >= 48 && c <= 57 || c >= 65 && c <= 90 || c >= 97 && c <= 122 || o === formats$2.RFC1738 && (40 === c || 41 === c) ? a += i.charAt(s) : c < 128 ? a += hexTable[c] : c < 2048 ? a += hexTable[192 | c >> 6] + hexTable[128 | 63 & c] : c < 55296 || c >= 57344 ? a += hexTable[224 | c >> 12] + hexTable[128 | c >> 6 & 63] + hexTable[128 | 63 & c] : (s += 1, c = 65536 + ((1023 & c) << 10 | 1023 & i.charCodeAt(s)), a += hexTable[240 | c >> 18] + hexTable[128 | c >> 12 & 63] + hexTable[128 | c >> 6 & 63] + hexTable[128 | 63 & c])
    }
    return a
  },
  compact = function(e) {
    for (var t = [{
        obj: {
          o: e
        },
        prop: "o"
      }], n = [], r = 0; r < t.length; ++r)
      for (var o = t[r], i = o.obj[o.prop], a = Object.keys(i), s = 0; s < a.length; ++s) {
        var c = a[s],
          l = i[c];
        "object" == typeof l && null !== l && -1 === n.indexOf(l) && (t.push({
          obj: i,
          prop: c
        }), n.push(l))
      }
    return compactQueue(t), e
  },
  isRegExp = function(e) {
    return "[object RegExp]" === Object.prototype.toString.call(e)
  },
  isBuffer = function(e) {
    return !(!e || "object" != typeof e) && !!(e.constructor && e.constructor.isBuffer && e.constructor.isBuffer(e))
  },
  combine = function(e, t) {
    return [].concat(e, t)
  },
  maybeMap = function(e, t) {
    if (isArray$2(e)) {
      for (var n = [], r = 0; r < e.length; r += 1) n.push(t(e[r]));
      return n
    }
    return t(e)
  },
  utils$2 = {
    arrayToObject: arrayToObject,
    assign: assign,
    combine: combine,
    compact: compact,
    decode: decode,
    encode: encode,
    isBuffer: isBuffer,
    isRegExp: isRegExp,
    maybeMap: maybeMap,
    merge: merge
  },
  utils$1 = utils$2,
  formats$1 = formats$3,
  has$1 = Object.prototype.hasOwnProperty,
  arrayPrefixGenerators = {
    brackets: function(e) {
      return e + "[]"
    },
    comma: "comma",
    indices: function(e, t) {
      return e + "[" + t + "]"
    },
    repeat: function(e) {
      return e
    }
  },
  isArray$1 = Array.isArray,
  split = String.prototype.split,
  push = Array.prototype.push,
  pushToArray = function(e, t) {
    push.apply(e, isArray$1(t) ? t : [t])
  },
  toISO = Date.prototype.toISOString,
  defaultFormat = formats$1.default,
  defaults$1 = {
    addQueryPrefix: !1,
    allowDots: !1,
    charset: "utf-8",
    charsetSentinel: !1,
    delimiter: "&",
    encode: !0,
    encoder: utils$1.encode,
    encodeValuesOnly: !1,
    format: defaultFormat,
    formatter: formats$1.formatters[defaultFormat],
    indices: !1,
    serializeDate: function(e) {
      return toISO.call(e)
    },
    skipNulls: !1,
    strictNullHandling: !1
  },
  isNonNullishPrimitive = function(e) {
    return "string" == typeof e || "number" == typeof e || "boolean" == typeof e || "symbol" == typeof e || "bigint" == typeof e
  },
  stringify$1 = function e(t, n, r, o, i, a, s, c, l, u, p, d, f, h) {
    var m = t;
    if ("function" == typeof s ? m = s(n, m) : m instanceof Date ? m = u(m) : "comma" === r && isArray$1(m) && (m = utils$1.maybeMap(m, (function(e) {
        return e instanceof Date ? u(e) : e
      }))), null === m) {
      if (o) return a && !f ? a(n, defaults$1.encoder, h, "key", p) : n;
      m = ""
    }
    if (isNonNullishPrimitive(m) || utils$1.isBuffer(m)) {
      if (a) {
        var g = f ? n : a(n, defaults$1.encoder, h, "key", p);
        if ("comma" === r && f) {
          for (var v = split.call(String(m), ","), y = "", b = 0; b < v.length; ++b) y += (0 === b ? "" : ",") + d(a(v[b], defaults$1.encoder, h, "value", p));
          return [d(g) + "=" + y]
        }
        return [d(g) + "=" + d(a(m, defaults$1.encoder, h, "value", p))]
      }
      return [d(n) + "=" + d(String(m))]
    }
    var x, k = [];
    if (void 0 === m) return k;
    if ("comma" === r && isArray$1(m)) x = [{
      value: m.length > 0 ? m.join(",") || null : void 0
    }];
    else if (isArray$1(s)) x = s;
    else {
      var _ = Object.keys(m);
      x = c ? _.sort(c) : _
    }
    for (var w = 0; w < x.length; ++w) {
      var C = x[w],
        S = "object" == typeof C && void 0 !== C.value ? C.value : m[C];
      if (!i || null !== S) {
        var E = isArray$1(m) ? "function" == typeof r ? r(n, C) : n : n + (l ? "." + C : "[" + C + "]");
        pushToArray(k, e(S, E, r, o, i, a, s, c, l, u, p, d, f, h))
      }
    }
    return k
  },
  normalizeStringifyOptions = function(e) {
    if (!e) return defaults$1;
    if (null !== e.encoder && void 0 !== e.encoder && "function" != typeof e.encoder) throw new TypeError("Encoder has to be a function.");
    var t = e.charset || defaults$1.charset;
    if (void 0 !== e.charset && "utf-8" !== e.charset && "iso-8859-1" !== e.charset) throw new TypeError("The charset option must be either utf-8, iso-8859-1, or undefined");
    var n = formats$1.default;
    if (void 0 !== e.format) {
      if (!has$1.call(formats$1.formatters, e.format)) throw new TypeError("Unknown format option provided.");
      n = e.format
    }
    var r = formats$1.formatters[n],
      o = defaults$1.filter;
    return ("function" == typeof e.filter || isArray$1(e.filter)) && (o = e.filter), {
      addQueryPrefix: "boolean" == typeof e.addQueryPrefix ? e.addQueryPrefix : defaults$1.addQueryPrefix,
      allowDots: void 0 === e.allowDots ? defaults$1.allowDots : !!e.allowDots,
      charset: t,
      charsetSentinel: "boolean" == typeof e.charsetSentinel ? e.charsetSentinel : defaults$1.charsetSentinel,
      delimiter: void 0 === e.delimiter ? defaults$1.delimiter : e.delimiter,
      encode: "boolean" == typeof e.encode ? e.encode : defaults$1.encode,
      encoder: "function" == typeof e.encoder ? e.encoder : defaults$1.encoder,
      encodeValuesOnly: "boolean" == typeof e.encodeValuesOnly ? e.encodeValuesOnly : defaults$1.encodeValuesOnly,
      filter: o,
      format: n,
      formatter: r,
      serializeDate: "function" == typeof e.serializeDate ? e.serializeDate : defaults$1.serializeDate,
      skipNulls: "boolean" == typeof e.skipNulls ? e.skipNulls : defaults$1.skipNulls,
      sort: "function" == typeof e.sort ? e.sort : null,
      strictNullHandling: "boolean" == typeof e.strictNullHandling ? e.strictNullHandling : defaults$1.strictNullHandling
    }
  },
  stringify_1 = function(e, t) {
    var n, r = e,
      o = normalizeStringifyOptions(t);
    "function" == typeof o.filter ? r = (0, o.filter)("", r) : isArray$1(o.filter) && (n = o.filter);
    var i, a = [];
    if ("object" != typeof r || null === r) return "";
    i = t && t.arrayFormat in arrayPrefixGenerators ? t.arrayFormat : t && "indices" in t ? t.indices ? "indices" : "repeat" : "indices";
    var s = arrayPrefixGenerators[i];
    n || (n = Object.keys(r)), o.sort && n.sort(o.sort);
    for (var c = 0; c < n.length; ++c) {
      var l = n[c];
      o.skipNulls && null === r[l] || pushToArray(a, stringify$1(r[l], l, s, o.strictNullHandling, o.skipNulls, o.encode ? o.encoder : null, o.filter, o.sort, o.allowDots, o.serializeDate, o.format, o.formatter, o.encodeValuesOnly, o.charset))
    }
    var u = a.join(o.delimiter),
      p = !0 === o.addQueryPrefix ? "?" : "";
    return o.charsetSentinel && ("iso-8859-1" === o.charset ? p += "utf8=%26%2310003%3B&" : p += "utf8=%E2%9C%93&"), u.length > 0 ? p + u : ""
  },
  utils = utils$2,
  has = Object.prototype.hasOwnProperty,
  isArray = Array.isArray,
  defaults = {
    allowDots: !1,
    allowPrototypes: !1,
    arrayLimit: 20,
    charset: "utf-8",
    charsetSentinel: !1,
    comma: !1,
    decoder: utils.decode,
    delimiter: "&",
    depth: 5,
    ignoreQueryPrefix: !1,
    interpretNumericEntities: !1,
    parameterLimit: 1e3,
    parseArrays: !0,
    plainObjects: !1,
    strictNullHandling: !1
  },
  interpretNumericEntities = function(e) {
    return e.replace(/&#(\d+);/g, (function(e, t) {
      return String.fromCharCode(parseInt(t, 10))
    }))
  },
  parseArrayValue = function(e, t) {
    return e && "string" == typeof e && t.comma && e.indexOf(",") > -1 ? e.split(",") : e
  },
  isoSentinel = "utf8=%26%2310003%3B",
  charsetSentinel = "utf8=%E2%9C%93",
  parseValues = function(e, t) {
    var n, r = {},
      o = t.ignoreQueryPrefix ? e.replace(/^\?/, "") : e,
      i = t.parameterLimit === 1 / 0 ? void 0 : t.parameterLimit,
      a = o.split(t.delimiter, i),
      s = -1,
      c = t.charset;
    if (t.charsetSentinel)
      for (n = 0; n < a.length; ++n) 0 === a[n].indexOf("utf8=") && (a[n] === charsetSentinel ? c = "utf-8" : a[n] === isoSentinel && (c = "iso-8859-1"), s = n, n = a.length);
    for (n = 0; n < a.length; ++n)
      if (n !== s) {
        var l, u, p = a[n],
          d = p.indexOf("]="),
          f = -1 === d ? p.indexOf("=") : d + 1; - 1 === f ? (l = t.decoder(p, defaults.decoder, c, "key"), u = t.strictNullHandling ? null : "") : (l = t.decoder(p.slice(0, f), defaults.decoder, c, "key"), u = utils.maybeMap(parseArrayValue(p.slice(f + 1), t), (function(e) {
          return t.decoder(e, defaults.decoder, c, "value")
        }))), u && t.interpretNumericEntities && "iso-8859-1" === c && (u = interpretNumericEntities(u)), p.indexOf("[]=") > -1 && (u = isArray(u) ? [u] : u), has.call(r, l) ? r[l] = utils.combine(r[l], u) : r[l] = u
      } return r
  },
  parseObject = function(e, t, n, r) {
    for (var o = r ? t : parseArrayValue(t, n), i = e.length - 1; i >= 0; --i) {
      var a, s = e[i];
      if ("[]" === s && n.parseArrays) a = [].concat(o);
      else {
        a = n.plainObjects ? Object.create(null) : {};
        var c = "[" === s.charAt(0) && "]" === s.charAt(s.length - 1) ? s.slice(1, -1) : s,
          l = parseInt(c, 10);
        n.parseArrays || "" !== c ? !isNaN(l) && s !== c && String(l) === c && l >= 0 && n.parseArrays && l <= n.arrayLimit ? (a = [])[l] = o : "__proto__" !== c && (a[c] = o) : a = {
          0: o
        }
      }
      o = a
    }
    return o
  },
  parseKeys = function(e, t, n, r) {
    if (e) {
      var o = n.allowDots ? e.replace(/\.([^.[]+)/g, "[$1]") : e,
        i = /(\[[^[\]]*])/g,
        a = n.depth > 0 && /(\[[^[\]]*])/.exec(o),
        s = a ? o.slice(0, a.index) : o,
        c = [];
      if (s) {
        if (!n.plainObjects && has.call(Object.prototype, s) && !n.allowPrototypes) return;
        c.push(s)
      }
      for (var l = 0; n.depth > 0 && null !== (a = i.exec(o)) && l < n.depth;) {
        if (l += 1, !n.plainObjects && has.call(Object.prototype, a[1].slice(1, -1)) && !n.allowPrototypes) return;
        c.push(a[1])
      }
      return a && c.push("[" + o.slice(a.index) + "]"), parseObject(c, t, n, r)
    }
  },
  normalizeParseOptions = function(e) {
    if (!e) return defaults;
    if (null !== e.decoder && void 0 !== e.decoder && "function" != typeof e.decoder) throw new TypeError("Decoder has to be a function.");
    if (void 0 !== e.charset && "utf-8" !== e.charset && "iso-8859-1" !== e.charset) throw new TypeError("The charset option must be either utf-8, iso-8859-1, or undefined");
    var t = void 0 === e.charset ? defaults.charset : e.charset;
    return {
      allowDots: void 0 === e.allowDots ? defaults.allowDots : !!e.allowDots,
      allowPrototypes: "boolean" == typeof e.allowPrototypes ? e.allowPrototypes : defaults.allowPrototypes,
      arrayLimit: "number" == typeof e.arrayLimit ? e.arrayLimit : defaults.arrayLimit,
      charset: t,
      charsetSentinel: "boolean" == typeof e.charsetSentinel ? e.charsetSentinel : defaults.charsetSentinel,
      comma: "boolean" == typeof e.comma ? e.comma : defaults.comma,
      decoder: "function" == typeof e.decoder ? e.decoder : defaults.decoder,
      delimiter: "string" == typeof e.delimiter || utils.isRegExp(e.delimiter) ? e.delimiter : defaults.delimiter,
      depth: "number" == typeof e.depth || !1 === e.depth ? +e.depth : defaults.depth,
      ignoreQueryPrefix: !0 === e.ignoreQueryPrefix,
      interpretNumericEntities: "boolean" == typeof e.interpretNumericEntities ? e.interpretNumericEntities : defaults.interpretNumericEntities,
      parameterLimit: "number" == typeof e.parameterLimit ? e.parameterLimit : defaults.parameterLimit,
      parseArrays: !1 !== e.parseArrays,
      plainObjects: "boolean" == typeof e.plainObjects ? e.plainObjects : defaults.plainObjects,
      strictNullHandling: "boolean" == typeof e.strictNullHandling ? e.strictNullHandling : defaults.strictNullHandling
    }
  },
  parse$1 = function(e, t) {
    var n = normalizeParseOptions(t);
    if ("" === e || null == e) return n.plainObjects ? Object.create(null) : {};
    for (var r = "string" == typeof e ? parseValues(e, n) : e, o = n.plainObjects ? Object.create(null) : {}, i = Object.keys(r), a = 0; a < i.length; ++a) {
      var s = i[a],
        c = parseKeys(s, r[s], n, "string" == typeof e);
      o = utils.merge(o, c, n)
    }
    return utils.compact(o)
  },
  stringify = stringify_1,
  parse = parse$1,
  formats = formats$3,
  lib = {
    formats: formats,
    parse: parse,
    stringify: stringify
  },
  base64 = {
    exports: {}
  },
  module2, exports2;
/*! https://mths.be/base64 v1.0.0 by @mathias | MIT license */
module2 = base64, exports2 = base64.exports,
  function(e) {
    var t = exports2,
      n = module2 && module2.exports == t && module2,
      r = "object" == typeof commonjsGlobal && commonjsGlobal;
    r.global !== r && r.window !== r || (e = r);
    var o = function(e) {
      this.message = e
    };
    (o.prototype = new Error).name = "InvalidCharacterError";
    var i = function(e) {
        throw new o(e)
      },
      a = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
      s = /[\t\n\f\r ]/g,
      c = {
        encode: function(e) {
          e = String(e), /[^\0-\xFF]/.test(e) && i("The string to be encoded contains characters outside of the Latin1 range.");
          for (var t, n, r, o, s = e.length % 3, c = "", l = -1, u = e.length - s; ++l < u;) t = e.charCodeAt(l) << 16, n = e.charCodeAt(++l) << 8, r = e.charCodeAt(++l), c += a.charAt((o = t + n + r) >> 18 & 63) + a.charAt(o >> 12 & 63) + a.charAt(o >> 6 & 63) + a.charAt(63 & o);
          return 2 == s ? (t = e.charCodeAt(l) << 8, n = e.charCodeAt(++l), c += a.charAt((o = t + n) >> 10) + a.charAt(o >> 4 & 63) + a.charAt(o << 2 & 63) + "=") : 1 == s && (o = e.charCodeAt(l), c += a.charAt(o >> 2) + a.charAt(o << 4 & 63) + "=="), c
        },
        decode: function(e) {
          var t = (e = String(e).replace(s, "")).length;
          t % 4 == 0 && (t = (e = e.replace(/==?$/, "")).length), (t % 4 == 1 || /[^+a-zA-Z0-9/]/.test(e)) && i("Invalid character: the string to be decoded is not correctly encoded.");
          for (var n, r, o = 0, c = "", l = -1; ++l < t;) r = a.indexOf(e.charAt(l)), n = o % 4 ? 64 * n + r : r, o++ % 4 && (c += String.fromCharCode(255 & n >> (-2 * o & 6)));
          return c
        },
        version: "1.0.0"
      };
    if (t && !t.nodeType)
      if (n) n.exports = c;
      else
        for (var l in c) c.hasOwnProperty(l) && (t[l] = c[l]);
    else e.base64 = c
  }(commonjsGlobal);
var Base64 = base64.exports,
  cosWxSdkV5_min = {
    exports: {}
  };
(function(module, exports) {
  var t2;
  window, t2 = function() {
    return function(e) {
      var t = {};

      function n(r) {
        if (t[r]) return t[r].exports;
        var o = t[r] = {
          i: r,
          l: !1,
          exports: {}
        };
        return e[r].call(o.exports, o, o.exports, n), o.l = !0, o.exports
      }
      return n.m = e, n.c = t, n.d = function(e, t, r) {
        n.o(e, t) || Object.defineProperty(e, t, {
          enumerable: !0,
          get: r
        })
      }, n.r = function(e) {
        "undefined" != typeof Symbol && Symbol.toStringTag && Object.defineProperty(e, Symbol.toStringTag, {
          value: "Module"
        }), Object.defineProperty(e, "__esModule", {
          value: !0
        })
      }, n.t = function(e, t) {
        if (1 & t && (e = n(e)), 8 & t) return e;
        if (4 & t && "object" == typeof e && e && e.__esModule) return e;
        var r = Object.create(null);
        if (n.r(r), Object.defineProperty(r, "default", {
            enumerable: !0,
            value: e
          }), 2 & t && "string" != typeof e)
          for (var o in e) n.d(r, o, function(t) {
            return e[t]
          }.bind(null, o));
        return r
      }, n.n = function(e) {
        var t = e && e.__esModule ? function() {
          return e.default
        } : function() {
          return e
        };
        return n.d(t, "a", t), t
      }, n.o = function(e, t) {
        return Object.prototype.hasOwnProperty.call(e, t)
      }, n.p = "/Users/chrisftian/Documents/projects/cos-sdk/cos-wx-sdk-v5/demo/lib", n(n.s = 9)
    }([function(e, t, n) {
      function r() {
        /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/facebook/regenerator/blob/main/LICENSE */
        r = function() {
          return t
        };
        var e, t = {},
          n = Object.prototype,
          o = n.hasOwnProperty,
          a = Object.defineProperty || function(e, t, n) {
            e[t] = n.value
          },
          s = "function" == typeof Symbol ? Symbol : {},
          c = s.iterator || "@@iterator",
          l = s.asyncIterator || "@@asyncIterator",
          u = s.toStringTag || "@@toStringTag";

        function p(e, t, n) {
          return Object.defineProperty(e, t, {
            value: n,
            enumerable: !0,
            configurable: !0,
            writable: !0
          }), e[t]
        }
        try {
          p({}, "")
        } catch (e) {
          p = function(e, t, n) {
            return e[t] = n
          }
        }

        function d(e, t, n, r) {
          var o = t && t.prototype instanceof b ? t : b,
            i = Object.create(o.prototype),
            s = new I(r || []);
          return a(i, "_invoke", {
            value: O(e, n, s)
          }), i
        }

        function f(e, t, n) {
          try {
            return {
              type: "normal",
              arg: e.call(t, n)
            }
          } catch (e) {
            return {
              type: "throw",
              arg: e
            }
          }
        }
        t.wrap = d;
        var h = "suspendedStart",
          m = "suspendedYield",
          g = "executing",
          v = "completed",
          y = {};

        function b() {}

        function x() {}

        function k() {}
        var _ = {};
        p(_, c, (function() {
          return this
        }));
        var w = Object.getPrototypeOf,
          C = w && w(w(N([])));
        C && C !== n && o.call(C, c) && (_ = C);
        var S = k.prototype = b.prototype = Object.create(_);

        function E(e) {
          ["next", "throw", "return"].forEach((function(t) {
            p(e, t, (function(e) {
              return this._invoke(t, e)
            }))
          }))
        }

        function A(e, t) {
          function n(r, a, s, c) {
            var l = f(e[r], e, a);
            if ("throw" !== l.type) {
              var u = l.arg,
                p = u.value;
              return p && "object" == i(p) && o.call(p, "__await") ? t.resolve(p.__await).then((function(e) {
                n("next", e, s, c)
              }), (function(e) {
                n("throw", e, s, c)
              })) : t.resolve(p).then((function(e) {
                u.value = e, s(u)
              }), (function(e) {
                return n("throw", e, s, c)
              }))
            }
            c(l.arg)
          }
          var r;
          a(this, "_invoke", {
            value: function(e, o) {
              function i() {
                return new t((function(t, r) {
                  n(e, o, t, r)
                }))
              }
              return r = r ? r.then(i, i) : i()
            }
          })
        }

        function O(t, n, r) {
          var o = h;
          return function(i, a) {
            if (o === g) throw new Error("Generator is already running");
            if (o === v) {
              if ("throw" === i) throw a;
              return {
                value: e,
                done: !0
              }
            }
            for (r.method = i, r.arg = a;;) {
              var s = r.delegate;
              if (s) {
                var c = T(s, r);
                if (c) {
                  if (c === y) continue;
                  return c
                }
              }
              if ("next" === r.method) r.sent = r._sent = r.arg;
              else if ("throw" === r.method) {
                if (o === h) throw o = v, r.arg;
                r.dispatchException(r.arg)
              } else "return" === r.method && r.abrupt("return", r.arg);
              o = g;
              var l = f(t, n, r);
              if ("normal" === l.type) {
                if (o = r.done ? v : m, l.arg === y) continue;
                return {
                  value: l.arg,
                  done: r.done
                }
              }
              "throw" === l.type && (o = v, r.method = "throw", r.arg = l.arg)
            }
          }
        }

        function T(t, n) {
          var r = n.method,
            o = t.iterator[r];
          if (o === e) return n.delegate = null, "throw" === r && t.iterator.return && (n.method = "return", n.arg = e, T(t, n), "throw" === n.method) || "return" !== r && (n.method = "throw", n.arg = new TypeError("The iterator does not provide a '" + r + "' method")), y;
          var i = f(o, t.iterator, n.arg);
          if ("throw" === i.type) return n.method = "throw", n.arg = i.arg, n.delegate = null, y;
          var a = i.arg;
          return a ? a.done ? (n[t.resultName] = a.value, n.next = t.nextLoc, "return" !== n.method && (n.method = "next", n.arg = e), n.delegate = null, y) : a : (n.method = "throw", n.arg = new TypeError("iterator result is not an object"), n.delegate = null, y)
        }

        function R(e) {
          var t = {
            tryLoc: e[0]
          };
          1 in e && (t.catchLoc = e[1]), 2 in e && (t.finallyLoc = e[2], t.afterLoc = e[3]), this.tryEntries.push(t)
        }

        function P(e) {
          var t = e.completion || {};
          t.type = "normal", delete t.arg, e.completion = t
        }

        function I(e) {
          this.tryEntries = [{
            tryLoc: "root"
          }], e.forEach(R, this), this.reset(!0)
        }

        function N(t) {
          if (t || "" === t) {
            var n = t[c];
            if (n) return n.call(t);
            if ("function" == typeof t.next) return t;
            if (!isNaN(t.length)) {
              var r = -1,
                a = function n() {
                  for (; ++r < t.length;)
                    if (o.call(t, r)) return n.value = t[r], n.done = !1, n;
                  return n.value = e, n.done = !0, n
                };
              return a.next = a
            }
          }
          throw new TypeError(i(t) + " is not iterable")
        }
        return x.prototype = k, a(S, "constructor", {
          value: k,
          configurable: !0
        }), a(k, "constructor", {
          value: x,
          configurable: !0
        }), x.displayName = p(k, u, "GeneratorFunction"), t.isGeneratorFunction = function(e) {
          var t = "function" == typeof e && e.constructor;
          return !!t && (t === x || "GeneratorFunction" === (t.displayName || t.name))
        }, t.mark = function(e) {
          return Object.setPrototypeOf ? Object.setPrototypeOf(e, k) : (e.__proto__ = k, p(e, u, "GeneratorFunction")), e.prototype = Object.create(S), e
        }, t.awrap = function(e) {
          return {
            __await: e
          }
        }, E(A.prototype), p(A.prototype, l, (function() {
          return this
        })), t.AsyncIterator = A, t.async = function(e, n, r, o, i) {
          void 0 === i && (i = Promise);
          var a = new A(d(e, n, r, o), i);
          return t.isGeneratorFunction(n) ? a : a.next().then((function(e) {
            return e.done ? e.value : a.next()
          }))
        }, E(S), p(S, u, "Generator"), p(S, c, (function() {
          return this
        })), p(S, "toString", (function() {
          return "[object Generator]"
        })), t.keys = function(e) {
          var t = Object(e),
            n = [];
          for (var r in t) n.push(r);
          return n.reverse(),
            function e() {
              for (; n.length;) {
                var r = n.pop();
                if (r in t) return e.value = r, e.done = !1, e
              }
              return e.done = !0, e
            }
        }, t.values = N, I.prototype = {
          constructor: I,
          reset: function(t) {
            if (this.prev = 0, this.next = 0, this.sent = this._sent = e, this.done = !1, this.delegate = null, this.method = "next", this.arg = e, this.tryEntries.forEach(P), !t)
              for (var n in this) "t" === n.charAt(0) && o.call(this, n) && !isNaN(+n.slice(1)) && (this[n] = e)
          },
          stop: function() {
            this.done = !0;
            var e = this.tryEntries[0].completion;
            if ("throw" === e.type) throw e.arg;
            return this.rval
          },
          dispatchException: function(t) {
            if (this.done) throw t;
            var n = this;

            function r(r, o) {
              return s.type = "throw", s.arg = t, n.next = r, o && (n.method = "next", n.arg = e), !!o
            }
            for (var i = this.tryEntries.length - 1; i >= 0; --i) {
              var a = this.tryEntries[i],
                s = a.completion;
              if ("root" === a.tryLoc) return r("end");
              if (a.tryLoc <= this.prev) {
                var c = o.call(a, "catchLoc"),
                  l = o.call(a, "finallyLoc");
                if (c && l) {
                  if (this.prev < a.catchLoc) return r(a.catchLoc, !0);
                  if (this.prev < a.finallyLoc) return r(a.finallyLoc)
                } else if (c) {
                  if (this.prev < a.catchLoc) return r(a.catchLoc, !0)
                } else {
                  if (!l) throw new Error("try statement without catch or finally");
                  if (this.prev < a.finallyLoc) return r(a.finallyLoc)
                }
              }
            }
          },
          abrupt: function(e, t) {
            for (var n = this.tryEntries.length - 1; n >= 0; --n) {
              var r = this.tryEntries[n];
              if (r.tryLoc <= this.prev && o.call(r, "finallyLoc") && this.prev < r.finallyLoc) {
                var i = r;
                break
              }
            }
            i && ("break" === e || "continue" === e) && i.tryLoc <= t && t <= i.finallyLoc && (i = null);
            var a = i ? i.completion : {};
            return a.type = e, a.arg = t, i ? (this.method = "next", this.next = i.finallyLoc, y) : this.complete(a)
          },
          complete: function(e, t) {
            if ("throw" === e.type) throw e.arg;
            return "break" === e.type || "continue" === e.type ? this.next = e.arg : "return" === e.type ? (this.rval = this.arg = e.arg, this.method = "return", this.next = "end") : "normal" === e.type && t && (this.next = t), y
          },
          finish: function(e) {
            for (var t = this.tryEntries.length - 1; t >= 0; --t) {
              var n = this.tryEntries[t];
              if (n.finallyLoc === e) return this.complete(n.completion, n.afterLoc), P(n), y
            }
          },
          catch: function(e) {
            for (var t = this.tryEntries.length - 1; t >= 0; --t) {
              var n = this.tryEntries[t];
              if (n.tryLoc === e) {
                var r = n.completion;
                if ("throw" === r.type) {
                  var o = r.arg;
                  P(n)
                }
                return o
              }
            }
            throw new Error("illegal catch attempt")
          },
          delegateYield: function(t, n, r) {
            return this.delegate = {
              iterator: N(t),
              resultName: n,
              nextLoc: r
            }, "next" === this.method && (this.arg = e), y
          }
        }, t
      }

      function o(e, t, n, r, o, i, a) {
        try {
          var s = e[i](a),
            c = s.value
        } catch (e) {
          return void n(e)
        }
        s.done ? t(c) : Promise.resolve(c).then(r, o)
      }

      function i(e) {
        return (i = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(e) {
          return typeof e
        } : function(e) {
          return e && "function" == typeof Symbol && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e
        })(e)
      }
      var a = n(11),
        s = n(15),
        c = n(16),
        l = n(21),
        u = n(4),
        p = u.btoa,
        d = wx.getFileSystemManager(),
        f = n(5);

      function h(e) {
        return encodeURIComponent(e).replace(/!/g, "%21").replace(/'/g, "%27").replace(/\(/g, "%28").replace(/\)/g, "%29").replace(/\*/g, "%2A")
      }

      function m(e, t) {
        var n = [];
        for (var r in e) e.hasOwnProperty(r) && n.push(t ? h(r).toLowerCase() : r);
        return n.sort((function(e, t) {
          return (e = e.toLowerCase()) === (t = t.toLowerCase()) ? 0 : e > t ? 1 : -1
        }))
      }
      var g = ["cache-control", "content-disposition", "content-encoding", "content-length", "content-md5", "expect", "expires", "host", "if-match", "if-modified-since", "if-none-match", "if-unmodified-since", "origin", "range", "transfer-encoding", "pic-operations"],
        v = function() {},
        y = function(e) {
          var t = {};
          for (var n in e) e.hasOwnProperty(n) && void 0 !== e[n] && null !== e[n] && (t[n] = e[n]);
          return t
        };

      function b(e) {
        return w(e, (function(e) {
          return "object" === i(e) && null !== e ? b(e) : e
        }))
      }

      function x(e, t) {
        return _(t, (function(n, r) {
          e[r] = t[r]
        })), e
      }

      function k(e) {
        return e instanceof Array
      }

      function _(e, t) {
        for (var n in e) e.hasOwnProperty(n) && t(e[n], n)
      }

      function w(e, t) {
        var n = k(e) ? [] : {};
        for (var r in e) e.hasOwnProperty(r) && (n[r] = t(e[r], r));
        return n
      }
      var C, S, E = function(e, t) {
          if (t = x({}, t), "getAuth" !== e && "getV4Auth" !== e && "getObjectUrl" !== e) {
            var n = t.Headers || {};
            t && "object" === i(t) && (function() {
              for (var e in t) t.hasOwnProperty(e) && e.indexOf("x-cos-") > -1 && (n[e] = t[e])
            }(), I.each({
              "x-cos-mfa": "MFA",
              "Content-MD5": "ContentMD5",
              "Content-Length": "ContentLength",
              "Content-Type": "ContentType",
              Expect: "Expect",
              Expires: "Expires",
              "Cache-Control": "CacheControl",
              "Content-Disposition": "ContentDisposition",
              "Content-Encoding": "ContentEncoding",
              Range: "Range",
              "If-Modified-Since": "IfModifiedSince",
              "If-Unmodified-Since": "IfUnmodifiedSince",
              "If-Match": "IfMatch",
              "If-None-Match": "IfNoneMatch",
              "x-cos-copy-source": "CopySource",
              "x-cos-copy-source-Range": "CopySourceRange",
              "x-cos-metadata-directive": "MetadataDirective",
              "x-cos-copy-source-If-Modified-Since": "CopySourceIfModifiedSince",
              "x-cos-copy-source-If-Unmodified-Since": "CopySourceIfUnmodifiedSince",
              "x-cos-copy-source-If-Match": "CopySourceIfMatch",
              "x-cos-copy-source-If-None-Match": "CopySourceIfNoneMatch",
              "x-cos-acl": "ACL",
              "x-cos-grant-read": "GrantRead",
              "x-cos-grant-write": "GrantWrite",
              "x-cos-grant-full-control": "GrantFullControl",
              "x-cos-grant-read-acp": "GrantReadAcp",
              "x-cos-grant-write-acp": "GrantWriteAcp",
              "x-cos-storage-class": "StorageClass",
              "x-cos-traffic-limit": "TrafficLimit",
              "x-cos-mime-limit": "MimeLimit",
              "x-cos-forbid-overwrite": "ForbidOverwrite",
              "x-cos-server-side-encryption-customer-algorithm": "SSECustomerAlgorithm",
              "x-cos-server-side-encryption-customer-key": "SSECustomerKey",
              "x-cos-server-side-encryption-customer-key-MD5": "SSECustomerKeyMD5",
              "x-cos-server-side-encryption": "ServerSideEncryption",
              "x-cos-server-side-encryption-cos-kms-key-id": "SSEKMSKeyId",
              "x-cos-server-side-encryption-context": "SSEContext"
            }, (function(e, r) {
              void 0 !== t[e] && (n[r] = t[e])
            })), t.Headers = y(n))
          }
          return t
        },
        A = function(e) {
          return new Promise((function(t, n) {
            d.readFile({
              filePath: e,
              success: function(e) {
                t(e.data)
              },
              fail: function(e) {
                n((null == e ? void 0 : e.errMsg) || "")
              }
            })
          }))
        },
        O = (C = r().mark((function e(t, n, o) {
          return r().wrap((function(e) {
            for (;;) switch (e.prev = e.next) {
              case 0:
                if ("postObject" !== t) {
                  e.next = 4;
                  break
                }
                o(), e.next = 21;
                break;
              case 4:
                if ("putObject" !== t) {
                  e.next = 20;
                  break
                }
                if (void 0 !== n.Body || !n.FilePath) {
                  e.next = 17;
                  break
                }
                return e.prev = 6, e.next = 9, A(n.FilePath);
              case 9:
                n.Body = e.sent, e.next = 17;
                break;
              case 12:
                return e.prev = 12, e.t0 = e.catch(6), n.Body = void 0, o({
                  error: "readFile error, ".concat(e.t0)
                }), e.abrupt("return");
              case 17:
                void 0 !== n.Body ? (n.ContentLength = n.Body.byteLength, o(null, n.ContentLength)) : o({
                  error: "missing param Body"
                }), e.next = 21;
                break;
              case 20:
                n.FilePath ? d.stat({
                  path: n.FilePath,
                  success: function(e) {
                    var t = e.stats;
                    n.FileStat = t, n.FileStat.FilePath = n.FilePath;
                    var r = t.isDirectory() ? 0 : t.size;
                    n.ContentLength = r = r || 0, o(null, r)
                  },
                  fail: function(e) {
                    o(e)
                  }
                }) : o({
                  error: "missing param FilePath"
                });
              case 21:
              case "end":
                return e.stop()
            }
          }), e, null, [
            [6, 12]
          ])
        })), S = function() {
          var e = this,
            t = arguments;
          return new Promise((function(n, r) {
            var i = C.apply(e, t);

            function a(e) {
              o(i, n, r, a, s, "next", e)
            }

            function s(e) {
              o(i, n, r, a, s, "throw", e)
            }
            a(void 0)
          }))
        }, function(e, t, n) {
          return S.apply(this, arguments)
        }),
        T = function(e) {
          return Date.now() + (e || 0)
        },
        R = function(e, t) {
          e = e.split("."), t = t.split(".");
          for (var n = Math.max(e.length, t.length); e.length < n;) e.push("0");
          for (; t.length < n;) t.push("0");
          for (var r = 0; r < n; r++) {
            var o = parseInt(e[r]),
              i = parseInt(t[r]);
            if (o > i) return 1;
            if (o < i) return -1
          }
          return 0
        },
        P = function() {
          var e = wx.getSystemInfoSync(),
            t = R(e.SDKVersion, "2.10.0") >= 0;
          return !t && e.platform,
            function() {
              return t
            }
        }(),
        I = {
          noop: v,
          formatParams: E,
          apiWrapper: function(e, t) {
            return function(n, r) {
              var o, i = this;
              if ("function" == typeof n && (r = n, n = {}), n = E(e, n), i.options.EnableTracker)
                if ("sliceUploadFile" === n.calledBySdk) o = n.tracker && n.tracker.generateSubTracker({
                  apiName: e
                });
                else if (["uploadFile", "uploadFiles"].includes(e)) o = null;
              else {
                var a = -1;
                n.Body && (a = "string" == typeof n.Body ? n.Body.length : n.Body.size || n.Body.byteLength || -1), o = new f({
                  bucket: n.Bucket,
                  region: n.Region,
                  apiName: e,
                  fileKey: n.Key,
                  fileSize: a,
                  deepTracker: i.options.DeepTracker,
                  customId: i.options.CustomId,
                  delay: i.options.TrackerDelay
                })
              }
              n.tracker = o;
              var s = function(e) {
                  return e && e.headers && (e.headers["x-cos-request-id"] && (e.RequestId = e.headers["x-cos-request-id"]), e.headers["x-ci-request-id"] && (e.RequestId = e.headers["x-ci-request-id"]), e.headers["x-cos-version-id"] && (e.VersionId = e.headers["x-cos-version-id"]), e.headers["x-cos-delete-marker"] && (e.DeleteMarker = e.headers["x-cos-delete-marker"])), e
                },
                c = function(e, t) {
                  o && o.formatResult(e, t), r && r(s(e), s(t))
                },
                l = function() {
                  if ("getService" !== e && "abortUploadTask" !== e) {
                    var t = function(e, t) {
                      var n = t.Bucket,
                        r = t.Region,
                        o = t.Key;
                      if (e.indexOf("Bucket") > -1 || "deleteMultipleObject" === e || "multipartList" === e || "listObjectVersions" === e) {
                        if (!n) return "Bucket";
                        if (!r) return "Region"
                      } else if (e.indexOf("Object") > -1 || e.indexOf("multipart") > -1 || "sliceUploadFile" === e || "abortUploadTask" === e) {
                        if (!n) return "Bucket";
                        if (!r) return "Region";
                        if (!o) return "Key"
                      }
                      return !1
                    }(e, n);
                    if (t) return "missing param " + t;
                    if (n.Region) {
                      if (n.Region.indexOf("cos.") > -1) return 'param Region should not be start with "cos."';
                      if (!/^([a-z\d-]+)$/.test(n.Region)) return "Region format error.";
                      !i.options.CompatibilityMode && -1 === n.Region.indexOf("-") && "yfb" !== n.Region && "default" !== n.Region && n.Region
                    }
                    if (n.Bucket) {
                      if (!/^([a-z\d-]+)-(\d+)$/.test(n.Bucket))
                        if (n.AppId) n.Bucket = n.Bucket + "-" + n.AppId;
                        else {
                          if (!i.options.AppId) return 'Bucket should format as "test-1250000000".';
                          n.Bucket = n.Bucket + "-" + i.options.AppId
                        } n.AppId && delete n.AppId
                    }
                    n.Key && "/" === n.Key.substr(0, 1) && (n.Key = n.Key.substr(1))
                  }
                }(),
                u = ["getAuth", "getObjectUrl"].includes(e);
              if (!u && !r) return new Promise((function(e, o) {
                if (r = function(t, n) {
                    t ? o(t) : e(n)
                  }, l) return c({
                  error: l
                });
                t.call(i, n, c)
              }));
              if (l) return c({
                error: l
              });
              var p = t.call(i, n, c);
              return u ? p : void 0
            }
          },
          xml2json: c,
          json2xml: l,
          md5: a,
          clearKey: y,
          fileSlice: function(e, t, n, r) {
            e ? d.readFile({
              filePath: e,
              position: t,
              length: n - t,
              success: function(e) {
                r(e.data)
              },
              fail: function() {
                r(null)
              }
            }) : r(null)
          },
          getBodyMd5: function(e, t, n) {
            n = n || v, e && t && t instanceof ArrayBuffer ? I.getFileMd5(t, (function(e, t) {
              n(t)
            })) : n()
          },
          getFileMd5: function(e, t) {
            var n = a(e);
            return t && t(n), n
          },
          binaryBase64: function(e) {
            var t, n, r, o = "";
            for (t = 0, n = e.length / 2; t < n; t++) r = parseInt(e[2 * t] + e[2 * t + 1], 16), o += String.fromCharCode(r);
            return p(o)
          },
          extend: x,
          isArray: k,
          isInArray: function(e, t) {
            for (var n = !1, r = 0; r < e.length; r++)
              if (t === e[r]) {
                n = !0;
                break
              } return n
          },
          makeArray: function(e) {
            return k(e) ? e : [e]
          },
          each: _,
          map: w,
          filter: function(e, t) {
            var n = k(e),
              r = n ? [] : {};
            for (var o in e) e.hasOwnProperty(o) && t(e[o], o) && (n ? r.push(e[o]) : r[o] = e[o]);
            return r
          },
          clone: b,
          attr: function(e, t, n) {
            return e && t in e ? e[t] : n
          },
          uuid: function() {
            var e = function() {
              return (65536 * (1 + Math.random()) | 0).toString(16).substring(1)
            };
            return e() + e() + "-" + e() + "-" + e() + "-" + e() + "-" + e() + e() + e()
          },
          camSafeUrlEncode: h,
          throttleOnProgress: function(e, t) {
            var n, r, o = this,
              i = 0,
              a = 0,
              s = Date.now();

            function c() {
              if (r = 0, t && "function" == typeof t) {
                n = Date.now();
                var o, c = Math.max(0, Math.round((a - i) / ((n - s) / 1e3) * 100) / 100) || 0;
                o = 0 === a && 0 === e ? 1 : Math.floor(a / e * 100) / 100 || 0, s = n, i = a;
                try {
                  t({
                    loaded: a,
                    total: e,
                    speed: c,
                    percent: o
                  })
                } catch (e) {}
              }
            }
            return function(t, n) {
              if (t && (a = t.loaded, e = t.total), n) clearTimeout(r), c();
              else {
                if (r) return;
                r = setTimeout(c, o.options.ProgressInterval)
              }
            }
          },
          getFileSize: O,
          getFileSizeByPath: function(e) {
            return new Promise((function(t, n) {
              d.stat({
                path: e,
                success: function(e) {
                  var n = e.stats,
                    r = n.isDirectory() ? 0 : n.size;
                  t(r)
                },
                fail: function(e) {
                  n((null == e ? void 0 : e.errMsg) || "")
                }
              })
            }))
          },
          getSkewTime: T,
          obj2str: function(e, t) {
            var n, r, o, i = [],
              a = m(e);
            for (n = 0; n < a.length; n++) o = void 0 === e[r = a[n]] || null === e[r] ? "" : "" + e[r], r = t ? h(r).toLowerCase() : h(r), o = h(o) || "", i.push(r + "=" + o);
            return i.join("&")
          },
          getAuth: function(e) {
            var t, n = (e = e || {}).SecretId,
              r = e.SecretKey,
              o = e.KeyTime,
              i = (e.method || e.Method || "get").toLowerCase(),
              a = b(e.Query || e.params || {}),
              c = function(e) {
                var t = {};
                for (var n in e) {
                  var r = n.toLowerCase();
                  (r.indexOf("x-cos-") > -1 || g.indexOf(r) > -1) && (t[n] = e[n])
                }
                return t
              }(b(e.Headers || e.headers || {})),
              l = e.Key || "";
            e.UseRawKey ? t = e.Pathname || e.pathname || "/" + l : 0 !== (t = e.Pathname || e.pathname || l).indexOf("/") && (t = "/" + t);
            var u = !1 !== e.ForceSignHost;
            if (!c.Host && !c.host && e.Bucket && e.Region && u && (c.Host = e.Bucket + ".cos." + e.Region + ".myqcloud.com"), n && r) {
              var p = Math.round(T(e.SystemClockOffset) / 1e3) - 1,
                d = p,
                f = e.Expires || e.expires;
              d += void 0 === f ? 900 : 1 * f || 0;
              var h = n,
                v = o || p + ";" + d,
                y = o || p + ";" + d,
                x = m(c, !0).join(";").toLowerCase(),
                k = m(a, !0).join(";").toLowerCase(),
                _ = s.HmacSHA1(y, r).toString(),
                w = [i, t, I.obj2str(a, !0), I.obj2str(c, !0), ""].join("\n"),
                C = ["sha1", v, s.SHA1(w).toString(), ""].join("\n");
              return ["q-sign-algorithm=sha1", "q-ak=" + h, "q-sign-time=" + v, "q-key-time=" + y, "q-header-list=" + x, "q-url-param-list=" + k, "q-signature=" + s.HmacSHA1(C, _).toString()].join("&")
            }
          },
          compareVersion: R,
          canFileSlice: P,
          isCIHost: function(e) {
            return /^https?:\/\/([^/]+\.)?ci\.[^/]+/.test(e)
          },
          error: function(e, t) {
            var n = e;
            return e.message = e.message || null, "string" == typeof t ? (e.error = t, e.message = t) : "object" === i(t) && null !== t && (x(e, t), (t.code || t.name) && (e.code = t.code || t.name), t.message && (e.message = t.message), t.stack && (e.stack = t.stack)), "function" == typeof Object.defineProperty && (Object.defineProperty(e, "name", {
              writable: !0,
              enumerable: !1
            }), Object.defineProperty(e, "message", {
              enumerable: !0
            })), e.name = t && t.name || e.name || e.code || "Error", e.code || (e.code = e.name), e.error || (e.error = b(n)), e
          },
          getSourceParams: function(e) {
            var t = this.options.CopySourceParser;
            if (t) return t(e);
            var n = e.match(/^([^.]+-\d+)\.cos(v6|-cdc|-internal)?\.([^.]+)\.((myqcloud\.com)|(tencentcos\.cn))\/(.+)$/);
            return n ? {
              Bucket: n[1],
              Region: n[3],
              Key: n[7]
            } : null
          },
          encodeBase64: function(e, t) {
            var n = u.encode(e);
            return t && (n = n.replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "")), n
          }
        };
      e.exports = I
    }, function(e, t, n) {
      function r(e, t) {
        return void 0 === t && (t = Object), t && "function" == typeof t.freeze ? t.freeze(e) : e
      }
      var o = r({
          HTML: "text/html",
          isHTML: function(e) {
            return e === o.HTML
          },
          XML_APPLICATION: "application/xml",
          XML_TEXT: "text/xml",
          XML_XHTML_APPLICATION: "application/xhtml+xml",
          XML_SVG_IMAGE: "image/svg+xml"
        }),
        i = r({
          HTML: "http://www.w3.org/1999/xhtml",
          isHTML: function(e) {
            return e === i.HTML
          },
          SVG: "http://www.w3.org/2000/svg",
          XML: "http://www.w3.org/XML/1998/namespace",
          XMLNS: "http://www.w3.org/2000/xmlns/"
        });
      t.assign = function(e, t) {
        if (null === e || "object" != typeof e) throw new TypeError("target is not an object");
        for (var n in t) Object.prototype.hasOwnProperty.call(t, n) && (e[n] = t[n]);
        return e
      }, t.find = function(e, t, n) {
        if (void 0 === n && (n = Array.prototype), e && "function" == typeof n.find) return n.find.call(e, t);
        for (var r = 0; r < e.length; r++)
          if (Object.prototype.hasOwnProperty.call(e, r)) {
            var o = e[r];
            if (t.call(void 0, o, r, e)) return o
          }
      }, t.freeze = r, t.MIME_TYPE = o, t.NAMESPACE = i
    }, function(e, t) {
      e.exports = function(e) {
        return e.webpackPolyfill || (e.deprecate = function() {}, e.paths = [], e.children || (e.children = []), Object.defineProperty(e, "loaded", {
          enumerable: !0,
          get: function() {
            return e.l
          }
        }), Object.defineProperty(e, "id", {
          enumerable: !0,
          get: function() {
            return e.i
          }
        }), e.webpackPolyfill = 1), e
      }
    }, function(e, t, n) {
      var r = n(1),
        o = r.find,
        i = r.NAMESPACE;

      function a(e) {
        return "" !== e
      }

      function s(e, t) {
        return e.hasOwnProperty(t) || (e[t] = !0), e
      }

      function c(e) {
        if (!e) return [];
        var t, n = (t = e) ? t.split(/[\t\n\f\r ]+/).filter(a) : [];
        return Object.keys(n.reduce(s, {}))
      }

      function l(e, t) {
        for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[n] = e[n])
      }

      function u(e, t) {
        var n = e.prototype;
        if (!(n instanceof t)) {
          let r = function() {};
          r.prototype = t.prototype, l(n, r = new r), e.prototype = n = r
        }
        n.constructor != e && (n.constructor = e)
      }
      var p = {},
        d = p.ELEMENT_NODE = 1,
        f = p.ATTRIBUTE_NODE = 2,
        h = p.TEXT_NODE = 3,
        m = p.CDATA_SECTION_NODE = 4,
        g = p.ENTITY_REFERENCE_NODE = 5,
        v = p.ENTITY_NODE = 6,
        y = p.PROCESSING_INSTRUCTION_NODE = 7,
        b = p.COMMENT_NODE = 8,
        x = p.DOCUMENT_NODE = 9,
        k = p.DOCUMENT_TYPE_NODE = 10,
        _ = p.DOCUMENT_FRAGMENT_NODE = 11,
        w = p.NOTATION_NODE = 12,
        C = {},
        S = {},
        E = (C.INDEX_SIZE_ERR = (S[1] = "Index size error", 1), C.DOMSTRING_SIZE_ERR = (S[2] = "DOMString size error", 2), C.HIERARCHY_REQUEST_ERR = (S[3] = "Hierarchy request error", 3)),
        A = (C.WRONG_DOCUMENT_ERR = (S[4] = "Wrong document", 4), C.INVALID_CHARACTER_ERR = (S[5] = "Invalid character", 5), C.NO_DATA_ALLOWED_ERR = (S[6] = "No data allowed", 6), C.NO_MODIFICATION_ALLOWED_ERR = (S[7] = "No modification allowed", 7), C.NOT_FOUND_ERR = (S[8] = "Not found", 8)),
        O = (C.NOT_SUPPORTED_ERR = (S[9] = "Not supported", 9), C.INUSE_ATTRIBUTE_ERR = (S[10] = "Attribute in use", 10));

      function T(e, t) {
        if (t instanceof Error) var n = t;
        else n = this, Error.call(this, S[e]), this.message = S[e], Error.captureStackTrace && Error.captureStackTrace(this, T);
        return n.code = e, t && (this.message = this.message + ": " + t), n
      }

      function R() {}

      function P(e, t) {
        this._node = e, this._refresh = t, I(this)
      }

      function I(e) {
        var t = e._node._inc || e._node.ownerDocument._inc;
        if (e._inc !== t) {
          var n = e._refresh(e._node);
          if (ye(e, "length", n.length), !e.$$length || n.length < e.$$length)
            for (var r = n.length; r in e; r++) Object.prototype.hasOwnProperty.call(e, r) && delete e[r];
          l(n, e), e._inc = t
        }
      }

      function N() {}

      function D(e, t) {
        for (var n = e.length; n--;)
          if (e[n] === t) return n
      }

      function M(e, t, n, r) {
        if (r ? t[D(t, r)] = n : t[t.length++] = n, e) {
          n.ownerElement = e;
          var o = e.ownerDocument;
          o && (r && F(o, e, r), s = e, c = n, (a = o) && a._inc++, c.namespaceURI === i.XMLNS && (s._nsMap[c.prefix ? c.localName : ""] = c.value))
        }
        var a, s, c
      }

      function $(e, t, n) {
        var r = D(t, n);
        if (!(r >= 0)) throw new T(A, new Error(e.tagName + "@" + n));
        for (var o = t.length - 1; r < o;) t[r] = t[++r];
        if (t.length = o, e) {
          var i = e.ownerDocument;
          i && (F(i, e, n), n.ownerElement = null)
        }
      }

      function B() {}

      function j() {}

      function L(e) {
        return ("<" == e ? "&lt;" : ">" == e && "&gt;") || "&" == e && "&amp;" || '"' == e && "&quot;" || "&#" + e.charCodeAt() + ";"
      }

      function H(e, t) {
        if (t(e)) return !0;
        if (e = e.firstChild)
          do {
            if (H(e, t)) return !0
          } while (e = e.nextSibling)
      }

      function U() {
        this.ownerDocument = this
      }

      function F(e, t, n, r) {
        e && e._inc++, n.namespaceURI === i.XMLNS && delete t._nsMap[n.prefix ? n.localName : ""]
      }

      function q(e, t, n) {
        if (e && e._inc) {
          e._inc++;
          var r = t.childNodes;
          if (n) r[r.length++] = n;
          else {
            for (var o = t.firstChild, i = 0; o;) r[i++] = o, o = o.nextSibling;
            r.length = i, delete r[r.length]
          }
        }
      }

      function z(e, t) {
        var n = t.previousSibling,
          r = t.nextSibling;
        return n ? n.nextSibling = r : e.firstChild = r, r ? r.previousSibling = n : e.lastChild = n, t.parentNode = null, t.previousSibling = null, t.nextSibling = null, q(e.ownerDocument, e), t
      }

      function V(e) {
        return e && e.nodeType === j.DOCUMENT_TYPE_NODE
      }

      function K(e) {
        return e && e.nodeType === j.ELEMENT_NODE
      }

      function G(e) {
        return e && e.nodeType === j.TEXT_NODE
      }

      function W(e, t) {
        var n = e.childNodes || [];
        if (o(n, K) || V(t)) return !1;
        var r = o(n, V);
        return !(t && r && n.indexOf(r) > n.indexOf(t))
      }

      function Y(e, t) {
        var n = e.childNodes || [];
        if (o(n, (function(e) {
            return K(e) && e !== t
          }))) return !1;
        var r = o(n, V);
        return !(t && r && n.indexOf(r) > n.indexOf(t))
      }

      function J(e, t, n) {
        var r = e.childNodes || [],
          i = t.childNodes || [];
        if (t.nodeType === j.DOCUMENT_FRAGMENT_NODE) {
          var a = i.filter(K);
          if (a.length > 1 || o(i, G)) throw new T(E, "More than one element or text in fragment");
          if (1 === a.length && !W(e, n)) throw new T(E, "Element in fragment can not be inserted before doctype")
        }
        if (K(t) && !W(e, n)) throw new T(E, "Only one element can be added and only after doctype");
        if (V(t)) {
          if (o(r, V)) throw new T(E, "Only one doctype is allowed");
          var s = o(r, K);
          if (n && r.indexOf(s) < r.indexOf(n)) throw new T(E, "Doctype can only be inserted before an element");
          if (!n && s) throw new T(E, "Doctype can not be appended since element is present")
        }
      }

      function X(e, t, n) {
        var r = e.childNodes || [],
          i = t.childNodes || [];
        if (t.nodeType === j.DOCUMENT_FRAGMENT_NODE) {
          var a = i.filter(K);
          if (a.length > 1 || o(i, G)) throw new T(E, "More than one element or text in fragment");
          if (1 === a.length && !Y(e, n)) throw new T(E, "Element in fragment can not be inserted before doctype")
        }
        if (K(t) && !Y(e, n)) throw new T(E, "Only one element can be added and only after doctype");
        if (V(t)) {
          if (o(r, (function(e) {
              return V(e) && e !== n
            }))) throw new T(E, "Only one doctype is allowed");
          var s = o(r, K);
          if (n && r.indexOf(s) < r.indexOf(n)) throw new T(E, "Doctype can only be inserted before an element")
        }
      }

      function Q(e, t, n, r) {
        (function(e, t, n) {
          if (!(r = e) || r.nodeType !== j.DOCUMENT_NODE && r.nodeType !== j.DOCUMENT_FRAGMENT_NODE && r.nodeType !== j.ELEMENT_NODE) throw new T(E, "Unexpected parent node type " + e.nodeType);
          var r;
          if (n && n.parentNode !== e) throw new T(A, "child not in parent");
          if (! function(e) {
              return e && (K(e) || G(e) || V(e) || e.nodeType === j.DOCUMENT_FRAGMENT_NODE || e.nodeType === j.COMMENT_NODE || e.nodeType === j.PROCESSING_INSTRUCTION_NODE)
            }(t) || V(t) && e.nodeType !== j.DOCUMENT_NODE) throw new T(E, "Unexpected node type " + t.nodeType + " for parent node type " + e.nodeType)
        })(e, t, n), e.nodeType === j.DOCUMENT_NODE && (r || J)(e, t, n);
        var o = t.parentNode;
        if (o && o.removeChild(t), t.nodeType === _) {
          var i = t.firstChild;
          if (null == i) return t;
          var a = t.lastChild
        } else i = a = t;
        var s = n ? n.previousSibling : e.lastChild;
        i.previousSibling = s, a.nextSibling = n, s ? s.nextSibling = i : e.firstChild = i, null == n ? e.lastChild = a : n.previousSibling = a;
        do {
          i.parentNode = e
        } while (i !== a && (i = i.nextSibling));
        return q(e.ownerDocument || e, e), t.nodeType == _ && (t.firstChild = t.lastChild = null), t
      }

      function Z() {
        this._nsMap = {}
      }

      function ee() {}

      function te() {}

      function ne() {}

      function re() {}

      function oe() {}

      function ie() {}

      function ae() {}

      function se() {}

      function ce() {}

      function le() {}

      function ue() {}

      function pe() {}

      function de(e, t) {
        var n = [],
          r = 9 == this.nodeType && this.documentElement || this,
          o = r.prefix,
          i = r.namespaceURI;
        if (i && null == o && null == (o = r.lookupPrefix(i))) var a = [{
          namespace: i,
          prefix: null
        }];
        return me(this, n, e, t, a), n.join("")
      }

      function fe(e, t, n) {
        var r = e.prefix || "",
          o = e.namespaceURI;
        if (!o) return !1;
        if ("xml" === r && o === i.XML || o === i.XMLNS) return !1;
        for (var a = n.length; a--;) {
          var s = n[a];
          if (s.prefix === r) return s.namespace !== o
        }
        return !0
      }

      function he(e, t, n) {
        e.push(" ", t, '="', n.replace(/[<>&"\t\n\r]/g, L), '"')
      }

      function me(e, t, n, r, o) {
        if (o || (o = []), r) {
          if (!(e = r(e))) return;
          if ("string" == typeof e) return void t.push(e)
        }
        switch (e.nodeType) {
          case d:
            var a = e.attributes,
              s = a.length,
              c = e.firstChild,
              l = e.tagName,
              u = l;
            if (!(n = i.isHTML(e.namespaceURI) || n) && !e.prefix && e.namespaceURI) {
              for (var p, v = 0; v < a.length; v++)
                if ("xmlns" === a.item(v).name) {
                  p = a.item(v).value;
                  break
                } if (!p)
                for (var w = o.length - 1; w >= 0; w--)
                  if ("" === (C = o[w]).prefix && C.namespace === e.namespaceURI) {
                    p = C.namespace;
                    break
                  } if (p !== e.namespaceURI)
                for (w = o.length - 1; w >= 0; w--) {
                  var C;
                  if ((C = o[w]).namespace === e.namespaceURI) {
                    C.prefix && (u = C.prefix + ":" + l);
                    break
                  }
                }
            }
            t.push("<", u);
            for (var S = 0; S < s; S++) "xmlns" == (E = a.item(S)).prefix ? o.push({
              prefix: E.localName,
              namespace: E.value
            }) : "xmlns" == E.nodeName && o.push({
              prefix: "",
              namespace: E.value
            });
            for (S = 0; S < s; S++) {
              var E, A, O;
              fe(E = a.item(S), 0, o) && (he(t, (A = E.prefix || "") ? "xmlns:" + A : "xmlns", O = E.namespaceURI), o.push({
                prefix: A,
                namespace: O
              })), me(E, t, n, r, o)
            }
            if (l === u && fe(e, 0, o) && (he(t, (A = e.prefix || "") ? "xmlns:" + A : "xmlns", O = e.namespaceURI), o.push({
                prefix: A,
                namespace: O
              })), c || n && !/^(?:meta|link|img|br|hr|input)$/i.test(l)) {
              if (t.push(">"), n && /^script$/i.test(l))
                for (; c;) c.data ? t.push(c.data) : me(c, t, n, r, o.slice()), c = c.nextSibling;
              else
                for (; c;) me(c, t, n, r, o.slice()), c = c.nextSibling;
              t.push("</", u, ">")
            } else t.push("/>");
            return;
          case x:
          case _:
            for (c = e.firstChild; c;) me(c, t, n, r, o.slice()), c = c.nextSibling;
            return;
          case f:
            return he(t, e.name, e.value);
          case h:
            return t.push(e.data.replace(/[<&>]/g, L));
          case m:
            return t.push("<![CDATA[", e.data, "]]>");
          case b:
            return t.push("\x3c!--", e.data, "--\x3e");
          case k:
            var T = e.publicId,
              R = e.systemId;
            if (t.push("<!DOCTYPE ", e.name), T) t.push(" PUBLIC ", T), R && "." != R && t.push(" ", R), t.push(">");
            else if (R && "." != R) t.push(" SYSTEM ", R, ">");
            else {
              var P = e.internalSubset;
              P && t.push(" [", P, "]"), t.push(">")
            }
            return;
          case y:
            return t.push("<?", e.target, " ", e.data, "?>");
          case g:
            return t.push("&", e.nodeName, ";");
          default:
            t.push("??", e.nodeName)
        }
      }

      function ge(e, t, n) {
        var r;
        switch (t.nodeType) {
          case d:
            (r = t.cloneNode(!1)).ownerDocument = e;
          case _:
            break;
          case f:
            n = !0
        }
        if (r || (r = t.cloneNode(!1)), r.ownerDocument = e, r.parentNode = null, n)
          for (var o = t.firstChild; o;) r.appendChild(ge(e, o, n)), o = o.nextSibling;
        return r
      }

      function ve(e, t, n) {
        var r = new t.constructor;
        for (var o in t)
          if (Object.prototype.hasOwnProperty.call(t, o)) {
            var i = t[o];
            "object" != typeof i && i != r[o] && (r[o] = i)
          } switch (t.childNodes && (r.childNodes = new R), r.ownerDocument = e, r.nodeType) {
          case d:
            var a = t.attributes,
              s = r.attributes = new N,
              c = a.length;
            s._ownerElement = r;
            for (var l = 0; l < c; l++) r.setAttributeNode(ve(e, a.item(l), !0));
            break;
          case f:
            n = !0
        }
        if (n)
          for (var u = t.firstChild; u;) r.appendChild(ve(e, u, n)), u = u.nextSibling;
        return r
      }

      function ye(e, t, n) {
        e[t] = n
      }
      C.INVALID_STATE_ERR = (S[11] = "Invalid state", 11), C.SYNTAX_ERR = (S[12] = "Syntax error", 12), C.INVALID_MODIFICATION_ERR = (S[13] = "Invalid modification", 13), C.NAMESPACE_ERR = (S[14] = "Invalid namespace", 14), C.INVALID_ACCESS_ERR = (S[15] = "Invalid access", 15), T.prototype = Error.prototype, l(C, T), R.prototype = {
        length: 0,
        item: function(e) {
          return e >= 0 && e < this.length ? this[e] : null
        },
        toString: function(e, t) {
          for (var n = [], r = 0; r < this.length; r++) me(this[r], n, e, t);
          return n.join("")
        },
        filter: function(e) {
          return Array.prototype.filter.call(this, e)
        },
        indexOf: function(e) {
          return Array.prototype.indexOf.call(this, e)
        }
      }, P.prototype.item = function(e) {
        return I(this), this[e] || null
      }, u(P, R), N.prototype = {
        length: 0,
        item: R.prototype.item,
        getNamedItem: function(e) {
          for (var t = this.length; t--;) {
            var n = this[t];
            if (n.nodeName == e) return n
          }
        },
        setNamedItem: function(e) {
          var t = e.ownerElement;
          if (t && t != this._ownerElement) throw new T(O);
          var n = this.getNamedItem(e.nodeName);
          return M(this._ownerElement, this, e, n), n
        },
        setNamedItemNS: function(e) {
          var t, n = e.ownerElement;
          if (n && n != this._ownerElement) throw new T(O);
          return t = this.getNamedItemNS(e.namespaceURI, e.localName), M(this._ownerElement, this, e, t), t
        },
        removeNamedItem: function(e) {
          var t = this.getNamedItem(e);
          return $(this._ownerElement, this, t), t
        },
        removeNamedItemNS: function(e, t) {
          var n = this.getNamedItemNS(e, t);
          return $(this._ownerElement, this, n), n
        },
        getNamedItemNS: function(e, t) {
          for (var n = this.length; n--;) {
            var r = this[n];
            if (r.localName == t && r.namespaceURI == e) return r
          }
          return null
        }
      }, B.prototype = {
        hasFeature: function(e, t) {
          return !0
        },
        createDocument: function(e, t, n) {
          var r = new U;
          if (r.implementation = this, r.childNodes = new R, r.doctype = n || null, n && r.appendChild(n), t) {
            var o = r.createElementNS(e, t);
            r.appendChild(o)
          }
          return r
        },
        createDocumentType: function(e, t, n) {
          var r = new ie;
          return r.name = e, r.nodeName = e, r.publicId = t || "", r.systemId = n || "", r
        }
      }, j.prototype = {
        firstChild: null,
        lastChild: null,
        previousSibling: null,
        nextSibling: null,
        attributes: null,
        parentNode: null,
        childNodes: null,
        ownerDocument: null,
        nodeValue: null,
        namespaceURI: null,
        prefix: null,
        localName: null,
        insertBefore: function(e, t) {
          return Q(this, e, t)
        },
        replaceChild: function(e, t) {
          Q(this, e, t, X), t && this.removeChild(t)
        },
        removeChild: function(e) {
          return z(this, e)
        },
        appendChild: function(e) {
          return this.insertBefore(e, null)
        },
        hasChildNodes: function() {
          return null != this.firstChild
        },
        cloneNode: function(e) {
          return ve(this.ownerDocument || this, this, e)
        },
        normalize: function() {
          for (var e = this.firstChild; e;) {
            var t = e.nextSibling;
            t && t.nodeType == h && e.nodeType == h ? (this.removeChild(t), e.appendData(t.data)) : (e.normalize(), e = t)
          }
        },
        isSupported: function(e, t) {
          return this.ownerDocument.implementation.hasFeature(e, t)
        },
        hasAttributes: function() {
          return this.attributes.length > 0
        },
        lookupPrefix: function(e) {
          for (var t = this; t;) {
            var n = t._nsMap;
            if (n)
              for (var r in n)
                if (Object.prototype.hasOwnProperty.call(n, r) && n[r] === e) return r;
            t = t.nodeType == f ? t.ownerDocument : t.parentNode
          }
          return null
        },
        lookupNamespaceURI: function(e) {
          for (var t = this; t;) {
            var n = t._nsMap;
            if (n && Object.prototype.hasOwnProperty.call(n, e)) return n[e];
            t = t.nodeType == f ? t.ownerDocument : t.parentNode
          }
          return null
        },
        isDefaultNamespace: function(e) {
          return null == this.lookupPrefix(e)
        }
      }, l(p, j), l(p, j.prototype), U.prototype = {
        nodeName: "#document",
        nodeType: x,
        doctype: null,
        documentElement: null,
        _inc: 1,
        insertBefore: function(e, t) {
          if (e.nodeType == _) {
            for (var n = e.firstChild; n;) {
              var r = n.nextSibling;
              this.insertBefore(n, t), n = r
            }
            return e
          }
          return Q(this, e, t), e.ownerDocument = this, null === this.documentElement && e.nodeType === d && (this.documentElement = e), e
        },
        removeChild: function(e) {
          return this.documentElement == e && (this.documentElement = null), z(this, e)
        },
        replaceChild: function(e, t) {
          Q(this, e, t, X), e.ownerDocument = this, t && this.removeChild(t), K(e) && (this.documentElement = e)
        },
        importNode: function(e, t) {
          return ge(this, e, t)
        },
        getElementById: function(e) {
          var t = null;
          return H(this.documentElement, (function(n) {
            if (n.nodeType == d && n.getAttribute("id") == e) return t = n, !0
          })), t
        },
        getElementsByClassName: function(e) {
          var t = c(e);
          return new P(this, (function(n) {
            var r = [];
            return t.length > 0 && H(n.documentElement, (function(o) {
              if (o !== n && o.nodeType === d) {
                var i = o.getAttribute("class");
                if (i) {
                  var a = e === i;
                  if (!a) {
                    var s = c(i);
                    a = t.every((l = s, function(e) {
                      return l && -1 !== l.indexOf(e)
                    }))
                  }
                  a && r.push(o)
                }
              }
              var l
            })), r
          }))
        },
        createElement: function(e) {
          var t = new Z;
          return t.ownerDocument = this, t.nodeName = e, t.tagName = e, t.localName = e, t.childNodes = new R, (t.attributes = new N)._ownerElement = t, t
        },
        createDocumentFragment: function() {
          var e = new le;
          return e.ownerDocument = this, e.childNodes = new R, e
        },
        createTextNode: function(e) {
          var t = new ne;
          return t.ownerDocument = this, t.appendData(e), t
        },
        createComment: function(e) {
          var t = new re;
          return t.ownerDocument = this, t.appendData(e), t
        },
        createCDATASection: function(e) {
          var t = new oe;
          return t.ownerDocument = this, t.appendData(e), t
        },
        createProcessingInstruction: function(e, t) {
          var n = new ue;
          return n.ownerDocument = this, n.tagName = n.nodeName = n.target = e, n.nodeValue = n.data = t, n
        },
        createAttribute: function(e) {
          var t = new ee;
          return t.ownerDocument = this, t.name = e, t.nodeName = e, t.localName = e, t.specified = !0, t
        },
        createEntityReference: function(e) {
          var t = new ce;
          return t.ownerDocument = this, t.nodeName = e, t
        },
        createElementNS: function(e, t) {
          var n = new Z,
            r = t.split(":"),
            o = n.attributes = new N;
          return n.childNodes = new R, n.ownerDocument = this, n.nodeName = t, n.tagName = t, n.namespaceURI = e, 2 == r.length ? (n.prefix = r[0], n.localName = r[1]) : n.localName = t, o._ownerElement = n, n
        },
        createAttributeNS: function(e, t) {
          var n = new ee,
            r = t.split(":");
          return n.ownerDocument = this, n.nodeName = t, n.name = t, n.namespaceURI = e, n.specified = !0, 2 == r.length ? (n.prefix = r[0], n.localName = r[1]) : n.localName = t, n
        }
      }, u(U, j), Z.prototype = {
        nodeType: d,
        hasAttribute: function(e) {
          return null != this.getAttributeNode(e)
        },
        getAttribute: function(e) {
          var t = this.getAttributeNode(e);
          return t && t.value || ""
        },
        getAttributeNode: function(e) {
          return this.attributes.getNamedItem(e)
        },
        setAttribute: function(e, t) {
          var n = this.ownerDocument.createAttribute(e);
          n.value = n.nodeValue = "" + t, this.setAttributeNode(n)
        },
        removeAttribute: function(e) {
          var t = this.getAttributeNode(e);
          t && this.removeAttributeNode(t)
        },
        appendChild: function(e) {
          return e.nodeType === _ ? this.insertBefore(e, null) : (t = this, (n = e).parentNode && n.parentNode.removeChild(n), n.parentNode = t, n.previousSibling = t.lastChild, n.nextSibling = null, n.previousSibling ? n.previousSibling.nextSibling = n : t.firstChild = n, t.lastChild = n, q(t.ownerDocument, t, n), n);
          var t, n
        },
        setAttributeNode: function(e) {
          return this.attributes.setNamedItem(e)
        },
        setAttributeNodeNS: function(e) {
          return this.attributes.setNamedItemNS(e)
        },
        removeAttributeNode: function(e) {
          return this.attributes.removeNamedItem(e.nodeName)
        },
        removeAttributeNS: function(e, t) {
          var n = this.getAttributeNodeNS(e, t);
          n && this.removeAttributeNode(n)
        },
        hasAttributeNS: function(e, t) {
          return null != this.getAttributeNodeNS(e, t)
        },
        getAttributeNS: function(e, t) {
          var n = this.getAttributeNodeNS(e, t);
          return n && n.value || ""
        },
        setAttributeNS: function(e, t, n) {
          var r = this.ownerDocument.createAttributeNS(e, t);
          r.value = r.nodeValue = "" + n, this.setAttributeNode(r)
        },
        getAttributeNodeNS: function(e, t) {
          return this.attributes.getNamedItemNS(e, t)
        },
        getElementsByTagName: function(e) {
          return new P(this, (function(t) {
            var n = [];
            return H(t, (function(r) {
              r === t || r.nodeType != d || "*" !== e && r.tagName != e || n.push(r)
            })), n
          }))
        },
        getElementsByTagNameNS: function(e, t) {
          return new P(this, (function(n) {
            var r = [];
            return H(n, (function(o) {
              o === n || o.nodeType !== d || "*" !== e && o.namespaceURI !== e || "*" !== t && o.localName != t || r.push(o)
            })), r
          }))
        }
      }, U.prototype.getElementsByTagName = Z.prototype.getElementsByTagName, U.prototype.getElementsByTagNameNS = Z.prototype.getElementsByTagNameNS, u(Z, j), ee.prototype.nodeType = f, u(ee, j), te.prototype = {
        data: "",
        substringData: function(e, t) {
          return this.data.substring(e, e + t)
        },
        appendData: function(e) {
          e = this.data + e, this.nodeValue = this.data = e, this.length = e.length
        },
        insertData: function(e, t) {
          this.replaceData(e, 0, t)
        },
        appendChild: function(e) {
          throw new Error(S[E])
        },
        deleteData: function(e, t) {
          this.replaceData(e, t, "")
        },
        replaceData: function(e, t, n) {
          n = this.data.substring(0, e) + n + this.data.substring(e + t), this.nodeValue = this.data = n, this.length = n.length
        }
      }, u(te, j), ne.prototype = {
        nodeName: "#text",
        nodeType: h,
        splitText: function(e) {
          var t = this.data,
            n = t.substring(e);
          t = t.substring(0, e), this.data = this.nodeValue = t, this.length = t.length;
          var r = this.ownerDocument.createTextNode(n);
          return this.parentNode && this.parentNode.insertBefore(r, this.nextSibling), r
        }
      }, u(ne, te), re.prototype = {
        nodeName: "#comment",
        nodeType: b
      }, u(re, te), oe.prototype = {
        nodeName: "#cdata-section",
        nodeType: m
      }, u(oe, te), ie.prototype.nodeType = k, u(ie, j), ae.prototype.nodeType = w, u(ae, j), se.prototype.nodeType = v, u(se, j), ce.prototype.nodeType = g, u(ce, j), le.prototype.nodeName = "#document-fragment", le.prototype.nodeType = _, u(le, j), ue.prototype.nodeType = y, u(ue, j), pe.prototype.serializeToString = function(e, t, n) {
        return de.call(e, t, n)
      }, j.prototype.toString = de;
      try {
        if (Object.defineProperty) {
          let e = function(t) {
            switch (t.nodeType) {
              case d:
              case _:
                var n = [];
                for (t = t.firstChild; t;) 7 !== t.nodeType && 8 !== t.nodeType && n.push(e(t)), t = t.nextSibling;
                return n.join("");
              default:
                return t.nodeValue
            }
          };
          Object.defineProperty(P.prototype, "length", {
            get: function() {
              return I(this), this.$$length
            }
          }), Object.defineProperty(j.prototype, "textContent", {
            get: function() {
              return e(this)
            },
            set: function(e) {
              switch (this.nodeType) {
                case d:
                case _:
                  for (; this.firstChild;) this.removeChild(this.firstChild);
                  (e || String(e)) && this.appendChild(this.ownerDocument.createTextNode(e));
                  break;
                default:
                  this.data = e, this.value = e, this.nodeValue = e
              }
            }
          }), ye = function(e, t, n) {
            e["$$" + t] = n
          }
        }
      } catch (e) {}
      t.DocumentType = ie, t.DOMException = T, t.DOMImplementation = B, t.Element = Z, t.Node = j, t.NodeList = R, t.XMLSerializer = pe
    }, function(e, t) {
      var n, r, o, i, a, s, c, l, u, p, d, f, h, m, g, v, y, b, x = (r = (n = n || {}).Base64, i = function(e) {
        for (var t = {}, n = 0, r = e.length; n < r; n++) t[e.charAt(n)] = n;
        return t
      }(o = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"), a = String.fromCharCode, s = function(e) {
        if (e.length < 2) return (t = e.charCodeAt(0)) < 128 ? e : t < 2048 ? a(192 | t >>> 6) + a(128 | 63 & t) : a(224 | t >>> 12 & 15) + a(128 | t >>> 6 & 63) + a(128 | 63 & t);
        var t = 65536 + 1024 * (e.charCodeAt(0) - 55296) + (e.charCodeAt(1) - 56320);
        return a(240 | t >>> 18 & 7) + a(128 | t >>> 12 & 63) + a(128 | t >>> 6 & 63) + a(128 | 63 & t)
      }, c = /[\uD800-\uDBFF][\uDC00-\uDFFFF]|[^\x00-\x7F]/g, l = function(e) {
        return e.replace(c, s)
      }, u = function(e) {
        var t = [0, 2, 1][e.length % 3],
          n = e.charCodeAt(0) << 16 | (e.length > 1 ? e.charCodeAt(1) : 0) << 8 | (e.length > 2 ? e.charCodeAt(2) : 0);
        return [o.charAt(n >>> 18), o.charAt(n >>> 12 & 63), t >= 2 ? "=" : o.charAt(n >>> 6 & 63), t >= 1 ? "=" : o.charAt(63 & n)].join("")
      }, p = n.btoa ? function(e) {
        return n.btoa(e)
      } : function(e) {
        return e.replace(/[\s\S]{1,3}/g, u)
      }, d = function(e) {
        return p(l(e))
      }, f = function(e, t) {
        return t ? d(String(e)).replace(/[+\/]/g, (function(e) {
          return "+" == e ? "-" : "_"
        })).replace(/=/g, "") : d(String(e))
      }, h = new RegExp(["[À-ß][-¿]", "[à-ï][-¿]{2}", "[ð-÷][-¿]{3}"].join("|"), "g"), m = function(e) {
        switch (e.length) {
          case 4:
            var t = ((7 & e.charCodeAt(0)) << 18 | (63 & e.charCodeAt(1)) << 12 | (63 & e.charCodeAt(2)) << 6 | 63 & e.charCodeAt(3)) - 65536;
            return a(55296 + (t >>> 10)) + a(56320 + (1023 & t));
          case 3:
            return a((15 & e.charCodeAt(0)) << 12 | (63 & e.charCodeAt(1)) << 6 | 63 & e.charCodeAt(2));
          default:
            return a((31 & e.charCodeAt(0)) << 6 | 63 & e.charCodeAt(1))
        }
      }, g = function(e) {
        return e.replace(h, m)
      }, v = function(e) {
        var t = e.length,
          n = t % 4,
          r = (t > 0 ? i[e.charAt(0)] << 18 : 0) | (t > 1 ? i[e.charAt(1)] << 12 : 0) | (t > 2 ? i[e.charAt(2)] << 6 : 0) | (t > 3 ? i[e.charAt(3)] : 0),
          o = [a(r >>> 16), a(r >>> 8 & 255), a(255 & r)];
        return o.length -= [0, 0, 2, 1][n], o.join("")
      }, y = n.atob ? function(e) {
        return n.atob(e)
      } : function(e) {
        return e.replace(/[\s\S]{1,4}/g, v)
      }, b = function(e) {
        return function(e) {
          return g(y(e))
        }(String(e).replace(/[-_]/g, (function(e) {
          return "-" == e ? "+" : "/"
        })).replace(/[^A-Za-z0-9\+\/]/g, ""))
      }, {
        VERSION: "2.1.9",
        atob: y,
        btoa: p,
        fromBase64: b,
        toBase64: f,
        utob: l,
        encode: f,
        encodeURI: function(e) {
          return f(e, !0)
        },
        btou: g,
        decode: b,
        noConflict: function() {
          var e = n.Base64;
          return n.Base64 = r, e
        }
      });
      e.exports = x
    }, function(e, t, n) {
      function r(e) {
        return (r = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(e) {
          return typeof e
        } : function(e) {
          return e && "function" == typeof Symbol && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e
        })(e)
      }

      function o() {
        /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/facebook/regenerator/blob/main/LICENSE */
        o = function() {
          return t
        };
        var e, t = {},
          n = Object.prototype,
          i = n.hasOwnProperty,
          a = Object.defineProperty || function(e, t, n) {
            e[t] = n.value
          },
          s = "function" == typeof Symbol ? Symbol : {},
          c = s.iterator || "@@iterator",
          l = s.asyncIterator || "@@asyncIterator",
          u = s.toStringTag || "@@toStringTag";

        function p(e, t, n) {
          return Object.defineProperty(e, t, {
            value: n,
            enumerable: !0,
            configurable: !0,
            writable: !0
          }), e[t]
        }
        try {
          p({}, "")
        } catch (e) {
          p = function(e, t, n) {
            return e[t] = n
          }
        }

        function d(e, t, n, r) {
          var o = t && t.prototype instanceof b ? t : b,
            i = Object.create(o.prototype),
            s = new I(r || []);
          return a(i, "_invoke", {
            value: O(e, n, s)
          }), i
        }

        function f(e, t, n) {
          try {
            return {
              type: "normal",
              arg: e.call(t, n)
            }
          } catch (e) {
            return {
              type: "throw",
              arg: e
            }
          }
        }
        t.wrap = d;
        var h = "suspendedStart",
          m = "suspendedYield",
          g = "executing",
          v = "completed",
          y = {};

        function b() {}

        function x() {}

        function k() {}
        var _ = {};
        p(_, c, (function() {
          return this
        }));
        var w = Object.getPrototypeOf,
          C = w && w(w(N([])));
        C && C !== n && i.call(C, c) && (_ = C);
        var S = k.prototype = b.prototype = Object.create(_);

        function E(e) {
          ["next", "throw", "return"].forEach((function(t) {
            p(e, t, (function(e) {
              return this._invoke(t, e)
            }))
          }))
        }

        function A(e, t) {
          function n(o, a, s, c) {
            var l = f(e[o], e, a);
            if ("throw" !== l.type) {
              var u = l.arg,
                p = u.value;
              return p && "object" == r(p) && i.call(p, "__await") ? t.resolve(p.__await).then((function(e) {
                n("next", e, s, c)
              }), (function(e) {
                n("throw", e, s, c)
              })) : t.resolve(p).then((function(e) {
                u.value = e, s(u)
              }), (function(e) {
                return n("throw", e, s, c)
              }))
            }
            c(l.arg)
          }
          var o;
          a(this, "_invoke", {
            value: function(e, r) {
              function i() {
                return new t((function(t, o) {
                  n(e, r, t, o)
                }))
              }
              return o = o ? o.then(i, i) : i()
            }
          })
        }

        function O(t, n, r) {
          var o = h;
          return function(i, a) {
            if (o === g) throw new Error("Generator is already running");
            if (o === v) {
              if ("throw" === i) throw a;
              return {
                value: e,
                done: !0
              }
            }
            for (r.method = i, r.arg = a;;) {
              var s = r.delegate;
              if (s) {
                var c = T(s, r);
                if (c) {
                  if (c === y) continue;
                  return c
                }
              }
              if ("next" === r.method) r.sent = r._sent = r.arg;
              else if ("throw" === r.method) {
                if (o === h) throw o = v, r.arg;
                r.dispatchException(r.arg)
              } else "return" === r.method && r.abrupt("return", r.arg);
              o = g;
              var l = f(t, n, r);
              if ("normal" === l.type) {
                if (o = r.done ? v : m, l.arg === y) continue;
                return {
                  value: l.arg,
                  done: r.done
                }
              }
              "throw" === l.type && (o = v, r.method = "throw", r.arg = l.arg)
            }
          }
        }

        function T(t, n) {
          var r = n.method,
            o = t.iterator[r];
          if (o === e) return n.delegate = null, "throw" === r && t.iterator.return && (n.method = "return", n.arg = e, T(t, n), "throw" === n.method) || "return" !== r && (n.method = "throw", n.arg = new TypeError("The iterator does not provide a '" + r + "' method")), y;
          var i = f(o, t.iterator, n.arg);
          if ("throw" === i.type) return n.method = "throw", n.arg = i.arg, n.delegate = null, y;
          var a = i.arg;
          return a ? a.done ? (n[t.resultName] = a.value, n.next = t.nextLoc, "return" !== n.method && (n.method = "next", n.arg = e), n.delegate = null, y) : a : (n.method = "throw", n.arg = new TypeError("iterator result is not an object"), n.delegate = null, y)
        }

        function R(e) {
          var t = {
            tryLoc: e[0]
          };
          1 in e && (t.catchLoc = e[1]), 2 in e && (t.finallyLoc = e[2], t.afterLoc = e[3]), this.tryEntries.push(t)
        }

        function P(e) {
          var t = e.completion || {};
          t.type = "normal", delete t.arg, e.completion = t
        }

        function I(e) {
          this.tryEntries = [{
            tryLoc: "root"
          }], e.forEach(R, this), this.reset(!0)
        }

        function N(t) {
          if (t || "" === t) {
            var n = t[c];
            if (n) return n.call(t);
            if ("function" == typeof t.next) return t;
            if (!isNaN(t.length)) {
              var o = -1,
                a = function n() {
                  for (; ++o < t.length;)
                    if (i.call(t, o)) return n.value = t[o], n.done = !1, n;
                  return n.value = e, n.done = !0, n
                };
              return a.next = a
            }
          }
          throw new TypeError(r(t) + " is not iterable")
        }
        return x.prototype = k, a(S, "constructor", {
          value: k,
          configurable: !0
        }), a(k, "constructor", {
          value: x,
          configurable: !0
        }), x.displayName = p(k, u, "GeneratorFunction"), t.isGeneratorFunction = function(e) {
          var t = "function" == typeof e && e.constructor;
          return !!t && (t === x || "GeneratorFunction" === (t.displayName || t.name))
        }, t.mark = function(e) {
          return Object.setPrototypeOf ? Object.setPrototypeOf(e, k) : (e.__proto__ = k, p(e, u, "GeneratorFunction")), e.prototype = Object.create(S), e
        }, t.awrap = function(e) {
          return {
            __await: e
          }
        }, E(A.prototype), p(A.prototype, l, (function() {
          return this
        })), t.AsyncIterator = A, t.async = function(e, n, r, o, i) {
          void 0 === i && (i = Promise);
          var a = new A(d(e, n, r, o), i);
          return t.isGeneratorFunction(n) ? a : a.next().then((function(e) {
            return e.done ? e.value : a.next()
          }))
        }, E(S), p(S, u, "Generator"), p(S, c, (function() {
          return this
        })), p(S, "toString", (function() {
          return "[object Generator]"
        })), t.keys = function(e) {
          var t = Object(e),
            n = [];
          for (var r in t) n.push(r);
          return n.reverse(),
            function e() {
              for (; n.length;) {
                var r = n.pop();
                if (r in t) return e.value = r, e.done = !1, e
              }
              return e.done = !0, e
            }
        }, t.values = N, I.prototype = {
          constructor: I,
          reset: function(t) {
            if (this.prev = 0, this.next = 0, this.sent = this._sent = e, this.done = !1, this.delegate = null, this.method = "next", this.arg = e, this.tryEntries.forEach(P), !t)
              for (var n in this) "t" === n.charAt(0) && i.call(this, n) && !isNaN(+n.slice(1)) && (this[n] = e)
          },
          stop: function() {
            this.done = !0;
            var e = this.tryEntries[0].completion;
            if ("throw" === e.type) throw e.arg;
            return this.rval
          },
          dispatchException: function(t) {
            if (this.done) throw t;
            var n = this;

            function r(r, o) {
              return s.type = "throw", s.arg = t, n.next = r, o && (n.method = "next", n.arg = e), !!o
            }
            for (var o = this.tryEntries.length - 1; o >= 0; --o) {
              var a = this.tryEntries[o],
                s = a.completion;
              if ("root" === a.tryLoc) return r("end");
              if (a.tryLoc <= this.prev) {
                var c = i.call(a, "catchLoc"),
                  l = i.call(a, "finallyLoc");
                if (c && l) {
                  if (this.prev < a.catchLoc) return r(a.catchLoc, !0);
                  if (this.prev < a.finallyLoc) return r(a.finallyLoc)
                } else if (c) {
                  if (this.prev < a.catchLoc) return r(a.catchLoc, !0)
                } else {
                  if (!l) throw new Error("try statement without catch or finally");
                  if (this.prev < a.finallyLoc) return r(a.finallyLoc)
                }
              }
            }
          },
          abrupt: function(e, t) {
            for (var n = this.tryEntries.length - 1; n >= 0; --n) {
              var r = this.tryEntries[n];
              if (r.tryLoc <= this.prev && i.call(r, "finallyLoc") && this.prev < r.finallyLoc) {
                var o = r;
                break
              }
            }
            o && ("break" === e || "continue" === e) && o.tryLoc <= t && t <= o.finallyLoc && (o = null);
            var a = o ? o.completion : {};
            return a.type = e, a.arg = t, o ? (this.method = "next", this.next = o.finallyLoc, y) : this.complete(a)
          },
          complete: function(e, t) {
            if ("throw" === e.type) throw e.arg;
            return "break" === e.type || "continue" === e.type ? this.next = e.arg : "return" === e.type ? (this.rval = this.arg = e.arg, this.method = "return", this.next = "end") : "normal" === e.type && t && (this.next = t), y
          },
          finish: function(e) {
            for (var t = this.tryEntries.length - 1; t >= 0; --t) {
              var n = this.tryEntries[t];
              if (n.finallyLoc === e) return this.complete(n.completion, n.afterLoc), P(n), y
            }
          },
          catch: function(e) {
            for (var t = this.tryEntries.length - 1; t >= 0; --t) {
              var n = this.tryEntries[t];
              if (n.tryLoc === e) {
                var r = n.completion;
                if ("throw" === r.type) {
                  var o = r.arg;
                  P(n)
                }
                return o
              }
            }
            throw new Error("illegal catch attempt")
          },
          delegateYield: function(t, n, r) {
            return this.delegate = {
              iterator: N(t),
              resultName: n,
              nextLoc: r
            }, "next" === this.method && (this.arg = e), y
          }
        }, t
      }

      function i(e, t, n, r, o, i, a) {
        try {
          var s = e[i](a),
            c = s.value
        } catch (e) {
          return void n(e)
        }
        s.done ? t(c) : Promise.resolve(c).then(r, o)
      }
      var a, s = n(6),
        c = n(22),
        l = null,
        u = function(e) {
          return l || (l = new c({
            appkey: "0AND0VEVB24UBGDU",
            versionCode: s.version,
            channelID: "mp_sdk",
            openid: "openid",
            unionid: "unid",
            strictMode: !1,
            delay: e,
            sessionDuration: 6e4
          })), l
        },
        p = function() {
          var e = function() {
            return (65536 * (1 + Math.random()) | 0).toString(16).substring(1)
          };
          return e() + e() + "-" + e() + "-" + e() + "-" + e() + "-" + e() + e() + e()
        },
        d = {
          devicePlatform: "",
          wxVersion: "",
          wxSystem: "",
          wxSdkVersion: ""
        };
      (a = {
        devicePlatform: "",
        wxVersion: "",
        wxSystem: "",
        wxSdkVersion: ""
      }, new Promise((function(e) {
        if (wx.canIUse("getSystemInfo")) try {
          wx.getSystemInfo({
            success: function(t) {
              var n = t.platform,
                r = t.version,
                o = t.system,
                i = t.SDKVersion;
              Object.assign(a, {
                devicePlatform: n,
                wxVersion: r,
                wxSystem: o,
                wxSdkVersion: i
              }), e(a)
            }
          })
        } catch (t) {
          e({
            devicePlatform: "can_not_get_system_info",
            wxVersion: "can_not_get_system_info",
            wxSystem: "can_not_get_system_info",
            wxSdkVersion: "can_not_get_system_info"
          })
        } else e({
          devicePlatform: "can_not_get_system_info",
          wxVersion: "can_not_get_system_info",
          wxSystem: "can_not_get_system_info",
          wxSdkVersion: "can_not_get_system_info"
        })
      }))).then((function(e) {
        Object.assign(d, e)
      }));
      var f = ["multipartInit", "multipartUpload", "multipartComplete", "multipartList", "multipartListPart", "multipartAbort"],
        h = ["putObject", "postObject", "appendObject", "sliceUploadFile", "uploadFile", "uploadFiles"].concat(f),
        m = ["getObject"];

      function g(e) {
        return e.replace(/([A-Z])/g, "_$1").toLowerCase()
      }
      var v = function() {
        function e(t) {
          ! function(e, t) {
            if (!(e instanceof t)) throw new TypeError("Cannot call a class as a function")
          }(this, e);
          var n = t.parent,
            r = t.traceId,
            o = t.bucket,
            i = t.region,
            a = t.apiName,
            c = t.fileKey,
            l = t.fileSize,
            f = t.accelerate,
            h = t.customId,
            m = t.delay,
            g = t.deepTracker,
            v = o && o.substr(o.lastIndexOf("-") + 1) || "";
          this.parent = n, this.deepTracker = g, this.delay = m, this.params = {
            cossdkVersion: s.version,
            region: i,
            networkType: "",
            host: "",
            accelerate: f ? "Y" : "N",
            requestPath: c || "",
            size: l || -1,
            httpMd5: 0,
            httpSign: 0,
            httpFull: 0,
            name: a || "",
            result: "",
            tookTime: 0,
            errorNode: "",
            errorCode: "",
            errorMessage: "",
            errorRequestId: "",
            errorStatusCode: 0,
            errorServiceName: "",
            tracePlatform: "cos-wx-sdk-v5",
            traceId: r || p(),
            bucket: o,
            appid: v,
            partNumber: 0,
            retryTimes: 0,
            reqUrl: "",
            customId: h || "",
            devicePlatform: d.devicePlatform,
            wxVersion: d.wxVersion,
            wxSystem: d.wxSystem,
            wxSdkVersion: d.wxSdkVersion,
            md5StartTime: 0,
            md5EndTime: 0,
            signStartTime: 0,
            signEndTime: 0,
            httpStartTime: 0,
            httpEndTime: 0,
            startTime: (new Date).getTime(),
            endTime: 0
          }, this.beacon = u(m)
        }
        var t, n, a, c;
        return t = e, n = [{
          key: "formatResult",
          value: (a = o().mark((function e(t, n) {
            var r, i, a, s, c, l, u, p, d, f, h, m, g, v, y, b, x, k, _;
            return o().wrap((function(e) {
              for (;;) switch (e.prev = e.next) {
                case 0:
                  return f = (new Date).getTime(), h = f - this.params.startTime, e.next = 4, new Promise((function(e) {
                    if (wx.canIUse("getNetworkType")) try {
                      wx.getNetworkType({
                        success: function(t) {
                          e(t.networkType)
                        }
                      })
                    } catch (t) {
                      e("can_not_get_network_type")
                    } else e("can_not_get_network_type")
                  }));
                case 4:
                  if (m = e.sent, g = t ? (null == t || null === (r = t.error) || void 0 === r || null === (i = r.error) || void 0 === i ? void 0 : i.Code) || "Error" : "", v = t && ((null == t || null === (a = t.error) || void 0 === a || null === (s = a.error) || void 0 === s ? void 0 : s.Message) || (null == t || null === (c = t.error) || void 0 === c ? void 0 : c.error) || (null == t ? void 0 : t.error)) || "", y = t ? null == t || null === (l = t.error) || void 0 === l ? void 0 : l.statusCode : n.statusCode, b = t ? null == t || null === (u = t.error) || void 0 === u || null === (p = u.error) || void 0 === p ? void 0 : p.Resource : "", x = t ? (null == t || null === (d = t.error) || void 0 === d ? void 0 : d.RequestId) || "" : (null == n ? void 0 : n.RequestId) || "", k = t ? x ? "Server" : "Client" : "", Object.assign(this.params, {
                      tookTime: h,
                      networkType: m,
                      httpMd5: this.params.md5EndTime - this.params.md5StartTime,
                      httpSign: this.params.signEndTime - this.params.signStartTime,
                      httpFull: this.params.httpEndTime - this.params.httpStartTime,
                      result: t ? "Fail" : "Success",
                      errorType: k,
                      errorCode: g,
                      errorStatusCode: y,
                      errorMessage: v,
                      errorServiceName: b,
                      errorRequestId: x
                    }), !t || g && v || (this.params.fullError = t ? JSON.stringify(t) : ""), "getObject" === this.params.name && (this.params.size = n ? n.headers && n.headers["content-length"] : -1), this.params.reqUrl) try {
                    _ = /^http(s)?:\/\/(.*?)\//.exec(this.params.reqUrl), this.params.host = _[2]
                  } catch (e) {
                    this.params.host = this.params.reqUrl
                  }
                  this.sendEvents();
                case 16:
                case "end":
                  return e.stop()
              }
            }), e, this)
          })), c = function() {
            var e = this,
              t = arguments;
            return new Promise((function(n, r) {
              var o = a.apply(e, t);

              function s(e) {
                i(o, n, r, s, c, "next", e)
              }

              function c(e) {
                i(o, n, r, s, c, "throw", e)
              }
              s(void 0)
            }))
          }, function(e, t) {
            return c.apply(this, arguments)
          })
        }, {
          key: "setParams",
          value: function(e) {
            Object.assign(this.params, e)
          }
        }, {
          key: "sendEvents",
          value: function() {
            if (!f.includes(this.params.name) || this.deepTracker) {
              var e, t = (e = this.params.name, h.includes(e) ? "cos_upload" : m.includes(e) ? "cos_download" : "base_service"),
                n = function(e) {
                  var t = {},
                    n = "Success" === e.result ? ["tracePlatform", "cossdkVersion", "region", "bucket", "appid", "networkType", "host", "accelerate", "requestPath", "partNumber", "size", "name", "result", "tookTime", "errorRequestId", "retryTimes", "reqUrl", "customId", "devicePlatform", "wxVersion", "wxSystem", "wxSdkVersion"] : ["tracePlatform", "cossdkVersion", "region", "networkType", "host", "accelerate", "requestPath", "size", "httpMd5", "httpSign", "httpFull", "name", "result", "tookTime", "errorNode", "errorCode", "errorMessage", "errorRequestId", "errorStatusCode", "errorServiceName", "errorType", "traceId", "bucket", "appid", "partNumber", "retryTimes", "reqUrl", "customId", "fullError", "devicePlatform", "wxVersion", "wxSystem", "wxSdkVersion"];
                  for (var r in e) n.includes(r) && (t[g(r)] = e[r]);
                  return t
                }(this.params);
              this.beacon || (this.beacon = u(this.delay || 5e3)), 0 === this.params.delay ? this.beacon && this.beacon.onDirectUserAction(t, n) : this.beacon && this.beacon.onUserAction(t, n)
            }
          }
        }, {
          key: "generateSubTracker",
          value: function(t) {
            return Object.assign(t, {
              parent: this,
              deepTracker: this.deepTracker,
              traceId: this.params.traceId,
              bucket: this.params.bucket,
              region: this.params.region,
              fileKey: this.params.requestPath,
              customId: this.params.customId,
              delay: this.params.delay
            }), new e(t)
          }
        }], n && function(e, t) {
          for (var n = 0; n < t.length; n++) {
            var o = t[n];
            o.enumerable = o.enumerable || !1, o.configurable = !0, "value" in o && (o.writable = !0), Object.defineProperty(e, (i = function(e, t) {
              if ("object" !== r(e) || null === e) return e;
              var n = e[Symbol.toPrimitive];
              if (void 0 !== n) {
                var o = n.call(e, "string");
                if ("object" !== r(o)) return o;
                throw new TypeError("@@toPrimitive must return a primitive value.")
              }
              return String(e)
            }(o.key), "symbol" === r(i) ? i : String(i)), o)
          }
          var i
        }(t.prototype, n), Object.defineProperty(t, "prototype", {
          writable: !1
        }), e
      }();
      e.exports = v
    }, function(e) {
      e.exports = JSON.parse('{"name":"cos-wx-sdk-v5","version":"1.4.13","description":"小程序 SDK for [腾讯云对象存储服务](https://cloud.tencent.com/product/cos)","main":"demo/lib/cos-wx-sdk-v5.min.js","scripts":{"prettier":"prettier --write src demo/demo-sdk.js demo/test.js","dev":"cross-env NODE_ENV=development node build.js --mode=development","build":"cross-env NODE_ENV=production node build.js --mode=production","sts.js":"node server/sts.js"},"repository":{"type":"git","url":"http://github.com/tencentyun/cos-wx-sdk-v5.git"},"author":"carsonxu","license":"ISC","dependencies":{"@xmldom/xmldom":"^0.8.6","mime":"^2.4.6"},"devDependencies":{"@babel/core":"7.17.9","@babel/preset-env":"7.16.11","babel-loader":"8.2.5","body-parser":"^1.18.3","cross-env":"^7.0.3","express":"^4.17.1","prettier":"^3.0.1","qcloud-cos-sts":"^3.0.2","terser-webpack-plugin":"4.2.3","webpack":"4.46.0","webpack-cli":"4.10.0"}}')
    }, function(e, t) {
      var n = function(e) {
        var t = {},
          n = function(e) {
            return !t[e] && (t[e] = []), t[e]
          };
        e.on = function(e, t) {
          n(e).push(t)
        }, e.off = function(e, t) {
          for (var r = n(e), o = r.length - 1; o >= 0; o--) t === r[o] && r.splice(o, 1)
        }, e.emit = function(e, t) {
          for (var r = n(e).map((function(e) {
              return e
            })), o = 0; o < r.length; o++) r[o](t)
        }
      };
      e.exports.init = n, e.exports.EventProxy = function() {
        n(this)
      }
    }, function(e, t, n) {
      var r, o, i = n(0),
        a = "cos_sdk_upload_cache",
        s = function() {
          try {
            r.length ? wx.setStorageSync(a, JSON.stringify(r)) : wx.removeStorageSync(a)
          } catch (e) {}
        },
        c = function() {
          if (!r) {
            r = function() {
              try {
                var e = JSON.parse(wx.getStorageSync(a))
              } catch (e) {}
              return e || (e = []), e
            }();
            for (var e = !1, t = Math.round(Date.now() / 1e3), n = r.length - 1; n >= 0; n--) {
              var o = r[n][2];
              (!o || o + 2592e3 < t) && (r.splice(n, 1), e = !0)
            }
            e && s()
          }
        },
        l = function() {
          o || (o = setTimeout((function() {
            s(), o = null
          }), 400))
        },
        u = {
          using: {},
          setUsing: function(e) {
            u.using[e] = !0
          },
          removeUsing: function(e) {
            delete u.using[e]
          },
          getFileId: function(e, t, n, r) {
            return e.FilePath && e.size && e.lastModifiedTime && t ? i.md5([e.FilePath].join("::")) + "-" + i.md5([e.size, e.mode, e.lastAccessedTime, e.lastModifiedTime, t, n, r].join("::")) : null
          },
          getCopyFileId: function(e, t, n, r, o) {
            var a = t["content-length"],
              s = t.etag || "",
              c = t["last-modified"];
            return e && n ? i.md5([e, a, s, c, n, r, o].join("::")) : null
          },
          getUploadIdList: function(e) {
            if (!e) return null;
            c();
            for (var t = [], n = 0; n < r.length; n++) r[n][0] === e && t.push(r[n][1]);
            return t.length ? t : null
          },
          saveUploadId: function(e, t, n) {
            if (c(), e) {
              for (var o = e.substr(0, e.indexOf("-") + 1), i = r.length - 1; i >= 0; i--) {
                var a = r[i];
                (a[0] === e && a[1] === t || e !== a[0] && 0 === a[0].indexOf(o)) && r.splice(i, 1)
              }
              r.unshift([e, t, Math.round(Date.now() / 1e3)]), r.length > n && r.splice(n), l()
            }
          },
          removeUploadId: function(e) {
            c(), delete u.using[e];
            for (var t = r.length - 1; t >= 0; t--) r[t][1] === e && r.splice(t, 1);
            l()
          }
        };
      e.exports = u
    }, function(e, t, n) {
      var r = n(10);
      e.exports = r
    }, function(e, t, n) {
      var r = n(0),
        o = n(7),
        i = n(23),
        a = n(24),
        s = n(30),
        c = n(6),
        l = {
          SecretId: "",
          SecretKey: "",
          SecurityToken: "",
          ChunkRetryTimes: 2,
          FileParallelLimit: 3,
          ChunkParallelLimit: 3,
          ChunkSize: 1048576,
          SliceSize: 1048576,
          CopyChunkParallelLimit: 20,
          CopyChunkSize: 10485760,
          CopySliceSize: 10485760,
          MaxPartNumber: 1e4,
          ProgressInterval: 1e3,
          UploadQueueSize: 1e4,
          Domain: "",
          ServiceDomain: "",
          Protocol: "",
          CompatibilityMode: !1,
          ForcePathStyle: !1,
          Timeout: 0,
          CorrectClockSkew: !0,
          SystemClockOffset: 0,
          UploadCheckContentMd5: !1,
          UploadAddMetaMd5: !1,
          UploadIdCacheLimit: 50,
          UseAccelerate: !1,
          ForceSignHost: !0,
          HttpDNSServiceId: "",
          SimpleUploadMethod: "postObject",
          EnableTracker: !1,
          DeepTracker: !1,
          TrackerDelay: 5e3,
          CustomId: ""
        },
        u = function(e) {
          this.options = r.extend(r.clone(l), e || {}), this.options.FileParallelLimit = Math.max(1, this.options.FileParallelLimit), this.options.ChunkParallelLimit = Math.max(1, this.options.ChunkParallelLimit), this.options.ChunkRetryTimes = Math.max(0, this.options.ChunkRetryTimes), this.options.ChunkSize = Math.max(1048576, this.options.ChunkSize), this.options.CopyChunkParallelLimit = Math.max(1, this.options.CopyChunkParallelLimit), this.options.CopyChunkSize = Math.max(1048576, this.options.CopyChunkSize), this.options.CopySliceSize = Math.max(0, this.options.CopySliceSize), this.options.MaxPartNumber = Math.max(1024, Math.min(1e4, this.options.MaxPartNumber)), this.options.Timeout = Math.max(0, this.options.Timeout), this.options.AppId, this.options.SecretId && this.options.SecretId.indexOf(" "), this.options.SecretKey && this.options.SecretKey.indexOf(" "), o.init(this), i.init(this)
        };
      a.init(u, i), s.init(u, i), u.util = {
        md5: r.md5,
        xml2json: r.xml2json,
        json2xml: r.json2xml,
        encodeBase64: r.encodeBase64
      }, u.getAuthorization = r.getAuth, u.version = c.version, e.exports = u
    }, function(module, exports, __webpack_require__) {
      (function(process, global, module) {
        var __WEBPACK_AMD_DEFINE_RESULT__;

        function _typeof(e) {
          return (_typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(e) {
            return typeof e
          } : function(e) {
            return e && "function" == typeof Symbol && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e
          })(e)
        }(function() {
          var ERROR = "input is invalid type",
            WINDOW = "object" === ("undefined" == typeof window ? "undefined" : _typeof(window)),
            root = WINDOW ? window : {};
          root.JS_MD5_NO_WINDOW && (WINDOW = !1);
          var WEB_WORKER = !WINDOW && "object" === ("undefined" == typeof self ? "undefined" : _typeof(self)),
            NODE_JS = !root.JS_MD5_NO_NODE_JS && "object" === (void 0 === process ? "undefined" : _typeof(process)) && process.versions && process.versions.node;
          NODE_JS ? root = global : WEB_WORKER && (root = self);
          var COMMON_JS = !root.JS_MD5_NO_COMMON_JS && "object" === _typeof(module) && module.exports,
            AMD = __webpack_require__(14),
            ARRAY_BUFFER = !root.JS_MD5_NO_ARRAY_BUFFER && "undefined" != typeof ArrayBuffer,
            HEX_CHARS = "0123456789abcdef".split(""),
            EXTRA = [128, 32768, 8388608, -2147483648],
            SHIFT = [0, 8, 16, 24],
            OUTPUT_TYPES = ["hex", "array", "digest", "buffer", "arrayBuffer", "base64"],
            BASE64_ENCODE_CHAR = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/".split(""),
            blocks = [],
            buffer8;
          if (ARRAY_BUFFER) {
            var buffer = new ArrayBuffer(68);
            buffer8 = new Uint8Array(buffer), blocks = new Uint32Array(buffer)
          }!root.JS_MD5_NO_NODE_JS && Array.isArray || (Array.isArray = function(e) {
            return "[object Array]" === Object.prototype.toString.call(e)
          }), !ARRAY_BUFFER || !root.JS_MD5_NO_ARRAY_BUFFER_IS_VIEW && ArrayBuffer.isView || (ArrayBuffer.isView = function(e) {
            return "object" === _typeof(e) && e.buffer && e.buffer.constructor === ArrayBuffer
          });
          var createOutputMethod = function(e) {
              return function(t) {
                return new Md5(!0).update(t)[e]()
              }
            },
            createMethod = function() {
              var e = createOutputMethod("hex");
              NODE_JS && (e = nodeWrap(e)), e.getCtx = e.create = function() {
                return new Md5
              }, e.update = function(t) {
                return e.create().update(t)
              };
              for (var t = 0; t < OUTPUT_TYPES.length; ++t) {
                var n = OUTPUT_TYPES[t];
                e[n] = createOutputMethod(n)
              }
              return e
            },
            nodeWrap = function nodeWrap(method) {
              var crypto = eval("require('crypto')"),
                Buffer = eval("require('buffer').Buffer"),
                nodeMethod = function(e) {
                  if ("string" == typeof e) return crypto.createHash("md5").update(e, "utf8").digest("hex");
                  if (null == e) throw ERROR;
                  return e.constructor === ArrayBuffer && (e = new Uint8Array(e)), Array.isArray(e) || ArrayBuffer.isView(e) || e.constructor === Buffer ? crypto.createHash("md5").update(new Buffer(e)).digest("hex") : method(e)
                };
              return nodeMethod
            };

          function Md5(e) {
            if (e) blocks[0] = blocks[16] = blocks[1] = blocks[2] = blocks[3] = blocks[4] = blocks[5] = blocks[6] = blocks[7] = blocks[8] = blocks[9] = blocks[10] = blocks[11] = blocks[12] = blocks[13] = blocks[14] = blocks[15] = 0, this.blocks = blocks, this.buffer8 = buffer8;
            else if (ARRAY_BUFFER) {
              var t = new ArrayBuffer(68);
              this.buffer8 = new Uint8Array(t), this.blocks = new Uint32Array(t)
            } else this.blocks = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
            this.h0 = this.h1 = this.h2 = this.h3 = this.start = this.bytes = this.hBytes = 0, this.finalized = this.hashed = !1, this.first = !0
          }
          Md5.prototype.update = function(e) {
            if (!this.finalized) {
              var t, n = _typeof(e);
              if ("string" !== n) {
                if ("object" !== n) throw ERROR;
                if (null === e) throw ERROR;
                if (!ARRAY_BUFFER || e.constructor !== ArrayBuffer && "ArrayBuffer" !== e.constructor.name) {
                  if (!(Array.isArray(e) || ARRAY_BUFFER && ArrayBuffer.isView(e))) throw ERROR
                } else e = new Uint8Array(e);
                t = !0
              }
              for (var r, o, i = 0, a = e.length, s = this.blocks, c = this.buffer8; i < a;) {
                if (this.hashed && (this.hashed = !1, s[0] = s[16], s[16] = s[1] = s[2] = s[3] = s[4] = s[5] = s[6] = s[7] = s[8] = s[9] = s[10] = s[11] = s[12] = s[13] = s[14] = s[15] = 0), t)
                  if (ARRAY_BUFFER)
                    for (o = this.start; i < a && o < 64; ++i) c[o++] = e[i];
                  else
                    for (o = this.start; i < a && o < 64; ++i) s[o >> 2] |= e[i] << SHIFT[3 & o++];
                else if (ARRAY_BUFFER)
                  for (o = this.start; i < a && o < 64; ++i)(r = e.charCodeAt(i)) < 128 ? c[o++] = r : r < 2048 ? (c[o++] = 192 | r >> 6, c[o++] = 128 | 63 & r) : r < 55296 || r >= 57344 ? (c[o++] = 224 | r >> 12, c[o++] = 128 | r >> 6 & 63, c[o++] = 128 | 63 & r) : (r = 65536 + ((1023 & r) << 10 | 1023 & e.charCodeAt(++i)), c[o++] = 240 | r >> 18, c[o++] = 128 | r >> 12 & 63, c[o++] = 128 | r >> 6 & 63, c[o++] = 128 | 63 & r);
                else
                  for (o = this.start; i < a && o < 64; ++i)(r = e.charCodeAt(i)) < 128 ? s[o >> 2] |= r << SHIFT[3 & o++] : r < 2048 ? (s[o >> 2] |= (192 | r >> 6) << SHIFT[3 & o++], s[o >> 2] |= (128 | 63 & r) << SHIFT[3 & o++]) : r < 55296 || r >= 57344 ? (s[o >> 2] |= (224 | r >> 12) << SHIFT[3 & o++], s[o >> 2] |= (128 | r >> 6 & 63) << SHIFT[3 & o++], s[o >> 2] |= (128 | 63 & r) << SHIFT[3 & o++]) : (r = 65536 + ((1023 & r) << 10 | 1023 & e.charCodeAt(++i)), s[o >> 2] |= (240 | r >> 18) << SHIFT[3 & o++], s[o >> 2] |= (128 | r >> 12 & 63) << SHIFT[3 & o++], s[o >> 2] |= (128 | r >> 6 & 63) << SHIFT[3 & o++], s[o >> 2] |= (128 | 63 & r) << SHIFT[3 & o++]);
                this.lastByteIndex = o, this.bytes += o - this.start, o >= 64 ? (this.start = o - 64, this.hash(), this.hashed = !0) : this.start = o
              }
              return this.bytes > 4294967295 && (this.hBytes += this.bytes / 4294967296 << 0, this.bytes = this.bytes % 4294967296), this
            }
          }, Md5.prototype.finalize = function() {
            if (!this.finalized) {
              this.finalized = !0;
              var e = this.blocks,
                t = this.lastByteIndex;
              e[t >> 2] |= EXTRA[3 & t], t >= 56 && (this.hashed || this.hash(), e[0] = e[16], e[16] = e[1] = e[2] = e[3] = e[4] = e[5] = e[6] = e[7] = e[8] = e[9] = e[10] = e[11] = e[12] = e[13] = e[14] = e[15] = 0), e[14] = this.bytes << 3, e[15] = this.hBytes << 3 | this.bytes >>> 29, this.hash()
            }
          }, Md5.prototype.hash = function() {
            var e, t, n, r, o, i, a = this.blocks;
            this.first ? t = ((t = ((e = ((e = a[0] - 680876937) << 7 | e >>> 25) - 271733879 << 0) ^ (n = ((n = (-271733879 ^ (r = ((r = (-1732584194 ^ 2004318071 & e) + a[1] - 117830708) << 12 | r >>> 20) + e << 0) & (-271733879 ^ e)) + a[2] - 1126478375) << 17 | n >>> 15) + r << 0) & (r ^ e)) + a[3] - 1316259209) << 22 | t >>> 10) + n << 0 : (e = this.h0, t = this.h1, n = this.h2, t = ((t += ((e = ((e += ((r = this.h3) ^ t & (n ^ r)) + a[0] - 680876936) << 7 | e >>> 25) + t << 0) ^ (n = ((n += (t ^ (r = ((r += (n ^ e & (t ^ n)) + a[1] - 389564586) << 12 | r >>> 20) + e << 0) & (e ^ t)) + a[2] + 606105819) << 17 | n >>> 15) + r << 0) & (r ^ e)) + a[3] - 1044525330) << 22 | t >>> 10) + n << 0), t = ((t += ((e = ((e += (r ^ t & (n ^ r)) + a[4] - 176418897) << 7 | e >>> 25) + t << 0) ^ (n = ((n += (t ^ (r = ((r += (n ^ e & (t ^ n)) + a[5] + 1200080426) << 12 | r >>> 20) + e << 0) & (e ^ t)) + a[6] - 1473231341) << 17 | n >>> 15) + r << 0) & (r ^ e)) + a[7] - 45705983) << 22 | t >>> 10) + n << 0, t = ((t += ((e = ((e += (r ^ t & (n ^ r)) + a[8] + 1770035416) << 7 | e >>> 25) + t << 0) ^ (n = ((n += (t ^ (r = ((r += (n ^ e & (t ^ n)) + a[9] - 1958414417) << 12 | r >>> 20) + e << 0) & (e ^ t)) + a[10] - 42063) << 17 | n >>> 15) + r << 0) & (r ^ e)) + a[11] - 1990404162) << 22 | t >>> 10) + n << 0, t = ((t += ((e = ((e += (r ^ t & (n ^ r)) + a[12] + 1804603682) << 7 | e >>> 25) + t << 0) ^ (n = ((n += (t ^ (r = ((r += (n ^ e & (t ^ n)) + a[13] - 40341101) << 12 | r >>> 20) + e << 0) & (e ^ t)) + a[14] - 1502002290) << 17 | n >>> 15) + r << 0) & (r ^ e)) + a[15] + 1236535329) << 22 | t >>> 10) + n << 0, t = ((t += ((r = ((r += (t ^ n & ((e = ((e += (n ^ r & (t ^ n)) + a[1] - 165796510) << 5 | e >>> 27) + t << 0) ^ t)) + a[6] - 1069501632) << 9 | r >>> 23) + e << 0) ^ e & ((n = ((n += (e ^ t & (r ^ e)) + a[11] + 643717713) << 14 | n >>> 18) + r << 0) ^ r)) + a[0] - 373897302) << 20 | t >>> 12) + n << 0, t = ((t += ((r = ((r += (t ^ n & ((e = ((e += (n ^ r & (t ^ n)) + a[5] - 701558691) << 5 | e >>> 27) + t << 0) ^ t)) + a[10] + 38016083) << 9 | r >>> 23) + e << 0) ^ e & ((n = ((n += (e ^ t & (r ^ e)) + a[15] - 660478335) << 14 | n >>> 18) + r << 0) ^ r)) + a[4] - 405537848) << 20 | t >>> 12) + n << 0, t = ((t += ((r = ((r += (t ^ n & ((e = ((e += (n ^ r & (t ^ n)) + a[9] + 568446438) << 5 | e >>> 27) + t << 0) ^ t)) + a[14] - 1019803690) << 9 | r >>> 23) + e << 0) ^ e & ((n = ((n += (e ^ t & (r ^ e)) + a[3] - 187363961) << 14 | n >>> 18) + r << 0) ^ r)) + a[8] + 1163531501) << 20 | t >>> 12) + n << 0, t = ((t += ((r = ((r += (t ^ n & ((e = ((e += (n ^ r & (t ^ n)) + a[13] - 1444681467) << 5 | e >>> 27) + t << 0) ^ t)) + a[2] - 51403784) << 9 | r >>> 23) + e << 0) ^ e & ((n = ((n += (e ^ t & (r ^ e)) + a[7] + 1735328473) << 14 | n >>> 18) + r << 0) ^ r)) + a[12] - 1926607734) << 20 | t >>> 12) + n << 0, t = ((t += ((i = (r = ((r += ((o = t ^ n) ^ (e = ((e += (o ^ r) + a[5] - 378558) << 4 | e >>> 28) + t << 0)) + a[8] - 2022574463) << 11 | r >>> 21) + e << 0) ^ e) ^ (n = ((n += (i ^ t) + a[11] + 1839030562) << 16 | n >>> 16) + r << 0)) + a[14] - 35309556) << 23 | t >>> 9) + n << 0, t = ((t += ((i = (r = ((r += ((o = t ^ n) ^ (e = ((e += (o ^ r) + a[1] - 1530992060) << 4 | e >>> 28) + t << 0)) + a[4] + 1272893353) << 11 | r >>> 21) + e << 0) ^ e) ^ (n = ((n += (i ^ t) + a[7] - 155497632) << 16 | n >>> 16) + r << 0)) + a[10] - 1094730640) << 23 | t >>> 9) + n << 0, t = ((t += ((i = (r = ((r += ((o = t ^ n) ^ (e = ((e += (o ^ r) + a[13] + 681279174) << 4 | e >>> 28) + t << 0)) + a[0] - 358537222) << 11 | r >>> 21) + e << 0) ^ e) ^ (n = ((n += (i ^ t) + a[3] - 722521979) << 16 | n >>> 16) + r << 0)) + a[6] + 76029189) << 23 | t >>> 9) + n << 0, t = ((t += ((i = (r = ((r += ((o = t ^ n) ^ (e = ((e += (o ^ r) + a[9] - 640364487) << 4 | e >>> 28) + t << 0)) + a[12] - 421815835) << 11 | r >>> 21) + e << 0) ^ e) ^ (n = ((n += (i ^ t) + a[15] + 530742520) << 16 | n >>> 16) + r << 0)) + a[2] - 995338651) << 23 | t >>> 9) + n << 0, t = ((t += ((r = ((r += (t ^ ((e = ((e += (n ^ (t | ~r)) + a[0] - 198630844) << 6 | e >>> 26) + t << 0) | ~n)) + a[7] + 1126891415) << 10 | r >>> 22) + e << 0) ^ ((n = ((n += (e ^ (r | ~t)) + a[14] - 1416354905) << 15 | n >>> 17) + r << 0) | ~e)) + a[5] - 57434055) << 21 | t >>> 11) + n << 0, t = ((t += ((r = ((r += (t ^ ((e = ((e += (n ^ (t | ~r)) + a[12] + 1700485571) << 6 | e >>> 26) + t << 0) | ~n)) + a[3] - 1894986606) << 10 | r >>> 22) + e << 0) ^ ((n = ((n += (e ^ (r | ~t)) + a[10] - 1051523) << 15 | n >>> 17) + r << 0) | ~e)) + a[1] - 2054922799) << 21 | t >>> 11) + n << 0, t = ((t += ((r = ((r += (t ^ ((e = ((e += (n ^ (t | ~r)) + a[8] + 1873313359) << 6 | e >>> 26) + t << 0) | ~n)) + a[15] - 30611744) << 10 | r >>> 22) + e << 0) ^ ((n = ((n += (e ^ (r | ~t)) + a[6] - 1560198380) << 15 | n >>> 17) + r << 0) | ~e)) + a[13] + 1309151649) << 21 | t >>> 11) + n << 0, t = ((t += ((r = ((r += (t ^ ((e = ((e += (n ^ (t | ~r)) + a[4] - 145523070) << 6 | e >>> 26) + t << 0) | ~n)) + a[11] - 1120210379) << 10 | r >>> 22) + e << 0) ^ ((n = ((n += (e ^ (r | ~t)) + a[2] + 718787259) << 15 | n >>> 17) + r << 0) | ~e)) + a[9] - 343485551) << 21 | t >>> 11) + n << 0, this.first ? (this.h0 = e + 1732584193 << 0, this.h1 = t - 271733879 << 0, this.h2 = n - 1732584194 << 0, this.h3 = r + 271733878 << 0, this.first = !1) : (this.h0 = this.h0 + e << 0, this.h1 = this.h1 + t << 0, this.h2 = this.h2 + n << 0, this.h3 = this.h3 + r << 0)
          }, Md5.prototype.hex = function() {
            this.finalize();
            var e = this.h0,
              t = this.h1,
              n = this.h2,
              r = this.h3;
            return HEX_CHARS[e >> 4 & 15] + HEX_CHARS[15 & e] + HEX_CHARS[e >> 12 & 15] + HEX_CHARS[e >> 8 & 15] + HEX_CHARS[e >> 20 & 15] + HEX_CHARS[e >> 16 & 15] + HEX_CHARS[e >> 28 & 15] + HEX_CHARS[e >> 24 & 15] + HEX_CHARS[t >> 4 & 15] + HEX_CHARS[15 & t] + HEX_CHARS[t >> 12 & 15] + HEX_CHARS[t >> 8 & 15] + HEX_CHARS[t >> 20 & 15] + HEX_CHARS[t >> 16 & 15] + HEX_CHARS[t >> 28 & 15] + HEX_CHARS[t >> 24 & 15] + HEX_CHARS[n >> 4 & 15] + HEX_CHARS[15 & n] + HEX_CHARS[n >> 12 & 15] + HEX_CHARS[n >> 8 & 15] + HEX_CHARS[n >> 20 & 15] + HEX_CHARS[n >> 16 & 15] + HEX_CHARS[n >> 28 & 15] + HEX_CHARS[n >> 24 & 15] + HEX_CHARS[r >> 4 & 15] + HEX_CHARS[15 & r] + HEX_CHARS[r >> 12 & 15] + HEX_CHARS[r >> 8 & 15] + HEX_CHARS[r >> 20 & 15] + HEX_CHARS[r >> 16 & 15] + HEX_CHARS[r >> 28 & 15] + HEX_CHARS[r >> 24 & 15]
          }, Md5.prototype.toString = Md5.prototype.hex, Md5.prototype.digest = function() {
            this.finalize();
            var e = this.h0,
              t = this.h1,
              n = this.h2,
              r = this.h3;
            return [255 & e, e >> 8 & 255, e >> 16 & 255, e >> 24 & 255, 255 & t, t >> 8 & 255, t >> 16 & 255, t >> 24 & 255, 255 & n, n >> 8 & 255, n >> 16 & 255, n >> 24 & 255, 255 & r, r >> 8 & 255, r >> 16 & 255, r >> 24 & 255]
          }, Md5.prototype.array = Md5.prototype.digest, Md5.prototype.arrayBuffer = function() {
            this.finalize();
            var e = new ArrayBuffer(16),
              t = new Uint32Array(e);
            return t[0] = this.h0, t[1] = this.h1, t[2] = this.h2, t[3] = this.h3, e
          }, Md5.prototype.buffer = Md5.prototype.arrayBuffer, Md5.prototype.base64 = function() {
            for (var e, t, n, r = "", o = this.array(), i = 0; i < 15;) e = o[i++], t = o[i++], n = o[i++], r += BASE64_ENCODE_CHAR[e >>> 2] + BASE64_ENCODE_CHAR[63 & (e << 4 | t >>> 4)] + BASE64_ENCODE_CHAR[63 & (t << 2 | n >>> 6)] + BASE64_ENCODE_CHAR[63 & n];
            return e = o[i], r + (BASE64_ENCODE_CHAR[e >>> 2] + BASE64_ENCODE_CHAR[e << 4 & 63] + "==")
          };
          var exports = createMethod();
          COMMON_JS ? module.exports = exports : (root.md5 = exports, AMD && (__WEBPACK_AMD_DEFINE_RESULT__ = function() {
            return exports
          }.call(exports, __webpack_require__, exports, module), void 0 === __WEBPACK_AMD_DEFINE_RESULT__ || (module.exports = __WEBPACK_AMD_DEFINE_RESULT__)))
        })()
      }).call(this, __webpack_require__(12), __webpack_require__(13), __webpack_require__(2)(module))
    }, function(e, t) {
      var n, r, o = e.exports = {};

      function i() {
        throw new Error("setTimeout has not been defined")
      }

      function a() {
        throw new Error("clearTimeout has not been defined")
      }

      function s(e) {
        if (n === setTimeout) return setTimeout(e, 0);
        if ((n === i || !n) && setTimeout) return n = setTimeout, setTimeout(e, 0);
        try {
          return n(e, 0)
        } catch (t) {
          try {
            return n.call(null, e, 0)
          } catch (t) {
            return n.call(this, e, 0)
          }
        }
      }! function() {
        try {
          n = "function" == typeof setTimeout ? setTimeout : i
        } catch (e) {
          n = i
        }
        try {
          r = "function" == typeof clearTimeout ? clearTimeout : a
        } catch (e) {
          r = a
        }
      }();
      var c, l = [],
        u = !1,
        p = -1;

      function d() {
        u && c && (u = !1, c.length ? l = c.concat(l) : p = -1, l.length && f())
      }

      function f() {
        if (!u) {
          var e = s(d);
          u = !0;
          for (var t = l.length; t;) {
            for (c = l, l = []; ++p < t;) c && c[p].run();
            p = -1, t = l.length
          }
          c = null, u = !1,
            function(e) {
              if (r === clearTimeout) return clearTimeout(e);
              if ((r === a || !r) && clearTimeout) return r = clearTimeout, clearTimeout(e);
              try {
                return r(e)
              } catch (t) {
                try {
                  return r.call(null, e)
                } catch (t) {
                  return r.call(this, e)
                }
              }
            }(e)
        }
      }

      function h(e, t) {
        this.fun = e, this.array = t
      }

      function m() {}
      o.nextTick = function(e) {
        var t = new Array(arguments.length - 1);
        if (arguments.length > 1)
          for (var n = 1; n < arguments.length; n++) t[n - 1] = arguments[n];
        l.push(new h(e, t)), 1 !== l.length || u || s(f)
      }, h.prototype.run = function() {
        this.fun.apply(null, this.array)
      }, o.title = "browser", o.browser = !0, o.env = {}, o.argv = [], o.version = "", o.versions = {}, o.on = m, o.addListener = m, o.once = m, o.off = m, o.removeListener = m, o.removeAllListeners = m, o.emit = m, o.prependListener = m, o.prependOnceListener = m, o.listeners = function(e) {
        return []
      }, o.binding = function(e) {
        throw new Error("process.binding is not supported")
      }, o.cwd = function() {
        return "/"
      }, o.chdir = function(e) {
        throw new Error("process.chdir is not supported")
      }, o.umask = function() {
        return 0
      }
    }, function(e, t) {
      var n;
      n = function() {
        return this
      }();
      try {
        n = n || new Function("return this")()
      } catch (e) {
        "object" == typeof window && (n = window)
      }
      e.exports = n
    }, function(e, t) {
      (function(t) {
        e.exports = t
      }).call(this, {})
    }, function(e, t) {
      var n, r, o, i, a, s, c, l, u, p = p || function(e, t) {
        var n = {},
          r = n.lib = {},
          o = function() {},
          i = r.Base = {
            extend: function(e) {
              o.prototype = this;
              var t = new o;
              return e && t.mixIn(e), t.hasOwnProperty("init") || (t.init = function() {
                t.$super.init.apply(this, arguments)
              }), t.init.prototype = t, t.$super = this, t
            },
            create: function() {
              var e = this.extend();
              return e.init.apply(e, arguments), e
            },
            init: function() {},
            mixIn: function(e) {
              for (var t in e) e.hasOwnProperty(t) && (this[t] = e[t]);
              e.hasOwnProperty("toString") && (this.toString = e.toString)
            },
            clone: function() {
              return this.init.prototype.extend(this)
            }
          },
          a = r.WordArray = i.extend({
            init: function(e, t) {
              e = this.words = e || [], this.sigBytes = null != t ? t : 4 * e.length
            },
            toString: function(e) {
              return (e || c).stringify(this)
            },
            concat: function(e) {
              var t = this.words,
                n = e.words,
                r = this.sigBytes;
              if (e = e.sigBytes, this.clamp(), r % 4)
                for (var o = 0; o < e; o++) t[r + o >>> 2] |= (n[o >>> 2] >>> 24 - o % 4 * 8 & 255) << 24 - (r + o) % 4 * 8;
              else if (65535 < n.length)
                for (o = 0; o < e; o += 4) t[r + o >>> 2] = n[o >>> 2];
              else t.push.apply(t, n);
              return this.sigBytes += e, this
            },
            clamp: function() {
              var t = this.words,
                n = this.sigBytes;
              t[n >>> 2] &= 4294967295 << 32 - n % 4 * 8, t.length = e.ceil(n / 4)
            },
            clone: function() {
              var e = i.clone.call(this);
              return e.words = this.words.slice(0), e
            },
            random: function(t) {
              for (var n = [], r = 0; r < t; r += 4) n.push(4294967296 * e.random() | 0);
              return new a.init(n, t)
            }
          }),
          s = n.enc = {},
          c = s.Hex = {
            stringify: function(e) {
              var t = e.words;
              e = e.sigBytes;
              for (var n = [], r = 0; r < e; r++) {
                var o = t[r >>> 2] >>> 24 - r % 4 * 8 & 255;
                n.push((o >>> 4).toString(16)), n.push((15 & o).toString(16))
              }
              return n.join("")
            },
            parse: function(e) {
              for (var t = e.length, n = [], r = 0; r < t; r += 2) n[r >>> 3] |= parseInt(e.substr(r, 2), 16) << 24 - r % 8 * 4;
              return new a.init(n, t / 2)
            }
          },
          l = s.Latin1 = {
            stringify: function(e) {
              var t = e.words;
              e = e.sigBytes;
              for (var n = [], r = 0; r < e; r++) n.push(String.fromCharCode(t[r >>> 2] >>> 24 - r % 4 * 8 & 255));
              return n.join("")
            },
            parse: function(e) {
              for (var t = e.length, n = [], r = 0; r < t; r++) n[r >>> 2] |= (255 & e.charCodeAt(r)) << 24 - r % 4 * 8;
              return new a.init(n, t)
            }
          },
          u = s.Utf8 = {
            stringify: function(e) {
              try {
                return decodeURIComponent(escape(l.stringify(e)))
              } catch (e) {
                throw Error("Malformed UTF-8 data")
              }
            },
            parse: function(e) {
              return l.parse(unescape(encodeURIComponent(e)))
            }
          },
          p = r.BufferedBlockAlgorithm = i.extend({
            reset: function() {
              this._data = new a.init, this._nDataBytes = 0
            },
            _append: function(e) {
              "string" == typeof e && (e = u.parse(e)), this._data.concat(e), this._nDataBytes += e.sigBytes
            },
            _process: function(t) {
              var n = this._data,
                r = n.words,
                o = n.sigBytes,
                i = this.blockSize,
                s = o / (4 * i);
              if (t = (s = t ? e.ceil(s) : e.max((0 | s) - this._minBufferSize, 0)) * i, o = e.min(4 * t, o), t) {
                for (var c = 0; c < t; c += i) this._doProcessBlock(r, c);
                c = r.splice(0, t), n.sigBytes -= o
              }
              return new a.init(c, o)
            },
            clone: function() {
              var e = i.clone.call(this);
              return e._data = this._data.clone(), e
            },
            _minBufferSize: 0
          });
        r.Hasher = p.extend({
          cfg: i.extend(),
          init: function(e) {
            this.cfg = this.cfg.extend(e), this.reset()
          },
          reset: function() {
            p.reset.call(this), this._doReset()
          },
          update: function(e) {
            return this._append(e), this._process(), this
          },
          finalize: function(e) {
            return e && this._append(e), this._doFinalize()
          },
          blockSize: 16,
          _createHelper: function(e) {
            return function(t, n) {
              return new e.init(n).finalize(t)
            }
          },
          _createHmacHelper: function(e) {
            return function(t, n) {
              return new d.HMAC.init(e, n).finalize(t)
            }
          }
        });
        var d = n.algo = {};
        return n
      }(Math);
      r = (a = (n = p).lib).WordArray, o = a.Hasher, i = [], a = n.algo.SHA1 = o.extend({
        _doReset: function() {
          this._hash = new r.init([1732584193, 4023233417, 2562383102, 271733878, 3285377520])
        },
        _doProcessBlock: function(e, t) {
          for (var n = this._hash.words, r = n[0], o = n[1], a = n[2], s = n[3], c = n[4], l = 0; 80 > l; l++) {
            if (16 > l) i[l] = 0 | e[t + l];
            else {
              var u = i[l - 3] ^ i[l - 8] ^ i[l - 14] ^ i[l - 16];
              i[l] = u << 1 | u >>> 31
            }
            u = (r << 5 | r >>> 27) + c + i[l], u = 20 > l ? u + (1518500249 + (o & a | ~o & s)) : 40 > l ? u + (1859775393 + (o ^ a ^ s)) : 60 > l ? u + ((o & a | o & s | a & s) - 1894007588) : u + ((o ^ a ^ s) - 899497514), c = s, s = a, a = o << 30 | o >>> 2, o = r, r = u
          }
          n[0] = n[0] + r | 0, n[1] = n[1] + o | 0, n[2] = n[2] + a | 0, n[3] = n[3] + s | 0, n[4] = n[4] + c | 0
        },
        _doFinalize: function() {
          var e = this._data,
            t = e.words,
            n = 8 * this._nDataBytes,
            r = 8 * e.sigBytes;
          return t[r >>> 5] |= 128 << 24 - r % 32, t[14 + (r + 64 >>> 9 << 4)] = Math.floor(n / 4294967296), t[15 + (r + 64 >>> 9 << 4)] = n, e.sigBytes = 4 * t.length, this._process(), this._hash
        },
        clone: function() {
          var e = o.clone.call(this);
          return e._hash = this._hash.clone(), e
        }
      }), n.SHA1 = o._createHelper(a), n.HmacSHA1 = o._createHmacHelper(a), u = (l = p).enc.Utf8, l.algo.HMAC = l.lib.Base.extend({
        init: function(e, t) {
          e = this._hasher = new e.init, "string" == typeof t && (t = u.parse(t));
          var n = e.blockSize,
            r = 4 * n;
          t.sigBytes > r && (t = e.finalize(t)), t.clamp();
          for (var o = this._oKey = t.clone(), i = this._iKey = t.clone(), a = o.words, s = i.words, c = 0; c < n; c++) a[c] ^= 1549556828, s[c] ^= 909522486;
          o.sigBytes = i.sigBytes = r, this.reset()
        },
        reset: function() {
          var e = this._hasher;
          e.reset(), e.update(this._iKey)
        },
        update: function(e) {
          return this._hasher.update(e), this
        },
        finalize: function(e) {
          var t = this._hasher;
          return e = t.finalize(e), t.reset(), t.finalize(this._oKey.clone().concat(e))
        }
      }), c = (s = p).lib.WordArray, s.enc.Base64 = {
        stringify: function(e) {
          var t = e.words,
            n = e.sigBytes,
            r = this._map;
          e.clamp();
          for (var o = [], i = 0; i < n; i += 3)
            for (var a = (t[i >>> 2] >>> 24 - i % 4 * 8 & 255) << 16 | (t[i + 1 >>> 2] >>> 24 - (i + 1) % 4 * 8 & 255) << 8 | t[i + 2 >>> 2] >>> 24 - (i + 2) % 4 * 8 & 255, s = 0; s < 4 && i + .75 * s < n; s++) o.push(r.charAt(a >>> 6 * (3 - s) & 63));
          var c = r.charAt(64);
          if (c)
            for (; o.length % 4;) o.push(c);
          return o.join("")
        },
        parse: function(e) {
          var t = e.length,
            n = this._map,
            r = n.charAt(64);
          if (r) {
            var o = e.indexOf(r); - 1 != o && (t = o)
          }
          for (var i = [], a = 0, s = 0; s < t; s++)
            if (s % 4) {
              var l = n.indexOf(e.charAt(s - 1)) << s % 4 * 2,
                u = n.indexOf(e.charAt(s)) >>> 6 - s % 4 * 2;
              i[a >>> 2] |= (l | u) << 24 - a % 4 * 8, a++
            } return c.create(i, a)
        },
        _map: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/="
      }, e.exports = p
    }, function(e, t, n) {
      var r = n(17).DOMParser,
        o = function(e) {
          void 0 === (e = e || {}).escapeMode && (e.escapeMode = !0), e.attributePrefix = e.attributePrefix || "_", e.arrayAccessForm = e.arrayAccessForm || "none", e.emptyNodeForm = e.emptyNodeForm || "text", void 0 === e.enableToStringFunc && (e.enableToStringFunc = !0), e.arrayAccessFormPaths = e.arrayAccessFormPaths || [], void 0 === e.skipEmptyTextNodesForObj && (e.skipEmptyTextNodesForObj = !0), void 0 === e.stripWhitespaces && (e.stripWhitespaces = !0), e.datetimeAccessFormPaths = e.datetimeAccessFormPaths || [], void 0 === e.useDoubleQuotes && (e.useDoubleQuotes = !1), e.xmlElementsFilter = e.xmlElementsFilter || [], e.jsonPropertiesFilter = e.jsonPropertiesFilter || [], void 0 === e.keepCData && (e.keepCData = !1);
          var t = {
            ELEMENT_NODE: 1,
            TEXT_NODE: 3,
            CDATA_SECTION_NODE: 4,
            COMMENT_NODE: 8,
            DOCUMENT_NODE: 9
          };

          function n(e) {
            var t = e.localName;
            return null == t && (t = e.baseName), null != t && "" != t || (t = e.nodeName), t
          }

          function o(e) {
            return "string" == typeof e ? e.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;") : e
          }

          function i(e, t, n, r) {
            for (var o = 0; o < e.length; o++) {
              var i = e[o];
              if ("string" == typeof i) {
                if (i == r) break
              } else if (i instanceof RegExp) {
                if (i.test(r)) break
              } else if ("function" == typeof i && i(t, n, r)) break
            }
            return o != e.length
          }

          function a(t, n, r) {
            "property" === e.arrayAccessForm && (t[n] instanceof Array ? t[n + "_asArray"] = t[n] : t[n + "_asArray"] = [t[n]]), !(t[n] instanceof Array) && e.arrayAccessFormPaths.length > 0 && i(e.arrayAccessFormPaths, t, n, r) && (t[n] = [t[n]])
          }

          function s(e) {
            var t = e.split(/[-T:+Z]/g),
              n = new Date(t[0], t[1] - 1, t[2]),
              r = t[5].split(".");
            if (n.setHours(t[3], t[4], r[0]), r.length > 1 && n.setMilliseconds(r[1]), t[6] && t[7]) {
              var o = 60 * t[6] + Number(t[7]);
              o = 0 + ("-" == (/\d\d-\d\d:\d\d$/.test(e) ? "-" : "+") ? -1 * o : o), n.setMinutes(n.getMinutes() - o - n.getTimezoneOffset())
            } else - 1 !== e.indexOf("Z", e.length - 1) && (n = new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate(), n.getHours(), n.getMinutes(), n.getSeconds(), n.getMilliseconds())));
            return n
          }

          function c(n, r, o, a) {
            return !(r == t.ELEMENT_NODE && e.xmlElementsFilter.length > 0) || i(e.xmlElementsFilter, n, o, a)
          }

          function l(r, o) {
            if (r.nodeType == t.DOCUMENT_NODE) {
              for (var u = new Object, p = r.childNodes, d = 0; d < p.length; d++)(f = p.item(d)).nodeType == t.ELEMENT_NODE && (u[h = n(f)] = l(f, h));
              return u
            }
            if (r.nodeType == t.ELEMENT_NODE) {
              for ((u = new Object).__cnt = 0, p = r.childNodes, d = 0; d < p.length; d++) {
                var f, h = n(f = p.item(d));
                if (f.nodeType != t.COMMENT_NODE) {
                  var m = o + "." + h;
                  c(u, f.nodeType, h, m) && (u.__cnt++, null == u[h] ? (u[h] = l(f, m), a(u, h, m)) : (null != u[h] && (u[h] instanceof Array || (u[h] = [u[h]], a(u, h, m))), u[h][u[h].length] = l(f, m)))
                }
              }
              for (var g = 0; g < r.attributes.length; g++) {
                var v = r.attributes.item(g);
                u.__cnt++, u[e.attributePrefix + v.name] = v.value
              }
              var y = r.prefix;
              return null != y && "" != y && (u.__cnt++, u.__prefix = y), null != u["#text"] && (u.__text = u["#text"], u.__text instanceof Array && (u.__text = u.__text.join("\n")), e.stripWhitespaces && (u.__text = u.__text.trim()), delete u["#text"], "property" == e.arrayAccessForm && delete u["#text_asArray"], u.__text = function(t, n, r) {
                if (e.datetimeAccessFormPaths.length > 0) {
                  var o = r.split(".#")[0];
                  return i(e.datetimeAccessFormPaths, t, n, o) ? s(t) : t
                }
                return t
              }(u.__text, h, o + "." + h)), null != u["#cdata-section"] && (u.__cdata = u["#cdata-section"], delete u["#cdata-section"], "property" == e.arrayAccessForm && delete u["#cdata-section_asArray"]), 0 == u.__cnt && "text" == e.emptyNodeForm ? u = "" : 1 == u.__cnt && null != u.__text ? u = u.__text : 1 != u.__cnt || null == u.__cdata || e.keepCData ? u.__cnt > 1 && null != u.__text && e.skipEmptyTextNodesForObj && (e.stripWhitespaces && "" == u.__text || "" == u.__text.trim()) && delete u.__text : u = u.__cdata, delete u.__cnt, !e.enableToStringFunc || null == u.__text && null == u.__cdata || (u.toString = function() {
                return (null != this.__text ? this.__text : "") + (null != this.__cdata ? this.__cdata : "")
              }), u
            }
            if (r.nodeType == t.TEXT_NODE || r.nodeType == t.CDATA_SECTION_NODE) return r.nodeValue
          }

          function u(t, n, r, i) {
            var a = "<" + (null != t && null != t.__prefix ? t.__prefix + ":" : "") + n;
            if (null != r)
              for (var s = 0; s < r.length; s++) {
                var c = r[s],
                  l = t[c];
                e.escapeMode && (l = o(l)), a += " " + c.substr(e.attributePrefix.length) + "=", e.useDoubleQuotes ? a += '"' + l + '"' : a += "'" + l + "'"
              }
            return a + (i ? "/>" : ">")
          }

          function p(e, t) {
            return "</" + (null != e.__prefix ? e.__prefix + ":" : "") + t + ">"
          }

          function d(t, n) {
            return "property" == e.arrayAccessForm && (o = "_asArray", -1 !== (r = n.toString()).indexOf(o, r.length - 8)) || 0 == n.toString().indexOf(e.attributePrefix) || 0 == n.toString().indexOf("__") || t[n] instanceof Function;
            var r, o
          }

          function f(e) {
            var t = 0;
            if (e instanceof Object)
              for (var n in e) d(e, n) || t++;
            return t
          }

          function h(t, n, r) {
            return 0 == e.jsonPropertiesFilter.length || "" == r || i(e.jsonPropertiesFilter, t, n, r)
          }

          function m(t) {
            var n = [];
            if (t instanceof Object)
              for (var r in t) - 1 == r.toString().indexOf("__") && 0 == r.toString().indexOf(e.attributePrefix) && n.push(r);
            return n
          }

          function g(t) {
            var n, r, i = "";
            return t instanceof Object ? i += (r = "", null != (n = t).__cdata && (r += "<![CDATA[" + n.__cdata + "]]>"), null != n.__text && (e.escapeMode ? r += o(n.__text) : r += n.__text), r) : null != t && (e.escapeMode ? i += o(t) : i += t), i
          }

          function v(e, t) {
            return "" === e ? t : e + "." + t
          }

          function y(e, t, n, r) {
            var o = "";
            if (0 == e.length) o += u(e, t, n, !0);
            else
              for (var i = 0; i < e.length; i++) o += u(e[i], t, m(e[i]), !1), o += b(e[i], v(r, t)), o += p(e[i], t);
            return o
          }

          function b(e, t) {
            var n = "";
            if (f(e) > 0)
              for (var r in e)
                if (!d(e, r) && ("" == t || h(e, r, v(t, r)))) {
                  var o = e[r],
                    i = m(o);
                  null == o || null == o ? n += u(o, r, i, !0) : o instanceof Object ? o instanceof Array ? n += y(o, r, i, t) : o instanceof Date ? (n += u(o, r, i, !1), n += o.toISOString(), n += p(o, r)) : f(o) > 0 || null != o.__text || null != o.__cdata ? (n += u(o, r, i, !1), n += b(o, v(t, r)), n += p(o, r)) : n += u(o, r, i, !0) : (n += u(o, r, i, !1), n += g(o), n += p(o, r))
                } return n + g(e)
          }
          this.parseXmlString = function(e) {
            var t;
            if (void 0 === e) return null;
            if (r) {
              var n = new r,
                o = null;
              try {
                o = n.parseFromString("INVALID", "text/xml").getElementsByTagName("parsererror")[0].namespaceURI
              } catch (e) {
                o = null
              }
              try {
                t = n.parseFromString(e, "text/xml"), null != o && t.getElementsByTagNameNS(o, "parsererror").length > 0 && (t = null)
              } catch (e) {
                t = null
              }
            } else 0 == e.indexOf("<?") && (e = e.substr(e.indexOf("?>") + 2)), (t = new ActiveXObject("Microsoft.XMLDOM")).async = "false", t.loadXML(e);
            return t
          }, this.asArray = function(e) {
            return void 0 === e || null == e ? [] : e instanceof Array ? e : [e]
          }, this.toXmlDateTime = function(e) {
            return e instanceof Date ? e.toISOString() : "number" == typeof e ? new Date(e).toISOString() : null
          }, this.asDateTime = function(e) {
            return "string" == typeof e ? s(e) : e
          }, this.xml2json = function(e) {
            return l(e)
          }, this.xml_str2json = function(e) {
            var t = this.parseXmlString(e);
            return null != t ? this.xml2json(t) : null
          }, this.json2xml_str = function(e) {
            return b(e, "")
          }, this.json2xml = function(e) {
            var t = this.json2xml_str(e);
            return this.parseXmlString(t)
          }, this.getVersion = function() {
            return "1.2.0"
          }
        };
      e.exports = function(e) {
        if (!e) return null;
        var t = (new r).parseFromString(e, "text/xml"),
          n = (new o).xml2json(t);
        return n.html && n.getElementsByTagName("parsererror").length ? null : n
      }
    }, function(e, t, n) {
      var r = n(3);
      t.DOMImplementation = r.DOMImplementation, t.XMLSerializer = r.XMLSerializer, t.DOMParser = n(18).DOMParser
    }, function(e, t, n) {
      var r = n(1),
        o = n(3),
        i = n(19),
        a = n(20),
        s = o.DOMImplementation,
        c = r.NAMESPACE,
        l = a.ParseError,
        u = a.XMLReader;

      function p(e) {
        return e.replace(/\r[\n\u0085]/g, "\n").replace(/[\r\u0085\u2028]/g, "\n")
      }

      function d(e) {
        this.options = e || {
          locator: {}
        }
      }

      function f() {
        this.cdata = !1
      }

      function h(e, t) {
        t.lineNumber = e.lineNumber, t.columnNumber = e.columnNumber
      }

      function m(e, t, n) {
        return "string" == typeof e ? e.substr(t, n) : e.length >= t + n || t ? new java.lang.String(e, t, n) + "" : e
      }

      function g(e, t) {
        e.currentElement ? e.currentElement.appendChild(t) : e.doc.appendChild(t)
      }
      d.prototype.parseFromString = function(e, t) {
        var n = this.options,
          r = new u,
          o = n.domBuilder || new f,
          a = n.errorHandler,
          s = n.locator,
          l = n.xmlns || {},
          d = /\/x?html?$/.test(t),
          h = d ? i.HTML_ENTITIES : i.XML_ENTITIES;
        s && o.setDocumentLocator(s), r.errorHandler = function(e, t, n) {
          if (!e) {
            if (t instanceof f) return t;
            e = t
          }
          var r = {},
            o = e instanceof Function;

          function i(t) {
            var i = e[t];
            !i && o && (i = 2 == e.length ? function(n) {
              e(t, n)
            } : e), r[t] = i && function(e) {
              i("[xmldom " + t + "]\t" + e + function(e) {
                if (e) return "\n@" + (e.systemId || "") + "#[line:" + e.lineNumber + ",col:" + e.columnNumber + "]"
              }(n))
            } || function() {}
          }
          return n = n || {}, i("warning"), i("error"), i("fatalError"), r
        }(a, o, s), r.domBuilder = n.domBuilder || o, d && (l[""] = c.HTML), l.xml = l.xml || c.XML;
        var m = n.normalizeLineEndings || p;
        return e && "string" == typeof e ? r.parse(m(e), l, h) : r.errorHandler.error("invalid doc source"), o.doc
      }, f.prototype = {
        startDocument: function() {
          this.doc = (new s).createDocument(null, null, null), this.locator && (this.doc.documentURI = this.locator.systemId)
        },
        startElement: function(e, t, n, r) {
          var o = this.doc,
            i = o.createElementNS(e, n || t),
            a = r.length;
          g(this, i), this.currentElement = i, this.locator && h(this.locator, i);
          for (var s = 0; s < a; s++) {
            e = r.getURI(s);
            var c = r.getValue(s),
              l = (n = r.getQName(s), o.createAttributeNS(e, n));
            this.locator && h(r.getLocator(s), l), l.value = l.nodeValue = c, i.setAttributeNode(l)
          }
        },
        endElement: function(e, t, n) {
          var r = this.currentElement;
          r.tagName, this.currentElement = r.parentNode
        },
        startPrefixMapping: function(e, t) {},
        endPrefixMapping: function(e) {},
        processingInstruction: function(e, t) {
          var n = this.doc.createProcessingInstruction(e, t);
          this.locator && h(this.locator, n), g(this, n)
        },
        ignorableWhitespace: function(e, t, n) {},
        characters: function(e, t, n) {
          if (e = m.apply(this, arguments)) {
            if (this.cdata) var r = this.doc.createCDATASection(e);
            else r = this.doc.createTextNode(e);
            this.currentElement ? this.currentElement.appendChild(r) : /^\s*$/.test(e) && this.doc.appendChild(r), this.locator && h(this.locator, r)
          }
        },
        skippedEntity: function(e) {},
        endDocument: function() {
          this.doc.normalize()
        },
        setDocumentLocator: function(e) {
          (this.locator = e) && (e.lineNumber = 0)
        },
        comment: function(e, t, n) {
          e = m.apply(this, arguments);
          var r = this.doc.createComment(e);
          this.locator && h(this.locator, r), g(this, r)
        },
        startCDATA: function() {
          this.cdata = !0
        },
        endCDATA: function() {
          this.cdata = !1
        },
        startDTD: function(e, t, n) {
          var r = this.doc.implementation;
          if (r && r.createDocumentType) {
            var o = r.createDocumentType(e, t, n);
            this.locator && h(this.locator, o), g(this, o), this.doc.doctype = o
          }
        },
        warning: function(e) {},
        error: function(e) {},
        fatalError: function(e) {
          throw new l(e, this.locator)
        }
      }, "endDTD,startEntity,endEntity,attributeDecl,elementDecl,externalEntityDecl,internalEntityDecl,resolveEntity,getExternalSubset,notationDecl,unparsedEntityDecl".replace(/\w+/g, (function(e) {
        f.prototype[e] = function() {
          return null
        }
      })), t.__DOMHandler = f, t.normalizeLineEndings = p, t.DOMParser = d
    }, function(e, t, n) {
      var r = n(1).freeze;
      t.XML_ENTITIES = r({
        amp: "&",
        apos: "'",
        gt: ">",
        lt: "<",
        quot: '"'
      }), t.HTML_ENTITIES = r({
        Aacute: "Á",
        aacute: "á",
        Abreve: "Ă",
        abreve: "ă",
        ac: "∾",
        acd: "∿",
        acE: "∾̳",
        Acirc: "Â",
        acirc: "â",
        acute: "´",
        Acy: "А",
        acy: "а",
        AElig: "Æ",
        aelig: "æ",
        af: "⁡",
        Afr: "𝔄",
        afr: "𝔞",
        Agrave: "À",
        agrave: "à",
        alefsym: "ℵ",
        aleph: "ℵ",
        Alpha: "Α",
        alpha: "α",
        Amacr: "Ā",
        amacr: "ā",
        amalg: "⨿",
        AMP: "&",
        amp: "&",
        And: "⩓",
        and: "∧",
        andand: "⩕",
        andd: "⩜",
        andslope: "⩘",
        andv: "⩚",
        ang: "∠",
        ange: "⦤",
        angle: "∠",
        angmsd: "∡",
        angmsdaa: "⦨",
        angmsdab: "⦩",
        angmsdac: "⦪",
        angmsdad: "⦫",
        angmsdae: "⦬",
        angmsdaf: "⦭",
        angmsdag: "⦮",
        angmsdah: "⦯",
        angrt: "∟",
        angrtvb: "⊾",
        angrtvbd: "⦝",
        angsph: "∢",
        angst: "Å",
        angzarr: "⍼",
        Aogon: "Ą",
        aogon: "ą",
        Aopf: "𝔸",
        aopf: "𝕒",
        ap: "≈",
        apacir: "⩯",
        apE: "⩰",
        ape: "≊",
        apid: "≋",
        apos: "'",
        ApplyFunction: "⁡",
        approx: "≈",
        approxeq: "≊",
        Aring: "Å",
        aring: "å",
        Ascr: "𝒜",
        ascr: "𝒶",
        Assign: "≔",
        ast: "*",
        asymp: "≈",
        asympeq: "≍",
        Atilde: "Ã",
        atilde: "ã",
        Auml: "Ä",
        auml: "ä",
        awconint: "∳",
        awint: "⨑",
        backcong: "≌",
        backepsilon: "϶",
        backprime: "‵",
        backsim: "∽",
        backsimeq: "⋍",
        Backslash: "∖",
        Barv: "⫧",
        barvee: "⊽",
        Barwed: "⌆",
        barwed: "⌅",
        barwedge: "⌅",
        bbrk: "⎵",
        bbrktbrk: "⎶",
        bcong: "≌",
        Bcy: "Б",
        bcy: "б",
        bdquo: "„",
        becaus: "∵",
        Because: "∵",
        because: "∵",
        bemptyv: "⦰",
        bepsi: "϶",
        bernou: "ℬ",
        Bernoullis: "ℬ",
        Beta: "Β",
        beta: "β",
        beth: "ℶ",
        between: "≬",
        Bfr: "𝔅",
        bfr: "𝔟",
        bigcap: "⋂",
        bigcirc: "◯",
        bigcup: "⋃",
        bigodot: "⨀",
        bigoplus: "⨁",
        bigotimes: "⨂",
        bigsqcup: "⨆",
        bigstar: "★",
        bigtriangledown: "▽",
        bigtriangleup: "△",
        biguplus: "⨄",
        bigvee: "⋁",
        bigwedge: "⋀",
        bkarow: "⤍",
        blacklozenge: "⧫",
        blacksquare: "▪",
        blacktriangle: "▴",
        blacktriangledown: "▾",
        blacktriangleleft: "◂",
        blacktriangleright: "▸",
        blank: "␣",
        blk12: "▒",
        blk14: "░",
        blk34: "▓",
        block: "█",
        bne: "=⃥",
        bnequiv: "≡⃥",
        bNot: "⫭",
        bnot: "⌐",
        Bopf: "𝔹",
        bopf: "𝕓",
        bot: "⊥",
        bottom: "⊥",
        bowtie: "⋈",
        boxbox: "⧉",
        boxDL: "╗",
        boxDl: "╖",
        boxdL: "╕",
        boxdl: "┐",
        boxDR: "╔",
        boxDr: "╓",
        boxdR: "╒",
        boxdr: "┌",
        boxH: "═",
        boxh: "─",
        boxHD: "╦",
        boxHd: "╤",
        boxhD: "╥",
        boxhd: "┬",
        boxHU: "╩",
        boxHu: "╧",
        boxhU: "╨",
        boxhu: "┴",
        boxminus: "⊟",
        boxplus: "⊞",
        boxtimes: "⊠",
        boxUL: "╝",
        boxUl: "╜",
        boxuL: "╛",
        boxul: "┘",
        boxUR: "╚",
        boxUr: "╙",
        boxuR: "╘",
        boxur: "└",
        boxV: "║",
        boxv: "│",
        boxVH: "╬",
        boxVh: "╫",
        boxvH: "╪",
        boxvh: "┼",
        boxVL: "╣",
        boxVl: "╢",
        boxvL: "╡",
        boxvl: "┤",
        boxVR: "╠",
        boxVr: "╟",
        boxvR: "╞",
        boxvr: "├",
        bprime: "‵",
        Breve: "˘",
        breve: "˘",
        brvbar: "¦",
        Bscr: "ℬ",
        bscr: "𝒷",
        bsemi: "⁏",
        bsim: "∽",
        bsime: "⋍",
        bsol: "\\",
        bsolb: "⧅",
        bsolhsub: "⟈",
        bull: "•",
        bullet: "•",
        bump: "≎",
        bumpE: "⪮",
        bumpe: "≏",
        Bumpeq: "≎",
        bumpeq: "≏",
        Cacute: "Ć",
        cacute: "ć",
        Cap: "⋒",
        cap: "∩",
        capand: "⩄",
        capbrcup: "⩉",
        capcap: "⩋",
        capcup: "⩇",
        capdot: "⩀",
        CapitalDifferentialD: "ⅅ",
        caps: "∩︀",
        caret: "⁁",
        caron: "ˇ",
        Cayleys: "ℭ",
        ccaps: "⩍",
        Ccaron: "Č",
        ccaron: "č",
        Ccedil: "Ç",
        ccedil: "ç",
        Ccirc: "Ĉ",
        ccirc: "ĉ",
        Cconint: "∰",
        ccups: "⩌",
        ccupssm: "⩐",
        Cdot: "Ċ",
        cdot: "ċ",
        cedil: "¸",
        Cedilla: "¸",
        cemptyv: "⦲",
        cent: "¢",
        CenterDot: "·",
        centerdot: "·",
        Cfr: "ℭ",
        cfr: "𝔠",
        CHcy: "Ч",
        chcy: "ч",
        check: "✓",
        checkmark: "✓",
        Chi: "Χ",
        chi: "χ",
        cir: "○",
        circ: "ˆ",
        circeq: "≗",
        circlearrowleft: "↺",
        circlearrowright: "↻",
        circledast: "⊛",
        circledcirc: "⊚",
        circleddash: "⊝",
        CircleDot: "⊙",
        circledR: "®",
        circledS: "Ⓢ",
        CircleMinus: "⊖",
        CirclePlus: "⊕",
        CircleTimes: "⊗",
        cirE: "⧃",
        cire: "≗",
        cirfnint: "⨐",
        cirmid: "⫯",
        cirscir: "⧂",
        ClockwiseContourIntegral: "∲",
        CloseCurlyDoubleQuote: "”",
        CloseCurlyQuote: "’",
        clubs: "♣",
        clubsuit: "♣",
        Colon: "∷",
        colon: ":",
        Colone: "⩴",
        colone: "≔",
        coloneq: "≔",
        comma: ",",
        commat: "@",
        comp: "∁",
        compfn: "∘",
        complement: "∁",
        complexes: "ℂ",
        cong: "≅",
        congdot: "⩭",
        Congruent: "≡",
        Conint: "∯",
        conint: "∮",
        ContourIntegral: "∮",
        Copf: "ℂ",
        copf: "𝕔",
        coprod: "∐",
        Coproduct: "∐",
        COPY: "©",
        copy: "©",
        copysr: "℗",
        CounterClockwiseContourIntegral: "∳",
        crarr: "↵",
        Cross: "⨯",
        cross: "✗",
        Cscr: "𝒞",
        cscr: "𝒸",
        csub: "⫏",
        csube: "⫑",
        csup: "⫐",
        csupe: "⫒",
        ctdot: "⋯",
        cudarrl: "⤸",
        cudarrr: "⤵",
        cuepr: "⋞",
        cuesc: "⋟",
        cularr: "↶",
        cularrp: "⤽",
        Cup: "⋓",
        cup: "∪",
        cupbrcap: "⩈",
        CupCap: "≍",
        cupcap: "⩆",
        cupcup: "⩊",
        cupdot: "⊍",
        cupor: "⩅",
        cups: "∪︀",
        curarr: "↷",
        curarrm: "⤼",
        curlyeqprec: "⋞",
        curlyeqsucc: "⋟",
        curlyvee: "⋎",
        curlywedge: "⋏",
        curren: "¤",
        curvearrowleft: "↶",
        curvearrowright: "↷",
        cuvee: "⋎",
        cuwed: "⋏",
        cwconint: "∲",
        cwint: "∱",
        cylcty: "⌭",
        Dagger: "‡",
        dagger: "†",
        daleth: "ℸ",
        Darr: "↡",
        dArr: "⇓",
        darr: "↓",
        dash: "‐",
        Dashv: "⫤",
        dashv: "⊣",
        dbkarow: "⤏",
        dblac: "˝",
        Dcaron: "Ď",
        dcaron: "ď",
        Dcy: "Д",
        dcy: "д",
        DD: "ⅅ",
        dd: "ⅆ",
        ddagger: "‡",
        ddarr: "⇊",
        DDotrahd: "⤑",
        ddotseq: "⩷",
        deg: "°",
        Del: "∇",
        Delta: "Δ",
        delta: "δ",
        demptyv: "⦱",
        dfisht: "⥿",
        Dfr: "𝔇",
        dfr: "𝔡",
        dHar: "⥥",
        dharl: "⇃",
        dharr: "⇂",
        DiacriticalAcute: "´",
        DiacriticalDot: "˙",
        DiacriticalDoubleAcute: "˝",
        DiacriticalGrave: "`",
        DiacriticalTilde: "˜",
        diam: "⋄",
        Diamond: "⋄",
        diamond: "⋄",
        diamondsuit: "♦",
        diams: "♦",
        die: "¨",
        DifferentialD: "ⅆ",
        digamma: "ϝ",
        disin: "⋲",
        div: "÷",
        divide: "÷",
        divideontimes: "⋇",
        divonx: "⋇",
        DJcy: "Ђ",
        djcy: "ђ",
        dlcorn: "⌞",
        dlcrop: "⌍",
        dollar: "$",
        Dopf: "𝔻",
        dopf: "𝕕",
        Dot: "¨",
        dot: "˙",
        DotDot: "⃜",
        doteq: "≐",
        doteqdot: "≑",
        DotEqual: "≐",
        dotminus: "∸",
        dotplus: "∔",
        dotsquare: "⊡",
        doublebarwedge: "⌆",
        DoubleContourIntegral: "∯",
        DoubleDot: "¨",
        DoubleDownArrow: "⇓",
        DoubleLeftArrow: "⇐",
        DoubleLeftRightArrow: "⇔",
        DoubleLeftTee: "⫤",
        DoubleLongLeftArrow: "⟸",
        DoubleLongLeftRightArrow: "⟺",
        DoubleLongRightArrow: "⟹",
        DoubleRightArrow: "⇒",
        DoubleRightTee: "⊨",
        DoubleUpArrow: "⇑",
        DoubleUpDownArrow: "⇕",
        DoubleVerticalBar: "∥",
        DownArrow: "↓",
        Downarrow: "⇓",
        downarrow: "↓",
        DownArrowBar: "⤓",
        DownArrowUpArrow: "⇵",
        DownBreve: "̑",
        downdownarrows: "⇊",
        downharpoonleft: "⇃",
        downharpoonright: "⇂",
        DownLeftRightVector: "⥐",
        DownLeftTeeVector: "⥞",
        DownLeftVector: "↽",
        DownLeftVectorBar: "⥖",
        DownRightTeeVector: "⥟",
        DownRightVector: "⇁",
        DownRightVectorBar: "⥗",
        DownTee: "⊤",
        DownTeeArrow: "↧",
        drbkarow: "⤐",
        drcorn: "⌟",
        drcrop: "⌌",
        Dscr: "𝒟",
        dscr: "𝒹",
        DScy: "Ѕ",
        dscy: "ѕ",
        dsol: "⧶",
        Dstrok: "Đ",
        dstrok: "đ",
        dtdot: "⋱",
        dtri: "▿",
        dtrif: "▾",
        duarr: "⇵",
        duhar: "⥯",
        dwangle: "⦦",
        DZcy: "Џ",
        dzcy: "џ",
        dzigrarr: "⟿",
        Eacute: "É",
        eacute: "é",
        easter: "⩮",
        Ecaron: "Ě",
        ecaron: "ě",
        ecir: "≖",
        Ecirc: "Ê",
        ecirc: "ê",
        ecolon: "≕",
        Ecy: "Э",
        ecy: "э",
        eDDot: "⩷",
        Edot: "Ė",
        eDot: "≑",
        edot: "ė",
        ee: "ⅇ",
        efDot: "≒",
        Efr: "𝔈",
        efr: "𝔢",
        eg: "⪚",
        Egrave: "È",
        egrave: "è",
        egs: "⪖",
        egsdot: "⪘",
        el: "⪙",
        Element: "∈",
        elinters: "⏧",
        ell: "ℓ",
        els: "⪕",
        elsdot: "⪗",
        Emacr: "Ē",
        emacr: "ē",
        empty: "∅",
        emptyset: "∅",
        EmptySmallSquare: "◻",
        emptyv: "∅",
        EmptyVerySmallSquare: "▫",
        emsp: " ",
        emsp13: " ",
        emsp14: " ",
        ENG: "Ŋ",
        eng: "ŋ",
        ensp: " ",
        Eogon: "Ę",
        eogon: "ę",
        Eopf: "𝔼",
        eopf: "𝕖",
        epar: "⋕",
        eparsl: "⧣",
        eplus: "⩱",
        epsi: "ε",
        Epsilon: "Ε",
        epsilon: "ε",
        epsiv: "ϵ",
        eqcirc: "≖",
        eqcolon: "≕",
        eqsim: "≂",
        eqslantgtr: "⪖",
        eqslantless: "⪕",
        Equal: "⩵",
        equals: "=",
        EqualTilde: "≂",
        equest: "≟",
        Equilibrium: "⇌",
        equiv: "≡",
        equivDD: "⩸",
        eqvparsl: "⧥",
        erarr: "⥱",
        erDot: "≓",
        Escr: "ℰ",
        escr: "ℯ",
        esdot: "≐",
        Esim: "⩳",
        esim: "≂",
        Eta: "Η",
        eta: "η",
        ETH: "Ð",
        eth: "ð",
        Euml: "Ë",
        euml: "ë",
        euro: "€",
        excl: "!",
        exist: "∃",
        Exists: "∃",
        expectation: "ℰ",
        ExponentialE: "ⅇ",
        exponentiale: "ⅇ",
        fallingdotseq: "≒",
        Fcy: "Ф",
        fcy: "ф",
        female: "♀",
        ffilig: "ﬃ",
        fflig: "ﬀ",
        ffllig: "ﬄ",
        Ffr: "𝔉",
        ffr: "𝔣",
        filig: "ﬁ",
        FilledSmallSquare: "◼",
        FilledVerySmallSquare: "▪",
        fjlig: "fj",
        flat: "♭",
        fllig: "ﬂ",
        fltns: "▱",
        fnof: "ƒ",
        Fopf: "𝔽",
        fopf: "𝕗",
        ForAll: "∀",
        forall: "∀",
        fork: "⋔",
        forkv: "⫙",
        Fouriertrf: "ℱ",
        fpartint: "⨍",
        frac12: "½",
        frac13: "⅓",
        frac14: "¼",
        frac15: "⅕",
        frac16: "⅙",
        frac18: "⅛",
        frac23: "⅔",
        frac25: "⅖",
        frac34: "¾",
        frac35: "⅗",
        frac38: "⅜",
        frac45: "⅘",
        frac56: "⅚",
        frac58: "⅝",
        frac78: "⅞",
        frasl: "⁄",
        frown: "⌢",
        Fscr: "ℱ",
        fscr: "𝒻",
        gacute: "ǵ",
        Gamma: "Γ",
        gamma: "γ",
        Gammad: "Ϝ",
        gammad: "ϝ",
        gap: "⪆",
        Gbreve: "Ğ",
        gbreve: "ğ",
        Gcedil: "Ģ",
        Gcirc: "Ĝ",
        gcirc: "ĝ",
        Gcy: "Г",
        gcy: "г",
        Gdot: "Ġ",
        gdot: "ġ",
        gE: "≧",
        ge: "≥",
        gEl: "⪌",
        gel: "⋛",
        geq: "≥",
        geqq: "≧",
        geqslant: "⩾",
        ges: "⩾",
        gescc: "⪩",
        gesdot: "⪀",
        gesdoto: "⪂",
        gesdotol: "⪄",
        gesl: "⋛︀",
        gesles: "⪔",
        Gfr: "𝔊",
        gfr: "𝔤",
        Gg: "⋙",
        gg: "≫",
        ggg: "⋙",
        gimel: "ℷ",
        GJcy: "Ѓ",
        gjcy: "ѓ",
        gl: "≷",
        gla: "⪥",
        glE: "⪒",
        glj: "⪤",
        gnap: "⪊",
        gnapprox: "⪊",
        gnE: "≩",
        gne: "⪈",
        gneq: "⪈",
        gneqq: "≩",
        gnsim: "⋧",
        Gopf: "𝔾",
        gopf: "𝕘",
        grave: "`",
        GreaterEqual: "≥",
        GreaterEqualLess: "⋛",
        GreaterFullEqual: "≧",
        GreaterGreater: "⪢",
        GreaterLess: "≷",
        GreaterSlantEqual: "⩾",
        GreaterTilde: "≳",
        Gscr: "𝒢",
        gscr: "ℊ",
        gsim: "≳",
        gsime: "⪎",
        gsiml: "⪐",
        Gt: "≫",
        GT: ">",
        gt: ">",
        gtcc: "⪧",
        gtcir: "⩺",
        gtdot: "⋗",
        gtlPar: "⦕",
        gtquest: "⩼",
        gtrapprox: "⪆",
        gtrarr: "⥸",
        gtrdot: "⋗",
        gtreqless: "⋛",
        gtreqqless: "⪌",
        gtrless: "≷",
        gtrsim: "≳",
        gvertneqq: "≩︀",
        gvnE: "≩︀",
        Hacek: "ˇ",
        hairsp: " ",
        half: "½",
        hamilt: "ℋ",
        HARDcy: "Ъ",
        hardcy: "ъ",
        hArr: "⇔",
        harr: "↔",
        harrcir: "⥈",
        harrw: "↭",
        Hat: "^",
        hbar: "ℏ",
        Hcirc: "Ĥ",
        hcirc: "ĥ",
        hearts: "♥",
        heartsuit: "♥",
        hellip: "…",
        hercon: "⊹",
        Hfr: "ℌ",
        hfr: "𝔥",
        HilbertSpace: "ℋ",
        hksearow: "⤥",
        hkswarow: "⤦",
        hoarr: "⇿",
        homtht: "∻",
        hookleftarrow: "↩",
        hookrightarrow: "↪",
        Hopf: "ℍ",
        hopf: "𝕙",
        horbar: "―",
        HorizontalLine: "─",
        Hscr: "ℋ",
        hscr: "𝒽",
        hslash: "ℏ",
        Hstrok: "Ħ",
        hstrok: "ħ",
        HumpDownHump: "≎",
        HumpEqual: "≏",
        hybull: "⁃",
        hyphen: "‐",
        Iacute: "Í",
        iacute: "í",
        ic: "⁣",
        Icirc: "Î",
        icirc: "î",
        Icy: "И",
        icy: "и",
        Idot: "İ",
        IEcy: "Е",
        iecy: "е",
        iexcl: "¡",
        iff: "⇔",
        Ifr: "ℑ",
        ifr: "𝔦",
        Igrave: "Ì",
        igrave: "ì",
        ii: "ⅈ",
        iiiint: "⨌",
        iiint: "∭",
        iinfin: "⧜",
        iiota: "℩",
        IJlig: "Ĳ",
        ijlig: "ĳ",
        Im: "ℑ",
        Imacr: "Ī",
        imacr: "ī",
        image: "ℑ",
        ImaginaryI: "ⅈ",
        imagline: "ℐ",
        imagpart: "ℑ",
        imath: "ı",
        imof: "⊷",
        imped: "Ƶ",
        Implies: "⇒",
        in: "∈",
        incare: "℅",
        infin: "∞",
        infintie: "⧝",
        inodot: "ı",
        Int: "∬",
        int: "∫",
        intcal: "⊺",
        integers: "ℤ",
        Integral: "∫",
        intercal: "⊺",
        Intersection: "⋂",
        intlarhk: "⨗",
        intprod: "⨼",
        InvisibleComma: "⁣",
        InvisibleTimes: "⁢",
        IOcy: "Ё",
        iocy: "ё",
        Iogon: "Į",
        iogon: "į",
        Iopf: "𝕀",
        iopf: "𝕚",
        Iota: "Ι",
        iota: "ι",
        iprod: "⨼",
        iquest: "¿",
        Iscr: "ℐ",
        iscr: "𝒾",
        isin: "∈",
        isindot: "⋵",
        isinE: "⋹",
        isins: "⋴",
        isinsv: "⋳",
        isinv: "∈",
        it: "⁢",
        Itilde: "Ĩ",
        itilde: "ĩ",
        Iukcy: "І",
        iukcy: "і",
        Iuml: "Ï",
        iuml: "ï",
        Jcirc: "Ĵ",
        jcirc: "ĵ",
        Jcy: "Й",
        jcy: "й",
        Jfr: "𝔍",
        jfr: "𝔧",
        jmath: "ȷ",
        Jopf: "𝕁",
        jopf: "𝕛",
        Jscr: "𝒥",
        jscr: "𝒿",
        Jsercy: "Ј",
        jsercy: "ј",
        Jukcy: "Є",
        jukcy: "є",
        Kappa: "Κ",
        kappa: "κ",
        kappav: "ϰ",
        Kcedil: "Ķ",
        kcedil: "ķ",
        Kcy: "К",
        kcy: "к",
        Kfr: "𝔎",
        kfr: "𝔨",
        kgreen: "ĸ",
        KHcy: "Х",
        khcy: "х",
        KJcy: "Ќ",
        kjcy: "ќ",
        Kopf: "𝕂",
        kopf: "𝕜",
        Kscr: "𝒦",
        kscr: "𝓀",
        lAarr: "⇚",
        Lacute: "Ĺ",
        lacute: "ĺ",
        laemptyv: "⦴",
        lagran: "ℒ",
        Lambda: "Λ",
        lambda: "λ",
        Lang: "⟪",
        lang: "⟨",
        langd: "⦑",
        langle: "⟨",
        lap: "⪅",
        Laplacetrf: "ℒ",
        laquo: "«",
        Larr: "↞",
        lArr: "⇐",
        larr: "←",
        larrb: "⇤",
        larrbfs: "⤟",
        larrfs: "⤝",
        larrhk: "↩",
        larrlp: "↫",
        larrpl: "⤹",
        larrsim: "⥳",
        larrtl: "↢",
        lat: "⪫",
        lAtail: "⤛",
        latail: "⤙",
        late: "⪭",
        lates: "⪭︀",
        lBarr: "⤎",
        lbarr: "⤌",
        lbbrk: "❲",
        lbrace: "{",
        lbrack: "[",
        lbrke: "⦋",
        lbrksld: "⦏",
        lbrkslu: "⦍",
        Lcaron: "Ľ",
        lcaron: "ľ",
        Lcedil: "Ļ",
        lcedil: "ļ",
        lceil: "⌈",
        lcub: "{",
        Lcy: "Л",
        lcy: "л",
        ldca: "⤶",
        ldquo: "“",
        ldquor: "„",
        ldrdhar: "⥧",
        ldrushar: "⥋",
        ldsh: "↲",
        lE: "≦",
        le: "≤",
        LeftAngleBracket: "⟨",
        LeftArrow: "←",
        Leftarrow: "⇐",
        leftarrow: "←",
        LeftArrowBar: "⇤",
        LeftArrowRightArrow: "⇆",
        leftarrowtail: "↢",
        LeftCeiling: "⌈",
        LeftDoubleBracket: "⟦",
        LeftDownTeeVector: "⥡",
        LeftDownVector: "⇃",
        LeftDownVectorBar: "⥙",
        LeftFloor: "⌊",
        leftharpoondown: "↽",
        leftharpoonup: "↼",
        leftleftarrows: "⇇",
        LeftRightArrow: "↔",
        Leftrightarrow: "⇔",
        leftrightarrow: "↔",
        leftrightarrows: "⇆",
        leftrightharpoons: "⇋",
        leftrightsquigarrow: "↭",
        LeftRightVector: "⥎",
        LeftTee: "⊣",
        LeftTeeArrow: "↤",
        LeftTeeVector: "⥚",
        leftthreetimes: "⋋",
        LeftTriangle: "⊲",
        LeftTriangleBar: "⧏",
        LeftTriangleEqual: "⊴",
        LeftUpDownVector: "⥑",
        LeftUpTeeVector: "⥠",
        LeftUpVector: "↿",
        LeftUpVectorBar: "⥘",
        LeftVector: "↼",
        LeftVectorBar: "⥒",
        lEg: "⪋",
        leg: "⋚",
        leq: "≤",
        leqq: "≦",
        leqslant: "⩽",
        les: "⩽",
        lescc: "⪨",
        lesdot: "⩿",
        lesdoto: "⪁",
        lesdotor: "⪃",
        lesg: "⋚︀",
        lesges: "⪓",
        lessapprox: "⪅",
        lessdot: "⋖",
        lesseqgtr: "⋚",
        lesseqqgtr: "⪋",
        LessEqualGreater: "⋚",
        LessFullEqual: "≦",
        LessGreater: "≶",
        lessgtr: "≶",
        LessLess: "⪡",
        lesssim: "≲",
        LessSlantEqual: "⩽",
        LessTilde: "≲",
        lfisht: "⥼",
        lfloor: "⌊",
        Lfr: "𝔏",
        lfr: "𝔩",
        lg: "≶",
        lgE: "⪑",
        lHar: "⥢",
        lhard: "↽",
        lharu: "↼",
        lharul: "⥪",
        lhblk: "▄",
        LJcy: "Љ",
        ljcy: "љ",
        Ll: "⋘",
        ll: "≪",
        llarr: "⇇",
        llcorner: "⌞",
        Lleftarrow: "⇚",
        llhard: "⥫",
        lltri: "◺",
        Lmidot: "Ŀ",
        lmidot: "ŀ",
        lmoust: "⎰",
        lmoustache: "⎰",
        lnap: "⪉",
        lnapprox: "⪉",
        lnE: "≨",
        lne: "⪇",
        lneq: "⪇",
        lneqq: "≨",
        lnsim: "⋦",
        loang: "⟬",
        loarr: "⇽",
        lobrk: "⟦",
        LongLeftArrow: "⟵",
        Longleftarrow: "⟸",
        longleftarrow: "⟵",
        LongLeftRightArrow: "⟷",
        Longleftrightarrow: "⟺",
        longleftrightarrow: "⟷",
        longmapsto: "⟼",
        LongRightArrow: "⟶",
        Longrightarrow: "⟹",
        longrightarrow: "⟶",
        looparrowleft: "↫",
        looparrowright: "↬",
        lopar: "⦅",
        Lopf: "𝕃",
        lopf: "𝕝",
        loplus: "⨭",
        lotimes: "⨴",
        lowast: "∗",
        lowbar: "_",
        LowerLeftArrow: "↙",
        LowerRightArrow: "↘",
        loz: "◊",
        lozenge: "◊",
        lozf: "⧫",
        lpar: "(",
        lparlt: "⦓",
        lrarr: "⇆",
        lrcorner: "⌟",
        lrhar: "⇋",
        lrhard: "⥭",
        lrm: "‎",
        lrtri: "⊿",
        lsaquo: "‹",
        Lscr: "ℒ",
        lscr: "𝓁",
        Lsh: "↰",
        lsh: "↰",
        lsim: "≲",
        lsime: "⪍",
        lsimg: "⪏",
        lsqb: "[",
        lsquo: "‘",
        lsquor: "‚",
        Lstrok: "Ł",
        lstrok: "ł",
        Lt: "≪",
        LT: "<",
        lt: "<",
        ltcc: "⪦",
        ltcir: "⩹",
        ltdot: "⋖",
        lthree: "⋋",
        ltimes: "⋉",
        ltlarr: "⥶",
        ltquest: "⩻",
        ltri: "◃",
        ltrie: "⊴",
        ltrif: "◂",
        ltrPar: "⦖",
        lurdshar: "⥊",
        luruhar: "⥦",
        lvertneqq: "≨︀",
        lvnE: "≨︀",
        macr: "¯",
        male: "♂",
        malt: "✠",
        maltese: "✠",
        Map: "⤅",
        map: "↦",
        mapsto: "↦",
        mapstodown: "↧",
        mapstoleft: "↤",
        mapstoup: "↥",
        marker: "▮",
        mcomma: "⨩",
        Mcy: "М",
        mcy: "м",
        mdash: "—",
        mDDot: "∺",
        measuredangle: "∡",
        MediumSpace: " ",
        Mellintrf: "ℳ",
        Mfr: "𝔐",
        mfr: "𝔪",
        mho: "℧",
        micro: "µ",
        mid: "∣",
        midast: "*",
        midcir: "⫰",
        middot: "·",
        minus: "−",
        minusb: "⊟",
        minusd: "∸",
        minusdu: "⨪",
        MinusPlus: "∓",
        mlcp: "⫛",
        mldr: "…",
        mnplus: "∓",
        models: "⊧",
        Mopf: "𝕄",
        mopf: "𝕞",
        mp: "∓",
        Mscr: "ℳ",
        mscr: "𝓂",
        mstpos: "∾",
        Mu: "Μ",
        mu: "μ",
        multimap: "⊸",
        mumap: "⊸",
        nabla: "∇",
        Nacute: "Ń",
        nacute: "ń",
        nang: "∠⃒",
        nap: "≉",
        napE: "⩰̸",
        napid: "≋̸",
        napos: "ŉ",
        napprox: "≉",
        natur: "♮",
        natural: "♮",
        naturals: "ℕ",
        nbsp: " ",
        nbump: "≎̸",
        nbumpe: "≏̸",
        ncap: "⩃",
        Ncaron: "Ň",
        ncaron: "ň",
        Ncedil: "Ņ",
        ncedil: "ņ",
        ncong: "≇",
        ncongdot: "⩭̸",
        ncup: "⩂",
        Ncy: "Н",
        ncy: "н",
        ndash: "–",
        ne: "≠",
        nearhk: "⤤",
        neArr: "⇗",
        nearr: "↗",
        nearrow: "↗",
        nedot: "≐̸",
        NegativeMediumSpace: "​",
        NegativeThickSpace: "​",
        NegativeThinSpace: "​",
        NegativeVeryThinSpace: "​",
        nequiv: "≢",
        nesear: "⤨",
        nesim: "≂̸",
        NestedGreaterGreater: "≫",
        NestedLessLess: "≪",
        NewLine: "\n",
        nexist: "∄",
        nexists: "∄",
        Nfr: "𝔑",
        nfr: "𝔫",
        ngE: "≧̸",
        nge: "≱",
        ngeq: "≱",
        ngeqq: "≧̸",
        ngeqslant: "⩾̸",
        nges: "⩾̸",
        nGg: "⋙̸",
        ngsim: "≵",
        nGt: "≫⃒",
        ngt: "≯",
        ngtr: "≯",
        nGtv: "≫̸",
        nhArr: "⇎",
        nharr: "↮",
        nhpar: "⫲",
        ni: "∋",
        nis: "⋼",
        nisd: "⋺",
        niv: "∋",
        NJcy: "Њ",
        njcy: "њ",
        nlArr: "⇍",
        nlarr: "↚",
        nldr: "‥",
        nlE: "≦̸",
        nle: "≰",
        nLeftarrow: "⇍",
        nleftarrow: "↚",
        nLeftrightarrow: "⇎",
        nleftrightarrow: "↮",
        nleq: "≰",
        nleqq: "≦̸",
        nleqslant: "⩽̸",
        nles: "⩽̸",
        nless: "≮",
        nLl: "⋘̸",
        nlsim: "≴",
        nLt: "≪⃒",
        nlt: "≮",
        nltri: "⋪",
        nltrie: "⋬",
        nLtv: "≪̸",
        nmid: "∤",
        NoBreak: "⁠",
        NonBreakingSpace: " ",
        Nopf: "ℕ",
        nopf: "𝕟",
        Not: "⫬",
        not: "¬",
        NotCongruent: "≢",
        NotCupCap: "≭",
        NotDoubleVerticalBar: "∦",
        NotElement: "∉",
        NotEqual: "≠",
        NotEqualTilde: "≂̸",
        NotExists: "∄",
        NotGreater: "≯",
        NotGreaterEqual: "≱",
        NotGreaterFullEqual: "≧̸",
        NotGreaterGreater: "≫̸",
        NotGreaterLess: "≹",
        NotGreaterSlantEqual: "⩾̸",
        NotGreaterTilde: "≵",
        NotHumpDownHump: "≎̸",
        NotHumpEqual: "≏̸",
        notin: "∉",
        notindot: "⋵̸",
        notinE: "⋹̸",
        notinva: "∉",
        notinvb: "⋷",
        notinvc: "⋶",
        NotLeftTriangle: "⋪",
        NotLeftTriangleBar: "⧏̸",
        NotLeftTriangleEqual: "⋬",
        NotLess: "≮",
        NotLessEqual: "≰",
        NotLessGreater: "≸",
        NotLessLess: "≪̸",
        NotLessSlantEqual: "⩽̸",
        NotLessTilde: "≴",
        NotNestedGreaterGreater: "⪢̸",
        NotNestedLessLess: "⪡̸",
        notni: "∌",
        notniva: "∌",
        notnivb: "⋾",
        notnivc: "⋽",
        NotPrecedes: "⊀",
        NotPrecedesEqual: "⪯̸",
        NotPrecedesSlantEqual: "⋠",
        NotReverseElement: "∌",
        NotRightTriangle: "⋫",
        NotRightTriangleBar: "⧐̸",
        NotRightTriangleEqual: "⋭",
        NotSquareSubset: "⊏̸",
        NotSquareSubsetEqual: "⋢",
        NotSquareSuperset: "⊐̸",
        NotSquareSupersetEqual: "⋣",
        NotSubset: "⊂⃒",
        NotSubsetEqual: "⊈",
        NotSucceeds: "⊁",
        NotSucceedsEqual: "⪰̸",
        NotSucceedsSlantEqual: "⋡",
        NotSucceedsTilde: "≿̸",
        NotSuperset: "⊃⃒",
        NotSupersetEqual: "⊉",
        NotTilde: "≁",
        NotTildeEqual: "≄",
        NotTildeFullEqual: "≇",
        NotTildeTilde: "≉",
        NotVerticalBar: "∤",
        npar: "∦",
        nparallel: "∦",
        nparsl: "⫽⃥",
        npart: "∂̸",
        npolint: "⨔",
        npr: "⊀",
        nprcue: "⋠",
        npre: "⪯̸",
        nprec: "⊀",
        npreceq: "⪯̸",
        nrArr: "⇏",
        nrarr: "↛",
        nrarrc: "⤳̸",
        nrarrw: "↝̸",
        nRightarrow: "⇏",
        nrightarrow: "↛",
        nrtri: "⋫",
        nrtrie: "⋭",
        nsc: "⊁",
        nsccue: "⋡",
        nsce: "⪰̸",
        Nscr: "𝒩",
        nscr: "𝓃",
        nshortmid: "∤",
        nshortparallel: "∦",
        nsim: "≁",
        nsime: "≄",
        nsimeq: "≄",
        nsmid: "∤",
        nspar: "∦",
        nsqsube: "⋢",
        nsqsupe: "⋣",
        nsub: "⊄",
        nsubE: "⫅̸",
        nsube: "⊈",
        nsubset: "⊂⃒",
        nsubseteq: "⊈",
        nsubseteqq: "⫅̸",
        nsucc: "⊁",
        nsucceq: "⪰̸",
        nsup: "⊅",
        nsupE: "⫆̸",
        nsupe: "⊉",
        nsupset: "⊃⃒",
        nsupseteq: "⊉",
        nsupseteqq: "⫆̸",
        ntgl: "≹",
        Ntilde: "Ñ",
        ntilde: "ñ",
        ntlg: "≸",
        ntriangleleft: "⋪",
        ntrianglelefteq: "⋬",
        ntriangleright: "⋫",
        ntrianglerighteq: "⋭",
        Nu: "Ν",
        nu: "ν",
        num: "#",
        numero: "№",
        numsp: " ",
        nvap: "≍⃒",
        nVDash: "⊯",
        nVdash: "⊮",
        nvDash: "⊭",
        nvdash: "⊬",
        nvge: "≥⃒",
        nvgt: ">⃒",
        nvHarr: "⤄",
        nvinfin: "⧞",
        nvlArr: "⤂",
        nvle: "≤⃒",
        nvlt: "<⃒",
        nvltrie: "⊴⃒",
        nvrArr: "⤃",
        nvrtrie: "⊵⃒",
        nvsim: "∼⃒",
        nwarhk: "⤣",
        nwArr: "⇖",
        nwarr: "↖",
        nwarrow: "↖",
        nwnear: "⤧",
        Oacute: "Ó",
        oacute: "ó",
        oast: "⊛",
        ocir: "⊚",
        Ocirc: "Ô",
        ocirc: "ô",
        Ocy: "О",
        ocy: "о",
        odash: "⊝",
        Odblac: "Ő",
        odblac: "ő",
        odiv: "⨸",
        odot: "⊙",
        odsold: "⦼",
        OElig: "Œ",
        oelig: "œ",
        ofcir: "⦿",
        Ofr: "𝔒",
        ofr: "𝔬",
        ogon: "˛",
        Ograve: "Ò",
        ograve: "ò",
        ogt: "⧁",
        ohbar: "⦵",
        ohm: "Ω",
        oint: "∮",
        olarr: "↺",
        olcir: "⦾",
        olcross: "⦻",
        oline: "‾",
        olt: "⧀",
        Omacr: "Ō",
        omacr: "ō",
        Omega: "Ω",
        omega: "ω",
        Omicron: "Ο",
        omicron: "ο",
        omid: "⦶",
        ominus: "⊖",
        Oopf: "𝕆",
        oopf: "𝕠",
        opar: "⦷",
        OpenCurlyDoubleQuote: "“",
        OpenCurlyQuote: "‘",
        operp: "⦹",
        oplus: "⊕",
        Or: "⩔",
        or: "∨",
        orarr: "↻",
        ord: "⩝",
        order: "ℴ",
        orderof: "ℴ",
        ordf: "ª",
        ordm: "º",
        origof: "⊶",
        oror: "⩖",
        orslope: "⩗",
        orv: "⩛",
        oS: "Ⓢ",
        Oscr: "𝒪",
        oscr: "ℴ",
        Oslash: "Ø",
        oslash: "ø",
        osol: "⊘",
        Otilde: "Õ",
        otilde: "õ",
        Otimes: "⨷",
        otimes: "⊗",
        otimesas: "⨶",
        Ouml: "Ö",
        ouml: "ö",
        ovbar: "⌽",
        OverBar: "‾",
        OverBrace: "⏞",
        OverBracket: "⎴",
        OverParenthesis: "⏜",
        par: "∥",
        para: "¶",
        parallel: "∥",
        parsim: "⫳",
        parsl: "⫽",
        part: "∂",
        PartialD: "∂",
        Pcy: "П",
        pcy: "п",
        percnt: "%",
        period: ".",
        permil: "‰",
        perp: "⊥",
        pertenk: "‱",
        Pfr: "𝔓",
        pfr: "𝔭",
        Phi: "Φ",
        phi: "φ",
        phiv: "ϕ",
        phmmat: "ℳ",
        phone: "☎",
        Pi: "Π",
        pi: "π",
        pitchfork: "⋔",
        piv: "ϖ",
        planck: "ℏ",
        planckh: "ℎ",
        plankv: "ℏ",
        plus: "+",
        plusacir: "⨣",
        plusb: "⊞",
        pluscir: "⨢",
        plusdo: "∔",
        plusdu: "⨥",
        pluse: "⩲",
        PlusMinus: "±",
        plusmn: "±",
        plussim: "⨦",
        plustwo: "⨧",
        pm: "±",
        Poincareplane: "ℌ",
        pointint: "⨕",
        Popf: "ℙ",
        popf: "𝕡",
        pound: "£",
        Pr: "⪻",
        pr: "≺",
        prap: "⪷",
        prcue: "≼",
        prE: "⪳",
        pre: "⪯",
        prec: "≺",
        precapprox: "⪷",
        preccurlyeq: "≼",
        Precedes: "≺",
        PrecedesEqual: "⪯",
        PrecedesSlantEqual: "≼",
        PrecedesTilde: "≾",
        preceq: "⪯",
        precnapprox: "⪹",
        precneqq: "⪵",
        precnsim: "⋨",
        precsim: "≾",
        Prime: "″",
        prime: "′",
        primes: "ℙ",
        prnap: "⪹",
        prnE: "⪵",
        prnsim: "⋨",
        prod: "∏",
        Product: "∏",
        profalar: "⌮",
        profline: "⌒",
        profsurf: "⌓",
        prop: "∝",
        Proportion: "∷",
        Proportional: "∝",
        propto: "∝",
        prsim: "≾",
        prurel: "⊰",
        Pscr: "𝒫",
        pscr: "𝓅",
        Psi: "Ψ",
        psi: "ψ",
        puncsp: " ",
        Qfr: "𝔔",
        qfr: "𝔮",
        qint: "⨌",
        Qopf: "ℚ",
        qopf: "𝕢",
        qprime: "⁗",
        Qscr: "𝒬",
        qscr: "𝓆",
        quaternions: "ℍ",
        quatint: "⨖",
        quest: "?",
        questeq: "≟",
        QUOT: '"',
        quot: '"',
        rAarr: "⇛",
        race: "∽̱",
        Racute: "Ŕ",
        racute: "ŕ",
        radic: "√",
        raemptyv: "⦳",
        Rang: "⟫",
        rang: "⟩",
        rangd: "⦒",
        range: "⦥",
        rangle: "⟩",
        raquo: "»",
        Rarr: "↠",
        rArr: "⇒",
        rarr: "→",
        rarrap: "⥵",
        rarrb: "⇥",
        rarrbfs: "⤠",
        rarrc: "⤳",
        rarrfs: "⤞",
        rarrhk: "↪",
        rarrlp: "↬",
        rarrpl: "⥅",
        rarrsim: "⥴",
        Rarrtl: "⤖",
        rarrtl: "↣",
        rarrw: "↝",
        rAtail: "⤜",
        ratail: "⤚",
        ratio: "∶",
        rationals: "ℚ",
        RBarr: "⤐",
        rBarr: "⤏",
        rbarr: "⤍",
        rbbrk: "❳",
        rbrace: "}",
        rbrack: "]",
        rbrke: "⦌",
        rbrksld: "⦎",
        rbrkslu: "⦐",
        Rcaron: "Ř",
        rcaron: "ř",
        Rcedil: "Ŗ",
        rcedil: "ŗ",
        rceil: "⌉",
        rcub: "}",
        Rcy: "Р",
        rcy: "р",
        rdca: "⤷",
        rdldhar: "⥩",
        rdquo: "”",
        rdquor: "”",
        rdsh: "↳",
        Re: "ℜ",
        real: "ℜ",
        realine: "ℛ",
        realpart: "ℜ",
        reals: "ℝ",
        rect: "▭",
        REG: "®",
        reg: "®",
        ReverseElement: "∋",
        ReverseEquilibrium: "⇋",
        ReverseUpEquilibrium: "⥯",
        rfisht: "⥽",
        rfloor: "⌋",
        Rfr: "ℜ",
        rfr: "𝔯",
        rHar: "⥤",
        rhard: "⇁",
        rharu: "⇀",
        rharul: "⥬",
        Rho: "Ρ",
        rho: "ρ",
        rhov: "ϱ",
        RightAngleBracket: "⟩",
        RightArrow: "→",
        Rightarrow: "⇒",
        rightarrow: "→",
        RightArrowBar: "⇥",
        RightArrowLeftArrow: "⇄",
        rightarrowtail: "↣",
        RightCeiling: "⌉",
        RightDoubleBracket: "⟧",
        RightDownTeeVector: "⥝",
        RightDownVector: "⇂",
        RightDownVectorBar: "⥕",
        RightFloor: "⌋",
        rightharpoondown: "⇁",
        rightharpoonup: "⇀",
        rightleftarrows: "⇄",
        rightleftharpoons: "⇌",
        rightrightarrows: "⇉",
        rightsquigarrow: "↝",
        RightTee: "⊢",
        RightTeeArrow: "↦",
        RightTeeVector: "⥛",
        rightthreetimes: "⋌",
        RightTriangle: "⊳",
        RightTriangleBar: "⧐",
        RightTriangleEqual: "⊵",
        RightUpDownVector: "⥏",
        RightUpTeeVector: "⥜",
        RightUpVector: "↾",
        RightUpVectorBar: "⥔",
        RightVector: "⇀",
        RightVectorBar: "⥓",
        ring: "˚",
        risingdotseq: "≓",
        rlarr: "⇄",
        rlhar: "⇌",
        rlm: "‏",
        rmoust: "⎱",
        rmoustache: "⎱",
        rnmid: "⫮",
        roang: "⟭",
        roarr: "⇾",
        robrk: "⟧",
        ropar: "⦆",
        Ropf: "ℝ",
        ropf: "𝕣",
        roplus: "⨮",
        rotimes: "⨵",
        RoundImplies: "⥰",
        rpar: ")",
        rpargt: "⦔",
        rppolint: "⨒",
        rrarr: "⇉",
        Rrightarrow: "⇛",
        rsaquo: "›",
        Rscr: "ℛ",
        rscr: "𝓇",
        Rsh: "↱",
        rsh: "↱",
        rsqb: "]",
        rsquo: "’",
        rsquor: "’",
        rthree: "⋌",
        rtimes: "⋊",
        rtri: "▹",
        rtrie: "⊵",
        rtrif: "▸",
        rtriltri: "⧎",
        RuleDelayed: "⧴",
        ruluhar: "⥨",
        rx: "℞",
        Sacute: "Ś",
        sacute: "ś",
        sbquo: "‚",
        Sc: "⪼",
        sc: "≻",
        scap: "⪸",
        Scaron: "Š",
        scaron: "š",
        sccue: "≽",
        scE: "⪴",
        sce: "⪰",
        Scedil: "Ş",
        scedil: "ş",
        Scirc: "Ŝ",
        scirc: "ŝ",
        scnap: "⪺",
        scnE: "⪶",
        scnsim: "⋩",
        scpolint: "⨓",
        scsim: "≿",
        Scy: "С",
        scy: "с",
        sdot: "⋅",
        sdotb: "⊡",
        sdote: "⩦",
        searhk: "⤥",
        seArr: "⇘",
        searr: "↘",
        searrow: "↘",
        sect: "§",
        semi: ";",
        seswar: "⤩",
        setminus: "∖",
        setmn: "∖",
        sext: "✶",
        Sfr: "𝔖",
        sfr: "𝔰",
        sfrown: "⌢",
        sharp: "♯",
        SHCHcy: "Щ",
        shchcy: "щ",
        SHcy: "Ш",
        shcy: "ш",
        ShortDownArrow: "↓",
        ShortLeftArrow: "←",
        shortmid: "∣",
        shortparallel: "∥",
        ShortRightArrow: "→",
        ShortUpArrow: "↑",
        shy: "­",
        Sigma: "Σ",
        sigma: "σ",
        sigmaf: "ς",
        sigmav: "ς",
        sim: "∼",
        simdot: "⩪",
        sime: "≃",
        simeq: "≃",
        simg: "⪞",
        simgE: "⪠",
        siml: "⪝",
        simlE: "⪟",
        simne: "≆",
        simplus: "⨤",
        simrarr: "⥲",
        slarr: "←",
        SmallCircle: "∘",
        smallsetminus: "∖",
        smashp: "⨳",
        smeparsl: "⧤",
        smid: "∣",
        smile: "⌣",
        smt: "⪪",
        smte: "⪬",
        smtes: "⪬︀",
        SOFTcy: "Ь",
        softcy: "ь",
        sol: "/",
        solb: "⧄",
        solbar: "⌿",
        Sopf: "𝕊",
        sopf: "𝕤",
        spades: "♠",
        spadesuit: "♠",
        spar: "∥",
        sqcap: "⊓",
        sqcaps: "⊓︀",
        sqcup: "⊔",
        sqcups: "⊔︀",
        Sqrt: "√",
        sqsub: "⊏",
        sqsube: "⊑",
        sqsubset: "⊏",
        sqsubseteq: "⊑",
        sqsup: "⊐",
        sqsupe: "⊒",
        sqsupset: "⊐",
        sqsupseteq: "⊒",
        squ: "□",
        Square: "□",
        square: "□",
        SquareIntersection: "⊓",
        SquareSubset: "⊏",
        SquareSubsetEqual: "⊑",
        SquareSuperset: "⊐",
        SquareSupersetEqual: "⊒",
        SquareUnion: "⊔",
        squarf: "▪",
        squf: "▪",
        srarr: "→",
        Sscr: "𝒮",
        sscr: "𝓈",
        ssetmn: "∖",
        ssmile: "⌣",
        sstarf: "⋆",
        Star: "⋆",
        star: "☆",
        starf: "★",
        straightepsilon: "ϵ",
        straightphi: "ϕ",
        strns: "¯",
        Sub: "⋐",
        sub: "⊂",
        subdot: "⪽",
        subE: "⫅",
        sube: "⊆",
        subedot: "⫃",
        submult: "⫁",
        subnE: "⫋",
        subne: "⊊",
        subplus: "⪿",
        subrarr: "⥹",
        Subset: "⋐",
        subset: "⊂",
        subseteq: "⊆",
        subseteqq: "⫅",
        SubsetEqual: "⊆",
        subsetneq: "⊊",
        subsetneqq: "⫋",
        subsim: "⫇",
        subsub: "⫕",
        subsup: "⫓",
        succ: "≻",
        succapprox: "⪸",
        succcurlyeq: "≽",
        Succeeds: "≻",
        SucceedsEqual: "⪰",
        SucceedsSlantEqual: "≽",
        SucceedsTilde: "≿",
        succeq: "⪰",
        succnapprox: "⪺",
        succneqq: "⪶",
        succnsim: "⋩",
        succsim: "≿",
        SuchThat: "∋",
        Sum: "∑",
        sum: "∑",
        sung: "♪",
        Sup: "⋑",
        sup: "⊃",
        sup1: "¹",
        sup2: "²",
        sup3: "³",
        supdot: "⪾",
        supdsub: "⫘",
        supE: "⫆",
        supe: "⊇",
        supedot: "⫄",
        Superset: "⊃",
        SupersetEqual: "⊇",
        suphsol: "⟉",
        suphsub: "⫗",
        suplarr: "⥻",
        supmult: "⫂",
        supnE: "⫌",
        supne: "⊋",
        supplus: "⫀",
        Supset: "⋑",
        supset: "⊃",
        supseteq: "⊇",
        supseteqq: "⫆",
        supsetneq: "⊋",
        supsetneqq: "⫌",
        supsim: "⫈",
        supsub: "⫔",
        supsup: "⫖",
        swarhk: "⤦",
        swArr: "⇙",
        swarr: "↙",
        swarrow: "↙",
        swnwar: "⤪",
        szlig: "ß",
        Tab: "\t",
        target: "⌖",
        Tau: "Τ",
        tau: "τ",
        tbrk: "⎴",
        Tcaron: "Ť",
        tcaron: "ť",
        Tcedil: "Ţ",
        tcedil: "ţ",
        Tcy: "Т",
        tcy: "т",
        tdot: "⃛",
        telrec: "⌕",
        Tfr: "𝔗",
        tfr: "𝔱",
        there4: "∴",
        Therefore: "∴",
        therefore: "∴",
        Theta: "Θ",
        theta: "θ",
        thetasym: "ϑ",
        thetav: "ϑ",
        thickapprox: "≈",
        thicksim: "∼",
        ThickSpace: "  ",
        thinsp: " ",
        ThinSpace: " ",
        thkap: "≈",
        thksim: "∼",
        THORN: "Þ",
        thorn: "þ",
        Tilde: "∼",
        tilde: "˜",
        TildeEqual: "≃",
        TildeFullEqual: "≅",
        TildeTilde: "≈",
        times: "×",
        timesb: "⊠",
        timesbar: "⨱",
        timesd: "⨰",
        tint: "∭",
        toea: "⤨",
        top: "⊤",
        topbot: "⌶",
        topcir: "⫱",
        Topf: "𝕋",
        topf: "𝕥",
        topfork: "⫚",
        tosa: "⤩",
        tprime: "‴",
        TRADE: "™",
        trade: "™",
        triangle: "▵",
        triangledown: "▿",
        triangleleft: "◃",
        trianglelefteq: "⊴",
        triangleq: "≜",
        triangleright: "▹",
        trianglerighteq: "⊵",
        tridot: "◬",
        trie: "≜",
        triminus: "⨺",
        TripleDot: "⃛",
        triplus: "⨹",
        trisb: "⧍",
        tritime: "⨻",
        trpezium: "⏢",
        Tscr: "𝒯",
        tscr: "𝓉",
        TScy: "Ц",
        tscy: "ц",
        TSHcy: "Ћ",
        tshcy: "ћ",
        Tstrok: "Ŧ",
        tstrok: "ŧ",
        twixt: "≬",
        twoheadleftarrow: "↞",
        twoheadrightarrow: "↠",
        Uacute: "Ú",
        uacute: "ú",
        Uarr: "↟",
        uArr: "⇑",
        uarr: "↑",
        Uarrocir: "⥉",
        Ubrcy: "Ў",
        ubrcy: "ў",
        Ubreve: "Ŭ",
        ubreve: "ŭ",
        Ucirc: "Û",
        ucirc: "û",
        Ucy: "У",
        ucy: "у",
        udarr: "⇅",
        Udblac: "Ű",
        udblac: "ű",
        udhar: "⥮",
        ufisht: "⥾",
        Ufr: "𝔘",
        ufr: "𝔲",
        Ugrave: "Ù",
        ugrave: "ù",
        uHar: "⥣",
        uharl: "↿",
        uharr: "↾",
        uhblk: "▀",
        ulcorn: "⌜",
        ulcorner: "⌜",
        ulcrop: "⌏",
        ultri: "◸",
        Umacr: "Ū",
        umacr: "ū",
        uml: "¨",
        UnderBar: "_",
        UnderBrace: "⏟",
        UnderBracket: "⎵",
        UnderParenthesis: "⏝",
        Union: "⋃",
        UnionPlus: "⊎",
        Uogon: "Ų",
        uogon: "ų",
        Uopf: "𝕌",
        uopf: "𝕦",
        UpArrow: "↑",
        Uparrow: "⇑",
        uparrow: "↑",
        UpArrowBar: "⤒",
        UpArrowDownArrow: "⇅",
        UpDownArrow: "↕",
        Updownarrow: "⇕",
        updownarrow: "↕",
        UpEquilibrium: "⥮",
        upharpoonleft: "↿",
        upharpoonright: "↾",
        uplus: "⊎",
        UpperLeftArrow: "↖",
        UpperRightArrow: "↗",
        Upsi: "ϒ",
        upsi: "υ",
        upsih: "ϒ",
        Upsilon: "Υ",
        upsilon: "υ",
        UpTee: "⊥",
        UpTeeArrow: "↥",
        upuparrows: "⇈",
        urcorn: "⌝",
        urcorner: "⌝",
        urcrop: "⌎",
        Uring: "Ů",
        uring: "ů",
        urtri: "◹",
        Uscr: "𝒰",
        uscr: "𝓊",
        utdot: "⋰",
        Utilde: "Ũ",
        utilde: "ũ",
        utri: "▵",
        utrif: "▴",
        uuarr: "⇈",
        Uuml: "Ü",
        uuml: "ü",
        uwangle: "⦧",
        vangrt: "⦜",
        varepsilon: "ϵ",
        varkappa: "ϰ",
        varnothing: "∅",
        varphi: "ϕ",
        varpi: "ϖ",
        varpropto: "∝",
        vArr: "⇕",
        varr: "↕",
        varrho: "ϱ",
        varsigma: "ς",
        varsubsetneq: "⊊︀",
        varsubsetneqq: "⫋︀",
        varsupsetneq: "⊋︀",
        varsupsetneqq: "⫌︀",
        vartheta: "ϑ",
        vartriangleleft: "⊲",
        vartriangleright: "⊳",
        Vbar: "⫫",
        vBar: "⫨",
        vBarv: "⫩",
        Vcy: "В",
        vcy: "в",
        VDash: "⊫",
        Vdash: "⊩",
        vDash: "⊨",
        vdash: "⊢",
        Vdashl: "⫦",
        Vee: "⋁",
        vee: "∨",
        veebar: "⊻",
        veeeq: "≚",
        vellip: "⋮",
        Verbar: "‖",
        verbar: "|",
        Vert: "‖",
        vert: "|",
        VerticalBar: "∣",
        VerticalLine: "|",
        VerticalSeparator: "❘",
        VerticalTilde: "≀",
        VeryThinSpace: " ",
        Vfr: "𝔙",
        vfr: "𝔳",
        vltri: "⊲",
        vnsub: "⊂⃒",
        vnsup: "⊃⃒",
        Vopf: "𝕍",
        vopf: "𝕧",
        vprop: "∝",
        vrtri: "⊳",
        Vscr: "𝒱",
        vscr: "𝓋",
        vsubnE: "⫋︀",
        vsubne: "⊊︀",
        vsupnE: "⫌︀",
        vsupne: "⊋︀",
        Vvdash: "⊪",
        vzigzag: "⦚",
        Wcirc: "Ŵ",
        wcirc: "ŵ",
        wedbar: "⩟",
        Wedge: "⋀",
        wedge: "∧",
        wedgeq: "≙",
        weierp: "℘",
        Wfr: "𝔚",
        wfr: "𝔴",
        Wopf: "𝕎",
        wopf: "𝕨",
        wp: "℘",
        wr: "≀",
        wreath: "≀",
        Wscr: "𝒲",
        wscr: "𝓌",
        xcap: "⋂",
        xcirc: "◯",
        xcup: "⋃",
        xdtri: "▽",
        Xfr: "𝔛",
        xfr: "𝔵",
        xhArr: "⟺",
        xharr: "⟷",
        Xi: "Ξ",
        xi: "ξ",
        xlArr: "⟸",
        xlarr: "⟵",
        xmap: "⟼",
        xnis: "⋻",
        xodot: "⨀",
        Xopf: "𝕏",
        xopf: "𝕩",
        xoplus: "⨁",
        xotime: "⨂",
        xrArr: "⟹",
        xrarr: "⟶",
        Xscr: "𝒳",
        xscr: "𝓍",
        xsqcup: "⨆",
        xuplus: "⨄",
        xutri: "△",
        xvee: "⋁",
        xwedge: "⋀",
        Yacute: "Ý",
        yacute: "ý",
        YAcy: "Я",
        yacy: "я",
        Ycirc: "Ŷ",
        ycirc: "ŷ",
        Ycy: "Ы",
        ycy: "ы",
        yen: "¥",
        Yfr: "𝔜",
        yfr: "𝔶",
        YIcy: "Ї",
        yicy: "ї",
        Yopf: "𝕐",
        yopf: "𝕪",
        Yscr: "𝒴",
        yscr: "𝓎",
        YUcy: "Ю",
        yucy: "ю",
        Yuml: "Ÿ",
        yuml: "ÿ",
        Zacute: "Ź",
        zacute: "ź",
        Zcaron: "Ž",
        zcaron: "ž",
        Zcy: "З",
        zcy: "з",
        Zdot: "Ż",
        zdot: "ż",
        zeetrf: "ℨ",
        ZeroWidthSpace: "​",
        Zeta: "Ζ",
        zeta: "ζ",
        Zfr: "ℨ",
        zfr: "𝔷",
        ZHcy: "Ж",
        zhcy: "ж",
        zigrarr: "⇝",
        Zopf: "ℤ",
        zopf: "𝕫",
        Zscr: "𝒵",
        zscr: "𝓏",
        zwj: "‍",
        zwnj: "‌"
      }), t.entityMap = t.HTML_ENTITIES
    }, function(e, t, n) {
      var r = n(1).NAMESPACE,
        o = /[A-Z_a-z\xC0-\xD6\xD8-\xF6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD]/,
        i = new RegExp("[\\-\\.0-9" + o.source.slice(1, -1) + "\\u00B7\\u0300-\\u036F\\u203F-\\u2040]"),
        a = new RegExp("^" + o.source + i.source + "*(?::" + o.source + i.source + "*)?$");

      function s(e, t) {
        this.message = e, this.locator = t, Error.captureStackTrace && Error.captureStackTrace(this, s)
      }

      function c() {}

      function l(e, t) {
        return t.lineNumber = e.lineNumber, t.columnNumber = e.columnNumber, t
      }

      function u(e, t, n, o, i, a) {
        function s(e, t, r) {
          n.attributeNames.hasOwnProperty(e) && a.fatalError("Attribute " + e + " redefined"), n.addValue(e, t.replace(/[\t\n\r]/g, " ").replace(/&#?\w+;/g, i), r)
        }
        for (var c, l = ++t, u = 0;;) {
          var p = e.charAt(l);
          switch (p) {
            case "=":
              if (1 === u) c = e.slice(t, l), u = 3;
              else {
                if (2 !== u) throw new Error("attribute equal must after attrName");
                u = 3
              }
              break;
            case "'":
            case '"':
              if (3 === u || 1 === u) {
                if (1 === u && (a.warning('attribute value must after "="'), c = e.slice(t, l)), t = l + 1, !((l = e.indexOf(p, t)) > 0)) throw new Error("attribute value no end '" + p + "' match");
                s(c, d = e.slice(t, l), t - 1), u = 5
              } else {
                if (4 != u) throw new Error('attribute value must after "="');
                s(c, d = e.slice(t, l), t), a.warning('attribute "' + c + '" missed start quot(' + p + ")!!"), t = l + 1, u = 5
              }
              break;
            case "/":
              switch (u) {
                case 0:
                  n.setTagName(e.slice(t, l));
                case 5:
                case 6:
                case 7:
                  u = 7, n.closed = !0;
                case 4:
                case 1:
                  break;
                case 2:
                  n.closed = !0;
                  break;
                default:
                  throw new Error("attribute invalid close char('/')")
              }
              break;
            case "":
              return a.error("unexpected end of input"), 0 == u && n.setTagName(e.slice(t, l)), l;
            case ">":
              switch (u) {
                case 0:
                  n.setTagName(e.slice(t, l));
                case 5:
                case 6:
                case 7:
                  break;
                case 4:
                case 1:
                  "/" === (d = e.slice(t, l)).slice(-1) && (n.closed = !0, d = d.slice(0, -1));
                case 2:
                  2 === u && (d = c), 4 == u ? (a.warning('attribute "' + d + '" missed quot(")!'), s(c, d, t)) : (r.isHTML(o[""]) && d.match(/^(?:disabled|checked|selected)$/i) || a.warning('attribute "' + d + '" missed value!! "' + d + '" instead!!'), s(d, d, t));
                  break;
                case 3:
                  throw new Error("attribute value missed!!")
              }
              return l;
            case "":
              p = " ";
            default:
              if (p <= " ") switch (u) {
                case 0:
                  n.setTagName(e.slice(t, l)), u = 6;
                  break;
                case 1:
                  c = e.slice(t, l), u = 2;
                  break;
                case 4:
                  var d = e.slice(t, l);
                  a.warning('attribute "' + d + '" missed quot(")!!'), s(c, d, t);
                case 5:
                  u = 6
              } else switch (u) {
                case 2:
                  n.tagName, r.isHTML(o[""]) && c.match(/^(?:disabled|checked|selected)$/i) || a.warning('attribute "' + c + '" missed value!! "' + c + '" instead2!!'), s(c, c, t), t = l, u = 1;
                  break;
                case 5:
                  a.warning('attribute space is required"' + c + '"!!');
                case 6:
                  u = 1, t = l;
                  break;
                case 3:
                  u = 4, t = l;
                  break;
                case 7:
                  throw new Error("elements closed character '/' and '>' must be connected to")
              }
          }
          l++
        }
      }

      function p(e, t, n) {
        for (var o = e.tagName, i = null, a = e.length; a--;) {
          var s = e[a],
            c = s.qName,
            l = s.value;
          if ((f = c.indexOf(":")) > 0) var u = s.prefix = c.slice(0, f),
            p = c.slice(f + 1),
            d = "xmlns" === u && p;
          else p = c, u = null, d = "xmlns" === c && "";
          s.localName = p, !1 !== d && (null == i && (i = {}, h(n, n = {})), n[d] = i[d] = l, s.uri = r.XMLNS, t.startPrefixMapping(d, l))
        }
        for (a = e.length; a--;)(u = (s = e[a]).prefix) && ("xml" === u && (s.uri = r.XML), "xmlns" !== u && (s.uri = n[u || ""]));
        var f;
        (f = o.indexOf(":")) > 0 ? (u = e.prefix = o.slice(0, f), p = e.localName = o.slice(f + 1)) : (u = null, p = e.localName = o);
        var m = e.uri = n[u || ""];
        if (t.startElement(m, p, o, e), !e.closed) return e.currentNSMap = n, e.localNSMap = i, !0;
        if (t.endElement(m, p, o), i)
          for (u in i) Object.prototype.hasOwnProperty.call(i, u) && t.endPrefixMapping(u)
      }

      function d(e, t, n, r, o) {
        if (/^(?:script|textarea)$/i.test(n)) {
          var i = e.indexOf("</" + n + ">", t),
            a = e.substring(t + 1, i);
          if (/[&<]/.test(a)) return /^script$/i.test(n) ? (o.characters(a, 0, a.length), i) : (a = a.replace(/&#?\w+;/g, r), o.characters(a, 0, a.length), i)
        }
        return t + 1
      }

      function f(e, t, n, r) {
        var o = r[n];
        return null == o && ((o = e.lastIndexOf("</" + n + ">")) < t && (o = e.lastIndexOf("</" + n)), r[n] = o), o < t
      }

      function h(e, t) {
        for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[n] = e[n])
      }

      function m(e, t, n, r) {
        if ("-" === e.charAt(t + 2)) return "-" === e.charAt(t + 3) ? (o = e.indexOf("--\x3e", t + 4)) > t ? (n.comment(e, t + 4, o - t - 4), o + 3) : (r.error("Unclosed comment"), -1) : -1;
        if ("CDATA[" == e.substr(t + 3, 6)) {
          var o = e.indexOf("]]>", t + 9);
          return n.startCDATA(), n.characters(e, t + 9, o - t - 9), n.endCDATA(), o + 3
        }
        var i = function(e, t) {
            var n, r = [],
              o = /'[^']+'|"[^"]+"|[^\s<>\/=]+=?|(\/?\s*>|<)/g;
            for (o.lastIndex = t, o.exec(e); n = o.exec(e);)
              if (r.push(n), n[1]) return r
          }(e, t),
          a = i.length;
        if (a > 1 && /!doctype/i.test(i[0][0])) {
          var s = i[1][0],
            c = !1,
            l = !1;
          a > 3 && (/^public$/i.test(i[2][0]) ? (c = i[3][0], l = a > 4 && i[4][0]) : /^system$/i.test(i[2][0]) && (l = i[3][0]));
          var u = i[a - 1];
          return n.startDTD(s, c, l), n.endDTD(), u.index + u[0].length
        }
        return -1
      }

      function g(e, t, n) {
        var r = e.indexOf("?>", t);
        if (r) {
          var o = e.substring(t, r).match(/^<\?(\S*)\s*([\s\S]*?)\s*$/);
          return o ? (o[0].length, n.processingInstruction(o[1], o[2]), r + 2) : -1
        }
        return -1
      }

      function v() {
        this.attributeNames = {}
      }
      s.prototype = new Error, s.prototype.name = s.name, c.prototype = {
        parse: function(e, t, n) {
          var o = this.domBuilder;
          o.startDocument(), h(t, t = {}),
            function(e, t, n, o, i) {
              function a(e) {
                var t = e.slice(1, -1);
                return Object.hasOwnProperty.call(n, t) ? n[t] : "#" === t.charAt(0) ? function(e) {
                  if (e > 65535) {
                    var t = 55296 + ((e -= 65536) >> 10),
                      n = 56320 + (1023 & e);
                    return String.fromCharCode(t, n)
                  }
                  return String.fromCharCode(e)
                }(parseInt(t.substr(1).replace("x", "0x"))) : (i.error("entity not found:" + e), e)
              }

              function c(t) {
                if (t > C) {
                  var n = e.substring(C, t).replace(/&#?\w+;/g, a);
                  k && h(C), o.characters(n, 0, t - C), C = t
                }
              }

              function h(t, n) {
                for (; t >= b && (n = x.exec(e));) y = n.index, b = y + n[0].length, k.lineNumber++;
                k.columnNumber = t - y + 1
              }
              for (var y = 0, b = 0, x = /.*(?:\r\n?|\n)|.*$/g, k = o.locator, _ = [{
                  currentNSMap: t
                }], w = {}, C = 0;;) {
                try {
                  var S = e.indexOf("<", C);
                  if (S < 0) {
                    if (!e.substr(C).match(/^\s*$/)) {
                      var E = o.doc,
                        A = E.createTextNode(e.substr(C));
                      E.appendChild(A), o.currentElement = A
                    }
                    return
                  }
                  switch (S > C && c(S), e.charAt(S + 1)) {
                    case "/":
                      var O = e.indexOf(">", S + 3),
                        T = e.substring(S + 2, O).replace(/[ \t\n\r]+$/g, ""),
                        R = _.pop();
                      O < 0 ? (T = e.substring(S + 2).replace(/[\s<].*/, ""), i.error("end tag name: " + T + " is not complete:" + R.tagName), O = S + 1 + T.length) : T.match(/\s</) && (T = T.replace(/[\s<].*/, ""), i.error("end tag name: " + T + " maybe not complete"), O = S + 1 + T.length);
                      var P = R.localNSMap,
                        I = R.tagName == T;
                      if (I || R.tagName && R.tagName.toLowerCase() == T.toLowerCase()) {
                        if (o.endElement(R.uri, R.localName, T), P)
                          for (var N in P) Object.prototype.hasOwnProperty.call(P, N) && o.endPrefixMapping(N);
                        I || i.fatalError("end tag name: " + T + " is not match the current start tagName:" + R.tagName)
                      } else _.push(R);
                      O++;
                      break;
                    case "?":
                      k && h(S), O = g(e, S, o);
                      break;
                    case "!":
                      k && h(S), O = m(e, S, o, i);
                      break;
                    default:
                      k && h(S);
                      var D = new v,
                        M = _[_.length - 1].currentNSMap,
                        $ = (O = u(e, S, D, M, a, i), D.length);
                      if (!D.closed && f(e, O, D.tagName, w) && (D.closed = !0, n.nbsp || i.warning("unclosed xml attribute")), k && $) {
                        for (var B = l(k, {}), j = 0; j < $; j++) {
                          var L = D[j];
                          h(L.offset), L.locator = l(k, {})
                        }
                        o.locator = B, p(D, o, M) && _.push(D), o.locator = k
                      } else p(D, o, M) && _.push(D);
                      r.isHTML(D.uri) && !D.closed ? O = d(e, O, D.tagName, a, o) : O++
                  }
                } catch (e) {
                  if (e instanceof s) throw e;
                  i.error("element parse error: " + e), O = -1
                }
                O > C ? C = O : c(Math.max(S, C) + 1)
              }
            }(e, t, n, o, this.errorHandler), o.endDocument()
        }
      }, v.prototype = {
        setTagName: function(e) {
          if (!a.test(e)) throw new Error("invalid tagName:" + e);
          this.tagName = e
        },
        addValue: function(e, t, n) {
          if (!a.test(e)) throw new Error("invalid attribute:" + e);
          this.attributeNames[e] = this.length, this[this.length++] = {
            qName: e,
            value: t,
            offset: n
          }
        },
        length: 0,
        getLocalName: function(e) {
          return this[e].localName
        },
        getLocator: function(e) {
          return this[e].locator
        },
        getQName: function(e) {
          return this[e].qName
        },
        getURI: function(e) {
          return this[e].uri
        },
        getValue: function(e) {
          return this[e].value
        }
      }, t.XMLReader = c, t.ParseError = s
    }, function(e, t) {
      function n(e) {
        return (n = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(e) {
          return typeof e
        } : function(e) {
          return e && "function" == typeof Symbol && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e
        })(e)
      }
      var r = "a-zA-Z_À-ÖØ-öø-ÿͰ-ͽͿ-῿‌-‍⁰-↏Ⰰ-⿿、-퟿豈-﷏ﷰ-�",
        o = new RegExp("^([^" + r + "])|^((x|X)(m|M)(l|L))|([^" + r + "-.0-9·̀-ͯ‿⁀])", "g"),
        i = /[^\x09\x0A\x0D\x20-\xFF\x85\xA0-\uD7FF\uE000-\uFDCF\uFDE0-\uFFFD]/gm,
        a = function(e) {
          var t = [];
          if (e instanceof Object)
            for (var n in e) e.hasOwnProperty(n) && t.push(n);
          return t
        },
        s = function(e, t) {
          var r = function(e, n, r, i, a) {
            var s = void 0 !== t.indent ? t.indent : "\t",
              c = t.prettyPrint ? "\n" + new Array(i).join(s) : "";
            t.removeIllegalNameCharacters && (e = e.replace(o, "_"));
            var l = [c, "<", e, r || ""];
            return n && n.length > 0 ? (l.push(">"), l.push(n), a && l.push(c), l.push("</"), l.push(e), l.push(">")) : l.push("/>"), l.join("")
          };
          return function e(o, s, c) {
            var l = n(o);
            switch ((Array.isArray ? Array.isArray(o) : o instanceof Array) ? l = "array" : o instanceof Date && (l = "date"), l) {
              case "array":
                var u = [];
                return o.map((function(t) {
                  u.push(e(t, 0, c + 1))
                })), t.prettyPrint && u.push("\n"), u.join("");
              case "date":
                return o.toJSON ? o.toJSON() : o + "";
              case "object":
                var p = [];
                for (var d in o)
                  if (o.hasOwnProperty(d))
                    if (o[d] instanceof Array)
                      for (var f in o[d]) o[d].hasOwnProperty(f) && p.push(r(d, e(o[d][f], 0, c + 1), null, c + 1, a(o[d][f]).length));
                    else p.push(r(d, e(o[d], 0, c + 1), null, c + 1));
                return t.prettyPrint && p.length > 0 && p.push("\n"), p.join("");
              case "function":
                return o();
              default:
                return t.escape ? ("" + o).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/'/g, "&apos;").replace(/"/g, "&quot;").replace(i, "") : "" + o
            }
          }(e, 0, 0)
        },
        c = function(e) {
          var t = ['<?xml version="1.0" encoding="UTF-8"'];
          return e && t.push(' standalone="yes"'), t.push("?>"), t.join("")
        };
      e.exports = function(e, t) {
        if (t || (t = {
            xmlHeader: {
              standalone: !0
            },
            prettyPrint: !0,
            indent: "  "
          }), "string" == typeof e) try {
          e = JSON.parse(e.toString())
        } catch (e) {
          return !1
        }
        var r = "",
          o = "";
        return t && ("object" == n(t) ? (t.xmlHeader && (r = c(!!t.xmlHeader.standalone)), void 0 !== t.docType && (o = "<!DOCTYPE " + t.docType + ">")) : r = c()), [r, (t = t || {}).prettyPrint && o ? "\n" : "", o, s(e, t)].join("").replace(/\n{2,}/g, "\n").replace(/\s+$/g, "")
      }
    }, function(e, t, n) {
      (function(e) {
        var n, r, o, i;

        function a(e) {
          return (a = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(e) {
            return typeof e
          } : function(e) {
            return e && "function" == typeof Symbol && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e
          })(e);
          /*! For license information please see beacon_mp.min.js.LICENSE.txt */
        }
        i = function() {
          return function(e) {
            var t = {};

            function n(r) {
              if (t[r]) return t[r].exports;
              var o = t[r] = {
                i: r,
                l: !1,
                exports: {}
              };
              return e[r].call(o.exports, o, o.exports, n), o.l = !0, o.exports
            }
            return n.m = e, n.c = t, n.d = function(e, t, r) {
              n.o(e, t) || Object.defineProperty(e, t, {
                enumerable: !0,
                get: r
              })
            }, n.r = function(e) {
              "undefined" != typeof Symbol && Symbol.toStringTag && Object.defineProperty(e, Symbol.toStringTag, {
                value: "Module"
              }), Object.defineProperty(e, "__esModule", {
                value: !0
              })
            }, n.t = function(e, t) {
              if (1 & t && (e = n(e)), 8 & t) return e;
              if (4 & t && "object" == a(e) && e && e.__esModule) return e;
              var r = Object.create(null);
              if (n.r(r), Object.defineProperty(r, "default", {
                  enumerable: !0,
                  value: e
                }), 2 & t && "string" != typeof e)
                for (var o in e) n.d(r, o, function(t) {
                  return e[t]
                }.bind(null, o));
              return r
            }, n.n = function(e) {
              var t = e && e.__esModule ? function() {
                return e.default
              } : function() {
                return e
              };
              return n.d(t, "a", t), t
            }, n.o = function(e, t) {
              return Object.prototype.hasOwnProperty.call(e, t)
            }, n.p = "", n(n.s = 6)
          }([function(e, t, n) {
            Object.defineProperty(t, "__esModule", {
              value: !0
            }), t.BEACON_ATTA_REQUEST_URL = t.BEACON_ATTA_TOKEN = t.BEACON_ATTA_ID = t.BEACON_CONFIG_HTTPS_URL = t.BEACON_CONFIG_REQUEST_TIME = t.BEACON_CONFIG = t.BEACON_SENDING_IDS_KEY = t.BEACON_NORMAL_LOG_ID_KEY = t.BEACON_DRIECT_LOG_ID_KEY = t.BEACON_LASE_REPORT_TIME_KEY = t.BEACON_DEVICE_ID_KEY = t.BEACON_STORE_PREFIX = t.BEACON_LOG_ID_KEY = t.BEACON_IS_REALTIME_KEY = t.BEACON_DELAY_DEFAULT = t.BEACON_HTTPS_URL = t.BEACON_HTTP_URL = void 0, t.BEACON_HTTP_URL = "http://oth.eve.mdt.qq.com:8080/analytics/v2_upload", t.BEACON_HTTPS_URL = "https://otheve.beacon.qq.com/analytics/v2_upload", t.BEACON_DELAY_DEFAULT = 3e3, t.BEACON_IS_REALTIME_KEY = "A99", t.BEACON_LOG_ID_KEY = "A100", t.BEACON_STORE_PREFIX = "__BEACON_", t.BEACON_DEVICE_ID_KEY = "__BEACON_deviceId", t.BEACON_LASE_REPORT_TIME_KEY = "last_report_time", t.BEACON_DRIECT_LOG_ID_KEY = "direct_log_id", t.BEACON_NORMAL_LOG_ID_KEY = "normal_log_id", t.BEACON_SENDING_IDS_KEY = "sending_event_ids", t.BEACON_CONFIG = "beacon_config", t.BEACON_CONFIG_REQUEST_TIME = "beacon_config_request_time", t.BEACON_CONFIG_HTTPS_URL = "https://oth.str.beacon.qq.com/trpc.beacon.configserver.BeaconConfigService/QueryConfig", t.BEACON_ATTA_ID = "00400014144", t.BEACON_ATTA_TOKEN = "6478159937", t.BEACON_ATTA_REQUEST_URL = "https://h.trace.qq.com/kv"
          }, function(e, t, n) {
            Object.defineProperty(t, "__esModule", {
              value: !0
            }), t.getEventId = t.replaceSymbol = t.replace = t.assert = void 0;
            var r = n(0),
              o = n(9);

            function i(e) {
              if ("string" != typeof e) return e;
              try {
                return e.replace(new RegExp("\\|", "g"), "%7C").replace(new RegExp("\\&", "g"), "%26").replace(new RegExp("\\=", "g"), "%3D").replace(new RegExp("\\+", "g"), "%2B")
              } catch (e) {
                return ""
              }
            }
            Object.defineProperty(t, "EventEmiter", {
              enumerable: !0,
              get: function() {
                return o.EventEmiter
              }
            }), t.assert = function(e, t) {
              if (!e) throw t instanceof Error ? t : new Error(t)
            }, t.replace = function(e, t) {
              for (var n = {}, r = 0, o = Object.keys(e); r < o.length; r++) {
                var a = o[r],
                  s = e[a];
                if ("string" == typeof s) n[i(a)] = i(s);
                else {
                  if (t) throw new Error("value mast be string  !!!!");
                  n[i(String(a))] = i(String(s))
                }
              }
              return n
            }, t.replaceSymbol = i, t.getEventId = function(e) {
              return String(e[r.BEACON_IS_REALTIME_KEY]) + String(e[r.BEACON_LOG_ID_KEY])
            }
          }, function(e, t, n) {
            Object.defineProperty(t, "__esModule", {
              value: !0
            }), t.createPipeline = void 0;
            var r = function() {};
            t.createPipeline = function(e) {
              if (!e || !e.reduce || !e.length) throw new TypeError("createPipeline 方法需要传入至少有一个 pipe 的数组");
              return 1 === e.length ? function(t, n) {
                e[0](t, n || r)
              } : e.reduce((function(e, t) {
                return function(n, o) {
                  return void 0 === o && (o = r), e(n, (function(e) {
                    return null == t ? void 0 : t(e, o)
                  }))
                }
              }))
            }
          }, function(e, t, n) {
            Object.defineProperty(t, "__esModule", {
              value: !0
            });
            var r = n(0),
              o = function() {
                function e(e, t, n, o) {
                  this.requestParams = {}, this.network = o, this.requestParams.attaid = r.BEACON_ATTA_ID, this.requestParams.token = r.BEACON_ATTA_TOKEN, this.requestParams.product_id = e.appkey, this.requestParams.platform = n, this.requestParams.uin = t.deviceId, this.requestParams.model = "", this.requestParams.os = n, this.requestParams.app_version = e.appVersion, this.requestParams.sdk_version = t.sdkVersion, this.requestParams.error_stack = ""
                }
                return e.prototype.reportError = function(e, t) {
                  this.requestParams._dc = Math.random(), this.requestParams.error_msg = t, this.requestParams.error_code = e, this.network.get(r.BEACON_ATTA_REQUEST_URL, {
                    params: this.requestParams
                  })
                }, e
              }();
            t.default = o
          }, function(e, t, n) {
            Object.defineProperty(t, "__esModule", {
              value: !0
            }), t.Config = void 0, t.Config = function() {}
          }, function(e, t, n) {
            Object.defineProperty(t, "__esModule", {
              value: !0
            });
            var r = n(0),
              o = function() {
                function e(e, t, n, o) {
                  this.strategy = {
                    isEventUpOnOff: !0,
                    httpsUploadUrl: r.BEACON_HTTPS_URL,
                    requestInterval: 30,
                    blacklist: [],
                    samplelist: []
                  }, this.realSample = {}, this.appkey = "", this.appkey = e.appkey, this.storage = n;
                  try {
                    var i = JSON.parse(this.storage.getItem(r.BEACON_CONFIG));
                    i && this.processData(i)
                  } catch (e) {}
                  this.needRequestConfig() && this.requestConfig(e.appVersion, t, o)
                }
                return e.prototype.requestConfig = function(e, t, n) {
                  var o = this;
                  this.storage.setItem(r.BEACON_CONFIG_REQUEST_TIME, Date.now().toString()), n.post(r.BEACON_CONFIG_HTTPS_URL, {
                    platformId: "undefined" == typeof wx ? "3" : "4",
                    mainAppKey: this.appkey,
                    appVersion: e,
                    sdkVersion: t.sdkVersion,
                    osVersion: t.userAgent,
                    model: "",
                    packageName: "",
                    params: {
                      A3: t.deviceId
                    }
                  }).then((function(e) {
                    if (0 == e.data.ret) try {
                      var t = JSON.parse(e.data.beaconConfig);
                      t && (o.processData(t), o.storage.setItem(r.BEACON_CONFIG, e.data.beaconConfig))
                    } catch (e) {} else o.processData(null), o.storage.setItem(r.BEACON_CONFIG, "")
                  })).catch((function(e) {}))
                }, e.prototype.processData = function(e) {
                  var t, n, r, o, i;
                  this.strategy.isEventUpOnOff = null !== (t = null == e ? void 0 : e.isEventUpOnOff) && void 0 !== t ? t : this.strategy.isEventUpOnOff, this.strategy.httpsUploadUrl = null !== (n = null == e ? void 0 : e.httpsUploadUrl) && void 0 !== n ? n : this.strategy.httpsUploadUrl, this.strategy.requestInterval = null !== (r = null == e ? void 0 : e.requestInterval) && void 0 !== r ? r : this.strategy.requestInterval, this.strategy.blacklist = null !== (o = null == e ? void 0 : e.blacklist) && void 0 !== o ? o : this.strategy.blacklist, this.strategy.samplelist = null !== (i = null == e ? void 0 : e.samplelist) && void 0 !== i ? i : this.strategy.samplelist;
                  for (var a = 0, s = this.strategy.samplelist; a < s.length; a++) {
                    var c = s[a].split(",");
                    2 == c.length && (this.realSample[c[0]] = c[1])
                  }
                }, e.prototype.needRequestConfig = function() {
                  var e = Number(this.storage.getItem(r.BEACON_CONFIG_REQUEST_TIME));
                  return Date.now() - e > 60 * this.strategy.requestInterval * 1e3
                }, e.prototype.getUploadUrl = function() {
                  return this.strategy.httpsUploadUrl + "?appkey=" + this.appkey
                }, e.prototype.isBlackEvent = function(e) {
                  return -1 != this.strategy.blacklist.indexOf(e)
                }, e.prototype.isEventUpOnOff = function() {
                  return this.strategy.isEventUpOnOff
                }, e.prototype.isSampleEvent = function(e) {
                  return !!Object.prototype.hasOwnProperty.call(this.realSample, e) && this.realSample[e] < Math.floor(Math.random() * Math.floor(1e4))
                }, e
              }();
            t.default = o
          }, function(e, t, n) {
            var r, o = this && this.__extends || (r = function(e, t) {
                return (r = Object.setPrototypeOf || {
                    __proto__: []
                  }
                  instanceof Array && function(e, t) {
                    e.__proto__ = t
                  } || function(e, t) {
                    for (var n in t) t.hasOwnProperty(n) && (e[n] = t[n])
                  })(e, t)
              }, function(e, t) {
                function n() {
                  this.constructor = e
                }
                r(e, t), e.prototype = null === t ? Object.create(t) : (n.prototype = t.prototype, new n)
              }),
              i = this && this.__assign || function() {
                return (i = Object.assign || function(e) {
                  for (var t, n = 1, r = arguments.length; n < r; n++)
                    for (var o in t = arguments[n]) Object.prototype.hasOwnProperty.call(t, o) && (e[o] = t[o]);
                  return e
                }).apply(this, arguments)
              },
              a = this && this.__importDefault || function(e) {
                return e && e.__esModule ? e : {
                  default: e
                }
              };
            Object.defineProperty(t, "__esModule", {
              value: !0
            }), t.WeappOpts = void 0;
            var s = a(n(7)),
              c = a(n(3)),
              l = n(0),
              u = n(1),
              p = n(4),
              d = a(n(5)),
              f = function(e) {
                function t() {
                  return null !== e && e.apply(this, arguments) || this
                }
                return o(t, e), t
              }(p.Config);
            t.WeappOpts = f;
            var h = wx || qq,
              m = function(e) {
                function t(t) {
                  var n = e.call(this, t) || this;
                  return n.send = function(e, t, r) {
                    if (!n.config.appkey) throw new Error("please call init before");
                    n.network.post(n.strategy.getUploadUrl(), e.data).then((function(r) {
                      100 == r.data.result ? n.delayTime = 1e3 * r.data.delayTime : n.delayTime = 0, t && t(e.data), n.cleanEvents(e.data.events)
                    })).catch((function(t) {
                      var o = e.data.events;
                      n.errorReport.reportError(t.code ? t.code.toString() : "600", t.message), r && r(e.data), n.concatEvents(o)
                    }))
                  }, n.network = new g, n.storage = new v(t.appkey), n.initCommonInfo(t, n), n.errorReport = new c.default(n.config, n.commonInfo, "weapp", n.network), n.strategy = new d.default(n.config, n.commonInfo, n.storage, n.network), n.storage.setItem(l.BEACON_SENDING_IDS_KEY, JSON.stringify([])), n.onDirectUserAction("rqd_weapp_init", {}), setTimeout((function() {
                    return n.lifeCycle.emit("init")
                  }), 0), n.initDelayTime = t.delay ? t.delay : 2e3, n.cycleSend(n.initDelayTime), n
                }
                return o(t, e), t.prototype.initCommonInfo = function(e, t) {
                  h.getNetworkType({
                    success: function(e) {
                      t.storage.setItem("nt", e.networkType)
                    }
                  }), this.commonInfo = {
                    deviceId: this.storage.createDeviceId(),
                    language: "",
                    query: "",
                    userAgent: "",
                    pixel: "",
                    channelID: e.channelID ? String(e.channelID) : "",
                    openid: e.openid ? String(e.openid) : "",
                    unid: e.unionid ? String(e.unionid) : "",
                    sdkVersion: "4.2.6-weapp"
                  }, this.config.appVersion = e.versionCode ? String(e.versionCode) : "", this.config.strictMode = e.strictMode
                }, t.prototype.cycleSend = function(e) {
                  var t = this;
                  setTimeout((function() {
                    t.realSend(t.getEvents()), t.cycleSend(0 == t.delayTime ? t.initDelayTime : t.delayTime)
                  }), e)
                }, t.prototype.onReport = function(e, t, n) {
                  var r = [],
                    o = "4.2.6-weapp_" + (n ? l.BEACON_DRIECT_LOG_ID_KEY : l.BEACON_NORMAL_LOG_ID_KEY),
                    a = Number(this.storage.getItem(o));
                  a = a || 1, t = i(i({}, t), {
                    A99: n ? "Y" : "N",
                    A100: String(a),
                    A72: this.commonInfo.sdkVersion
                  }), a++, this.storage.setItem(o, String(a)), r.push({
                    eventCode: e,
                    eventTime: Date.now().toString(),
                    mapValue: u.replace(t, this.config.strictMode)
                  }), n && 0 == this.delayTime ? this.realSend(r) : this.concatEvents(r)
                }, t.prototype.realSend = function(e) {
                  var t, n;
                  if (0 != e.length) {
                    var r = this.getSystemInfo(),
                      o = {
                        appVersion: this.config.appVersion ? u.replaceSymbol(this.config.appVersion) : "",
                        sdkVersion: "4.2.6-weapp",
                        sdkId: "weapp",
                        mainAppKey: this.config.appkey,
                        platformId: 4,
                        common: u.replace(i(i({}, this.additionalParams), {
                          env: "undefined" == typeof qq ? "wechat" : "qq",
                          A2: this.commonInfo.deviceId,
                          A8: String(this.commonInfo.openid),
                          A9: this.getSystemInfo().brand,
                          A10: encodeURIComponent(r.model),
                          A12: r.language,
                          A23: this.commonInfo.channelID,
                          A33: this.getNetworkType(),
                          A50: String(this.commonInfo.unid),
                          A95: r.version,
                          A102: null === (n = null === (t = getCurrentPages()) || void 0 === t ? void 0 : t.pop()) || void 0 === n ? void 0 : n.route,
                          A114: encodeURIComponent(r.system),
                          A115: encodeURIComponent(r.platform),
                          A116: r.windowWidth + "*" + r.windowHeight + "*" + r.pixelRatio,
                          A117: this.getUserInfo(),
                          A118: this.getLocation()
                        }), !1),
                        events: e
                      };
                    this._normalLogPipeline(o)
                  }
                }, t.prototype.setUserInfo = function(e) {
                  this.storage.setItem("ui", JSON.stringify(e.userInfo))
                }, t.prototype.setLocation = function(e) {
                  this.storage.setItem("lt", JSON.stringify(e))
                }, t.prototype.getSystemInfo = function() {
                  return h.getSystemInfoSync()
                }, t.prototype.getNetworkType = function() {
                  return this.storage.getItem("nt")
                }, t.prototype.getUserInfo = function() {
                  return this.storage.getItem("ui")
                }, t.prototype.getLocation = function() {
                  return this.storage.getItem("lt")
                }, t.prototype.concatEvents = function(e) {
                  var t = this.getLocalEvents();
                  t = t || {};
                  for (var n = 0, r = e; n < r.length; n++) {
                    var o = r[n],
                      i = u.getEventId(o.mapValue);
                    this.removeSendingId(i), t[i] = o
                  }
                  this.setLocalEvents(t)
                }, t.prototype.getEvents = function() {
                  var e = [],
                    t = [],
                    n = this.getLocalEvents();
                  if (!n) return e;
                  try {
                    t = JSON.parse(this.storage.getItem(l.BEACON_SENDING_IDS_KEY))
                  } catch (e) {}
                  for (var r = 0, o = Object.getOwnPropertyNames(n); r < o.length; r++) {
                    var i = o[r],
                      a = n[i]; - 1 == t.indexOf(i) && (e.push(a), t.push(i))
                  }
                  return this.storage.setItem(l.BEACON_SENDING_IDS_KEY, JSON.stringify(t)), e
                }, t.prototype.cleanEvents = function(e) {
                  for (var t = this.getLocalEvents(), n = 0, r = e; n < r.length; n++) {
                    var o = r[n],
                      i = u.getEventId(o.mapValue);
                    this.removeSendingId(i), delete t[i]
                  }
                  this.setLocalEvents(t)
                }, t.prototype.setLocalEvents = function(e) {
                  try {
                    this.storage.setItem("BEACON_EVENT", JSON.stringify(e))
                  } catch (e) {}
                }, t.prototype.getLocalEvents = function() {
                  try {
                    return JSON.parse(this.storage.getItem("BEACON_EVENT"))
                  } catch (e) {
                    return {}
                  }
                }, t
              }(s.default);
            t.default = m;
            var g = function() {
                function e() {}
                return e.prototype.get = function(e, t) {
                  return new Promise((function(n, r) {
                    h.request({
                      method: "GET",
                      data: null == t ? void 0 : t.params,
                      url: e,
                      success: function(e) {
                        n(e)
                      },
                      fail: function(e) {
                        r(e)
                      }
                    })
                  }))
                }, e.prototype.post = function(e, t, n) {
                  var r = this;
                  return new Promise((function(o, i) {
                    h.request({
                      method: "POST",
                      url: e,
                      data: t,
                      success: function(e) {
                        var t = {
                          data: e.data,
                          status: e.statusCode,
                          statusText: "",
                          headers: e.header,
                          config: n,
                          request: r
                        };
                        o(t)
                      },
                      fail: function(e) {
                        var t = {
                          message: e.errMsg,
                          code: "600",
                          request: r
                        };
                        i(t)
                      }
                    })
                  }))
                }, e
              }(),
              v = function() {
                function e(e) {
                  this.appkey = e
                }
                return e.prototype.getItem = function(e) {
                  try {
                    return h.getStorageSync(this.getStoreKey(e))
                  } catch (e) {
                    return ""
                  }
                }, e.prototype.removeItem = function(e) {
                  try {
                    h.removeStorageSync(this.getStoreKey(e))
                  } catch (e) {}
                }, e.prototype.setItem = function(e, t) {
                  try {
                    h.setStorageSync(this.getStoreKey(e), t)
                  } catch (e) {}
                }, e.prototype.createDeviceId = function() {
                  var e = h.getStorageSync("beacon_u");
                  return e && "" != e || (e = this.getRandom(36), h.setStorageSync("beacon_u", e)), e
                }, e.prototype.getRandom = function(e) {
                  return (1e6 * Date.now() + Math.floor(1e6 * Math.random())).toString(e) || ""
                }, e.prototype.getStoreKey = function(e) {
                  return "beaconV2__" + this.appkey + "_" + e
                }, e
              }()
          }, function(e, t, n) {
            var r = this && this.__createBinding || (Object.create ? function(e, t, n, r) {
                void 0 === r && (r = n), Object.defineProperty(e, r, {
                  enumerable: !0,
                  get: function() {
                    return t[n]
                  }
                })
              } : function(e, t, n, r) {
                void 0 === r && (r = n), e[r] = t[n]
              }),
              o = this && this.__exportStar || function(e, t) {
                for (var n in e) "default" === n || t.hasOwnProperty(n) || r(t, e, n)
              },
              i = this && this.__importDefault || function(e) {
                return e && e.__esModule ? e : {
                  default: e
                }
              };
            Object.defineProperty(t, "__esModule", {
              value: !0
            });
            var a = i(n(8));
            t.default = a.default, o(n(10), t), o(n(2), t), o(n(11), t), o(n(1), t)
          }, function(e, t, n) {
            var r = this && this.__assign || function() {
              return (r = Object.assign || function(e) {
                for (var t, n = 1, r = arguments.length; n < r; n++)
                  for (var o in t = arguments[n]) Object.prototype.hasOwnProperty.call(t, o) && (e[o] = t[o]);
                return e
              }).apply(this, arguments)
            };
            Object.defineProperty(t, "__esModule", {
              value: !0
            });
            var o = n(1),
              i = n(2),
              a = n(1),
              s = n(0),
              c = function() {
                function e(e) {
                  var t = this;
                  this.lifeCycle = new o.EventEmiter, this.uploadJobQueue = [], this.additionalParams = {}, this.delayTime = 0, this._normalLogPipeline = i.createPipeline([function(e) {
                    t.send({
                      url: t.strategy.getUploadUrl(),
                      data: e,
                      method: "post",
                      contentType: "application/json;charset=UTF-8"
                    }, (function() {
                      var n = t.config.onReportSuccess;
                      "function" == typeof n && n(JSON.stringify(e.events))
                    }), (function() {
                      var n = t.config.onReportFail;
                      "function" == typeof n && n(JSON.stringify(e.events))
                    }))
                  }]), a.assert(Boolean(e.appkey), "appkey must be initial"), this.config = r({}, e)
                }
                return e.prototype.onUserAction = function(e, t) {
                  this.preReport(e, t, !1)
                }, e.prototype.onDirectUserAction = function(e, t) {
                  this.preReport(e, t, !0)
                }, e.prototype.preReport = function(e, t, n) {
                  e ? this.strategy.isEventUpOnOff() && (this.strategy.isBlackEvent(e) || this.strategy.isSampleEvent(e) || this.onReport(e, t, n)) : this.errorReport.reportError("602", " no eventCode")
                }, e.prototype.addAdditionalParams = function(e) {
                  for (var t = 0, n = Object.keys(e); t < n.length; t++) {
                    var r = n[t];
                    this.additionalParams[r] = e[r]
                  }
                }, e.prototype.setChannelId = function(e) {
                  this.commonInfo.channelID = String(e)
                }, e.prototype.setOpenId = function(e) {
                  this.commonInfo.openid = String(e)
                }, e.prototype.setUnionid = function(e) {
                  this.commonInfo.unid = String(e)
                }, e.prototype.getDeviceId = function() {
                  return this.commonInfo.deviceId
                }, e.prototype.getCommonInfo = function() {
                  return this.commonInfo
                }, e.prototype.removeSendingId = function(e) {
                  var t = JSON.parse(this.storage.getItem(s.BEACON_SENDING_IDS_KEY)),
                    n = t.indexOf(e); - 1 != n && (t.splice(n, 1), this.storage.setItem(s.BEACON_SENDING_IDS_KEY, JSON.stringify(t)))
                }, e
              }();
            t.default = c
          }, function(e, t, n) {
            Object.defineProperty(t, "__esModule", {
              value: !0
            }), t.EventEmiter = void 0;
            var r = function() {
              function e() {
                var e = this;
                this.emit = function(t, n) {
                  if (e) {
                    var r, o = e.__EventsList[t];
                    if (null == o ? void 0 : o.length) {
                      o = o.slice();
                      for (var i = 0; i < o.length; i++) {
                        r = o[i];
                        try {
                          var a = r.callback.apply(e, [n]);
                          if (1 === r.type && e.remove(t, r.callback), !1 === a) break
                        } catch (e) {
                          throw e
                        }
                      }
                    }
                    return e
                  }
                }, this.__EventsList = {}
              }
              return e.prototype.indexOf = function(e, t) {
                for (var n = 0; n < e.length; n++)
                  if (e[n].callback === t) return n;
                return -1
              }, e.prototype.on = function(e, t, n) {
                if (void 0 === n && (n = 0), this) {
                  var r = this.__EventsList[e];
                  if (r || (r = this.__EventsList[e] = []), -1 === this.indexOf(r, t)) {
                    var o = {
                      name: e,
                      type: n || 0,
                      callback: t
                    };
                    return r.push(o), this
                  }
                  return this
                }
              }, e.prototype.one = function(e, t) {
                this.on(e, t, 1)
              }, e.prototype.remove = function(e, t) {
                if (this) {
                  var n = this.__EventsList[e];
                  if (!n) return null;
                  if (!t) {
                    try {
                      delete this.__EventsList[e]
                    } catch (e) {}
                    return null
                  }
                  if (n.length) {
                    var r = this.indexOf(n, t);
                    n.splice(r, 1)
                  }
                  return this
                }
              }, e
            }();
            t.EventEmiter = r
          }, function(e, t, n) {
            Object.defineProperty(t, "__esModule", {
              value: !0
            })
          }, function(e, t, n) {
            var r = this && this.__createBinding || (Object.create ? function(e, t, n, r) {
                void 0 === r && (r = n), Object.defineProperty(e, r, {
                  enumerable: !0,
                  get: function() {
                    return t[n]
                  }
                })
              } : function(e, t, n, r) {
                void 0 === r && (r = n), e[r] = t[n]
              }),
              o = this && this.__exportStar || function(e, t) {
                for (var n in e) "default" === n || t.hasOwnProperty(n) || r(t, e, n)
              };
            Object.defineProperty(t, "__esModule", {
              value: !0
            }), o(n(3), t), o(n(4), t), o(n(5), t)
          }]).default
        }, "object" == a(t) && "object" == a(e) ? e.exports = i() : (r = [], void 0 === (o = "function" == typeof(n = i) ? n.apply(t, r) : n) || (e.exports = o))
      }).call(this, n(2)(e))
    }, function(e, t, n) {
      var r = n(8),
        o = n(0),
        i = {};
      e.exports.transferToTaskMethod = function(e, t) {
        i[t] = e[t], e[t] = function(e, n) {
          e.SkipTask ? i[t].call(this, e, n) : this._addTask(t, e, n)
        }
      }, e.exports.init = function(e) {
        var t, n, a = [],
          s = {},
          c = 0,
          l = 0,
          u = function(e) {
            var t = {
              id: e.id,
              Bucket: e.Bucket,
              Region: e.Region,
              Key: e.Key,
              FilePath: e.FilePath,
              state: e.state,
              loaded: e.loaded,
              size: e.size,
              speed: e.speed,
              percent: e.percent,
              hashPercent: e.hashPercent,
              error: e.error
            };
            return e.FilePath && (t.FilePath = e.FilePath), t
          },
          p = (n = function() {
            t = 0, e.emit("task-list-update", {
              list: o.map(a, u)
            }), e.emit("list-update", {
              list: o.map(a, u)
            })
          }, function() {
            t || (t = setTimeout(n))
          }),
          d = function() {
            if (!(a.length <= e.options.UploadQueueSize)) {
              for (var t = 0; t < l && t < a.length && a.length > e.options.UploadQueueSize;) {
                var n = "waiting" === a[t].state || "checking" === a[t].state || "uploading" === a[t].state;
                a[t] && n ? t++ : (s[a[t].id] && delete s[a[t].id], a.splice(t, 1), l--)
              }
              p()
            }
          },
          f = function t() {
            if (!(c >= e.options.FileParallelLimit)) {
              for (; a[l] && "waiting" !== a[l].state;) l++;
              if (!(l >= a.length)) {
                var n = a[l];
                l++, c++, n.state = "checking", n.params.onTaskStart && n.params.onTaskStart(u(n)), !n.params.UploadData && (n.params.UploadData = {});
                var r = o.formatParams(n.api, n.params);
                i[n.api].call(e, r, (function(r, o) {
                  e._isRunningTask(n.id) && ("checking" !== n.state && "uploading" !== n.state || (n.state = r ? "error" : "success", r && (n.error = r), c--, p(), t(), n.callback && n.callback(r, o), "success" === n.state && (n.params && (delete n.params.UploadData, delete n.params.Body, delete n.params), delete n.callback)), d())
                })), p(), setTimeout(t)
              }
            }
          },
          h = function(t, n) {
            var o = s[t];
            if (o) {
              var i = o && "waiting" === o.state,
                a = o && ("checking" === o.state || "uploading" === o.state);
              if ("canceled" === n && "canceled" !== o.state || "paused" === n && i || "paused" === n && a) {
                if ("paused" === n && o.params.Body && "function" == typeof o.params.Body.pipe) return;
                o.state = n, e.emit("inner-kill-task", {
                  TaskId: t,
                  toState: n
                });
                try {
                  var l = o && o.params && o.params.UploadData.UploadId
                } catch (e) {}
                "canceled" === n && l && r.removeUsing(l), p(), a && (c--, f()), "canceled" === n && (o.params && (delete o.params.UploadData, delete o.params.Body, delete o.params), delete o.callback)
              }
              d()
            }
          };
        e._addTasks = function(t) {
          o.each(t, (function(t) {
            e._addTask(t.api, t.params, t.callback, !0)
          })), p()
        }, e._addTask = function(t, n, r, i) {
          var c = "postObject" === e.options.SimpleUploadMethod ? "postObject" : "putObject";
          "sliceUploadFile" !== t || o.canFileSlice() || (t = c), n = o.formatParams(t, n);
          var l = o.uuid();
          n.TaskId = l, n.onTaskReady && n.onTaskReady(l);
          var u = {
              params: n,
              callback: r,
              api: t,
              index: a.length,
              id: l,
              Bucket: n.Bucket,
              Region: n.Region,
              Key: n.Key,
              FilePath: n.FilePath || "",
              state: "waiting",
              loaded: 0,
              size: 0,
              speed: 0,
              percent: 0,
              hashPercent: 0,
              error: null
            },
            h = n.onHashProgress;
          n.onHashProgress = function(t) {
            e._isRunningTask(u.id) && (u.hashPercent = t.percent, h && h(t), p())
          };
          var m = n.onProgress;
          return n.onProgress = function(t) {
            e._isRunningTask(u.id) && ("checking" === u.state && (u.state = "uploading"), u.loaded = t.loaded, u.size = t.total, u.speed = t.speed, u.percent = t.percent, m && m(t), p())
          }, o.getFileSize(t, n, (function(e, t) {
            e ? r(e) : (s[l] = u, a.push(u), u.size = t, !i && p(), f(), d())
          })), l
        }, e._isRunningTask = function(e) {
          var t = s[e];
          return !(!t || "checking" !== t.state && "uploading" !== t.state)
        }, e.getTaskList = function() {
          return o.map(a, u)
        }, e.cancelTask = function(e) {
          h(e, "canceled")
        }, e.pauseTask = function(e) {
          h(e, "paused")
        }, e.restartTask = function(e) {
          var t = s[e];
          !t || "paused" !== t.state && "error" !== t.state || (t.state = "waiting", p(), l = Math.min(l, t.index), f())
        }, e.isUploadRunning = function() {
          return c || l < a.length
        }
      }
    }, function(e, t, n) {
      var r = n(25),
        o = (n(4), n(0)),
        i = n(26);

      function a(e) {
        var t = {
            GrantFullControl: [],
            GrantWrite: [],
            GrantRead: [],
            GrantReadAcp: [],
            GrantWriteAcp: [],
            ACL: ""
          },
          n = {
            FULL_CONTROL: "GrantFullControl",
            WRITE: "GrantWrite",
            READ: "GrantRead",
            READ_ACP: "GrantReadAcp",
            WRITE_ACP: "GrantWriteAcp"
          },
          r = (e && e.AccessControlList || {}).Grant;
        r && (r = o.isArray(r) ? r : [r]);
        var i = {
          READ: 0,
          WRITE: 0,
          FULL_CONTROL: 0
        };
        return r && r.length && o.each(r, (function(r) {
          "qcs::cam::anyone:anyone" === r.Grantee.ID || "http://cam.qcloud.com/groups/global/AllUsers" === r.Grantee.URI ? i[r.Permission] = 1 : r.Grantee.ID !== e.Owner.ID && t[n[r.Permission]].push('id="' + r.Grantee.ID + '"')
        })), i.FULL_CONTROL || i.WRITE && i.READ ? t.ACL = "public-read-write" : i.READ ? t.ACL = "public-read" : t.ACL = "private", o.each(n, (function(e) {
          t[e] = s(t[e].join(","))
        })), t
      }

      function s(e) {
        var t, n, r = e.split(","),
          o = {};
        for (t = 0; t < r.length;) o[n = r[t].trim()] ? r.splice(t, 1) : (o[n] = !0, r[t] = n, t++);
        return r.join(",")
      }

      function c(e) {
        var t = e.bucket,
          n = t.substr(0, t.lastIndexOf("-")),
          r = t.substr(t.lastIndexOf("-") + 1),
          i = e.domain,
          a = e.region,
          s = e.object;
        i || (i = ["cn-south", "cn-south-2", "cn-north", "cn-east", "cn-southwest", "sg"].indexOf(a) > -1 ? "{Region}.myqcloud.com" : "cos.{Region}.myqcloud.com", e.ForcePathStyle || (i = "{Bucket}." + i)), i = (i = i.replace(/\{\{AppId\}\}/gi, r).replace(/\{\{Bucket\}\}/gi, n).replace(/\{\{Region\}\}/gi, a).replace(/\{\{.*?\}\}/gi, "")).replace(/\{AppId\}/gi, r).replace(/\{BucketName\}/gi, n).replace(/\{Bucket\}/gi, t).replace(/\{Region\}/gi, a).replace(/\{.*?\}/gi, ""), /^[a-zA-Z]+:\/\//.test(i) || (i = "https://" + i), "/" === i.slice(-1) && (i = i.slice(0, -1));
        var c = i;
        return e.ForcePathStyle && (c += "/" + t), c += "/", s && (c += o.camSafeUrlEncode(s).replace(/%2F/g, "/")), e.isLocation && (c = c.replace(/^https?:\/\//, "")), c
      }
      var l = function(e) {
        if (!e.Bucket || !e.Region) return "";
        var t = void 0 === e.UseAccelerate ? this.options.UseAccelerate : e.UseAccelerate,
          n = (e.Url || c({
            ForcePathStyle: this.options.ForcePathStyle,
            protocol: this.options.Protocol,
            domain: this.options.Domain,
            bucket: e.Bucket,
            region: t ? "accelerate" : e.Region
          })).replace(/^https?:\/\/([^/]+)(\/.*)?$/, "$1");
        return new RegExp("^([a-z\\d-]+-\\d+\\.)?(cos|cosv6|ci|pic)\\.([a-z\\d-]+)\\.myqcloud\\.com$").test(n) ? n : ""
      };

      function u(e, t) {
        var n = o.clone(e.Headers),
          r = "";
        o.each(n, (function(e, t) {
          ("" === e || ["content-type", "cache-control"].indexOf(t.toLowerCase()) > -1) && delete n[t], "host" === t.toLowerCase() && (r = e)
        }));
        var i = !1 !== e.ForceSignHost;
        !r && e.SignHost && i && (n.Host = e.SignHost);
        var a = !1,
          s = function(e, n) {
            a || (a = !0, n && n.XCosSecurityToken && !n.SecurityToken && ((n = o.clone(n)).SecurityToken = n.XCosSecurityToken, delete n.XCosSecurityToken), t && t(e, n))
          },
          c = this,
          l = e.Bucket || "",
          u = e.Region || "",
          p = "name/cos:PostObject" !== e.Action && e.Key ? e.Key : "";
        c.options.ForcePathStyle && l && (p = l + "/" + p);
        var d = "/" + p,
          f = {},
          h = e.Scope;
        if (!h) {
          var m = e.Action || "",
            g = e.ResourceKey || e.Key || "";
          h = e.Scope || [{
            action: m,
            bucket: l,
            region: u,
            prefix: g
          }]
        }
        var v = o.md5(JSON.stringify(h));
        c._StsCache = c._StsCache || [],
          function() {
            var e, t;
            for (e = c._StsCache.length - 1; e >= 0; e--) {
              t = c._StsCache[e];
              var n = Math.round(o.getSkewTime(c.options.SystemClockOffset) / 1e3) + 30;
              if (t.StartTime && n < t.StartTime || n >= t.ExpiredTime) c._StsCache.splice(e, 1);
              else if (!t.ScopeLimit || t.ScopeLimit && t.ScopeKey === v) {
                f = t;
                break
              }
            }
          }();
        var y, b = function() {
            var t = "";
            f.StartTime && e.Expires ? t = f.StartTime + ";" + (f.StartTime + 1 * e.Expires) : f.StartTime && f.ExpiredTime && (t = f.StartTime + ";" + f.ExpiredTime);
            var r = {
              Authorization: o.getAuth({
                SecretId: f.TmpSecretId,
                SecretKey: f.TmpSecretKey,
                Method: e.Method,
                Pathname: d,
                Query: e.Query,
                Headers: n,
                Expires: e.Expires,
                SystemClockOffset: c.options.SystemClockOffset,
                KeyTime: t,
                ForceSignHost: i
              }),
              SecurityToken: f.SecurityToken || f.XCosSecurityToken || "",
              Token: f.Token || "",
              ClientIP: f.ClientIP || "",
              ClientUA: f.ClientUA || ""
            };
            s(null, r)
          },
          x = function(e) {
            if (e.Authorization) {
              var t = !1,
                n = e.Authorization;
              if (n)
                if (n.indexOf(" ") > -1) t = !1;
                else if (n.indexOf("q-sign-algorithm=") > -1 && n.indexOf("q-ak=") > -1 && n.indexOf("q-sign-time=") > -1 && n.indexOf("q-key-time=") > -1 && n.indexOf("q-url-param-list=") > -1) t = !0;
              else try {
                (n = atob(n)).indexOf("a=") > -1 && n.indexOf("k=") > -1 && n.indexOf("t=") > -1 && n.indexOf("r=") > -1 && n.indexOf("b=") > -1 && (t = !0)
              } catch (e) {}
              if (!t) return o.error(new Error("getAuthorization callback params format error"))
            } else {
              if (!e.TmpSecretId) return o.error(new Error('getAuthorization callback params missing "TmpSecretId"'));
              if (!e.TmpSecretKey) return o.error(new Error('getAuthorization callback params missing "TmpSecretKey"'));
              if (!e.SecurityToken && !e.XCosSecurityToken) return o.error(new Error('getAuthorization callback params missing "SecurityToken"'));
              if (!e.ExpiredTime) return o.error(new Error('getAuthorization callback params missing "ExpiredTime"'));
              if (e.ExpiredTime && 10 !== e.ExpiredTime.toString().length) return o.error(new Error('getAuthorization callback params "ExpiredTime" should be 10 digits'));
              if (e.StartTime && 10 !== e.StartTime.toString().length) return o.error(new Error('getAuthorization callback params "StartTime" should be 10 StartTime'))
            }
            return !1
          };
        if (f.ExpiredTime && f.ExpiredTime - o.getSkewTime(c.options.SystemClockOffset) / 1e3 > 60) b();
        else if (c.options.getAuthorization) c.options.getAuthorization.call(c, {
          Bucket: l,
          Region: u,
          Method: e.Method,
          Key: p,
          Pathname: d,
          Query: e.Query,
          Headers: n,
          Scope: h,
          SystemClockOffset: c.options.SystemClockOffset,
          ForceSignHost: i
        }, (function(e) {
          "string" == typeof e && (e = {
            Authorization: e
          });
          var t = x(e);
          if (t) return s(t);
          e.Authorization ? s(null, e) : ((f = e || {}).Scope = h, f.ScopeKey = v, c._StsCache.push(f), b())
        }));
        else {
          if (!c.options.getSTS) return y = {
            Authorization: o.getAuth({
              SecretId: e.SecretId || c.options.SecretId,
              SecretKey: e.SecretKey || c.options.SecretKey,
              Method: e.Method,
              Pathname: d,
              Query: e.Query,
              Headers: n,
              Expires: e.Expires,
              SystemClockOffset: c.options.SystemClockOffset,
              ForceSignHost: i
            }),
            SecurityToken: c.options.SecurityToken || c.options.XCosSecurityToken
          }, s(null, y), y;
          c.options.getSTS.call(c, {
            Bucket: l,
            Region: u
          }, (function(e) {
            (f = e || {}).Scope = h, f.ScopeKey = v, f.TmpSecretId || (f.TmpSecretId = f.SecretId), f.TmpSecretKey || (f.TmpSecretKey = f.SecretKey);
            var t = x(f);
            if (t) return s(t);
            c._StsCache.push(f), b()
          }))
        }
        return ""
      }

      function p(e) {
        var t = !1,
          n = !1,
          r = e.headers && (e.headers.date || e.headers.Date) || e.error && e.error.ServerTime;
        try {
          var i = e.error.Code,
            a = e.error.Message;
          ("RequestTimeTooSkewed" === i || "AccessDenied" === i && "Request has expired" === a) && (n = !0)
        } catch (e) {}
        if (e)
          if (n && r) {
            var s = Date.parse(r);
            this.options.CorrectClockSkew && Math.abs(o.getSkewTime(this.options.SystemClockOffset) - s) >= 3e4 && (this.options.SystemClockOffset = s - Date.now(), t = !0)
          } else 5 === Math.floor(e.statusCode / 100) && (t = !0);
        return t
      }

      function d(e, t) {
        var n = this;
        !e.headers && (e.headers = {}), !e.qs && (e.qs = {}), e.VersionId && (e.qs.versionId = e.VersionId), e.qs = o.clearKey(e.qs), e.headers && (e.headers = o.clearKey(e.headers)), e.qs && (e.qs = o.clearKey(e.qs));
        var r = o.clone(e.qs);
        e.action && (r[e.action] = "");
        var i = e.url || e.Url,
          a = e.SignHost || l.call(this, {
            Bucket: e.Bucket,
            Region: e.Region,
            Url: i
          }),
          s = e.tracker;
        ! function o(i) {
          var c = n.options.SystemClockOffset;
          s && s.setParams({
            signStartTime: (new Date).getTime(),
            retryTimes: i - 1
          }), u.call(n, {
            Bucket: e.Bucket || "",
            Region: e.Region || "",
            Method: e.method,
            Key: e.Key,
            Query: r,
            Headers: e.headers,
            SignHost: a,
            Action: e.Action,
            ResourceKey: e.ResourceKey,
            Scope: e.Scope,
            ForceSignHost: n.options.ForceSignHost
          }, (function(r, a) {
            r ? t(r) : (s && s.setParams({
              signEndTime: (new Date).getTime(),
              httpStartTime: (new Date).getTime()
            }), e.AuthData = a, f.call(n, e, (function(r, a) {
              s && s.setParams({
                httpEndTime: (new Date).getTime()
              }), r && i < 2 && (c !== n.options.SystemClockOffset || p.call(n, r)) ? (e.headers && (delete e.headers.Authorization, delete e.headers.token, delete e.headers.clientIP, delete e.headers.clientUA, e.headers["x-cos-security-token"] && delete e.headers["x-cos-security-token"], e.headers["x-ci-security-token"] && delete e.headers["x-ci-security-token"]), o(i + 1)) : t(r, a)
            })))
          }))
        }(1)
      }

      function f(e, t) {
        var n = this,
          i = e.TaskId;
        if (!i || n._isRunningTask(i)) {
          var a = e.Bucket,
            s = e.Region,
            l = e.Key,
            u = e.method || "GET",
            p = e.url || e.Url,
            d = e.body,
            f = e.json,
            h = e.rawBody,
            m = n.options.HttpDNSServiceId;
          n.options.UseAccelerate && (s = "accelerate"), p = p || c({
            ForcePathStyle: n.options.ForcePathStyle,
            protocol: n.options.Protocol,
            domain: n.options.Domain,
            bucket: a,
            region: s,
            object: l
          }), e.action && (p = p + "?" + e.action), e.qsStr && (p = p.indexOf("?") > -1 ? p + "&" + e.qsStr : p + "?" + e.qsStr);
          var g = {
              method: u,
              url: p,
              headers: e.headers,
              qs: e.qs,
              filePath: e.filePath,
              body: d,
              json: f,
              httpDNSServiceId: m
            },
            v = "x-cos-security-token";
          o.isCIHost(p) && (v = "x-ci-security-token"), g.headers.Authorization = e.AuthData.Authorization, e.AuthData.Token && (g.headers.token = e.AuthData.Token), e.AuthData.ClientIP && (g.headers.clientIP = e.AuthData.ClientIP), e.AuthData.ClientUA && (g.headers.clientUA = e.AuthData.ClientUA), e.AuthData.SecurityToken && (g.headers[v] = e.AuthData.SecurityToken), g.headers && (g.headers = o.clearKey(g.headers)), g = o.clearKey(g), e.onProgress && "function" == typeof e.onProgress && (g.onProgress = function(t) {
            if (!i || n._isRunningTask(i)) {
              var r = t ? t.loaded : 0;
              e.onProgress({
                loaded: r,
                total: t.total
              })
            }
          }), this.options.Timeout && (g.timeout = this.options.Timeout), n.options.ForcePathStyle && (g.pathStyle = n.options.ForcePathStyle), n.emit("before-send", g);
          var y = g.url.includes("accelerate."),
            b = g.qs ? Object.keys(g.qs).map((function(e) {
              return "".concat(e, "=").concat(g.qs[e])
            })).join("&") : "",
            x = b ? g.url + "?" + b : g.url;
          e.tracker && e.tracker.setParams({
            reqUrl: x,
            accelerate: y ? "Y" : "N"
          }), e.tracker && e.tracker.parent && e.tracker.parent.setParams({
            reqUrl: x,
            accelerate: y ? "Y" : "N"
          });
          var k = r(g, (function(e, r, a) {
              if ("abort" !== e) {
                var s, c = function(e, a) {
                  if (i && n.off("inner-kill-task", _), !s) {
                    s = !0;
                    var c = {};
                    r && r.statusCode && (c.statusCode = r.statusCode), r && r.headers && (c.headers = r.headers), e ? (e = o.extend(e || {}, c), t(e, null)) : (a = o.extend(a || {}, c), t(null, a)), k = null
                  }
                };
                if (e) c({
                  error: e
                });
                else {
                  var l;
                  if (h)(l = {}).body = a;
                  else try {
                    l = a && a.indexOf("<") > -1 && a.indexOf(">") > -1 && o.xml2json(a) || {}
                  } catch (e) {
                    l = a || {}
                  }
                  var u = r.statusCode;
                  2 === Math.floor(u / 100) ? l.Error ? c({
                    error: l.Error
                  }) : c(null, l) : c({
                    error: l.Error || l
                  })
                }
              }
            })),
            _ = function e(t) {
              t.TaskId === i && (k && k.abort && k.abort(), n.off("inner-kill-task", e))
            };
          i && n.on("inner-kill-task", _)
        }
      }
      var h = {
        getService: function(e, t) {
          "function" == typeof e && (t = e, e = {});
          var n = "https:",
            r = this.options.ServiceDomain,
            i = e.Region;
          r ? (r = r.replace(/\{\{Region\}\}/gi, i || "").replace(/\{\{.*?\}\}/gi, ""), /^[a-zA-Z]+:\/\//.test(r) || (r = n + "//" + r), "/" === r.slice(-1) && (r = r.slice(0, -1))) : r = i ? n + "//cos." + i + ".myqcloud.com" : n + "//service.cos.myqcloud.com", r.replace(/^https?:\/\/([^/]+)(\/.*)?$/, "$1"), d.call(this, {
            Action: "name/cos:GetService",
            url: r,
            method: "GET",
            headers: e.Headers
          }, (function(e, n) {
            if (e) return t(e);
            var r = n && n.ListAllMyBucketsResult && n.ListAllMyBucketsResult.Buckets && n.ListAllMyBucketsResult.Buckets.Bucket || [];
            r = o.isArray(r) ? r : [r];
            var i = n && n.ListAllMyBucketsResult && n.ListAllMyBucketsResult.Owner || {};
            t(null, {
              Buckets: r,
              Owner: i,
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        putBucket: function(e, t) {
          var n = this,
            r = "";
          if (e.BucketAZConfig) {
            var i = {
              BucketAZConfig: e.BucketAZConfig
            };
            r = o.json2xml({
              CreateBucketConfiguration: i
            })
          }
          d.call(this, {
            Action: "name/cos:PutBucket",
            method: "PUT",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            body: r
          }, (function(r, o) {
            if (r) return t(r);
            var i = c({
              protocol: n.options.Protocol,
              domain: n.options.Domain,
              bucket: e.Bucket,
              region: e.Region,
              isLocation: !0
            });
            t(null, {
              Location: i,
              statusCode: o.statusCode,
              headers: o.headers
            })
          }))
        },
        headBucket: function(e, t) {
          d.call(this, {
            Action: "name/cos:HeadBucket",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            method: "HEAD"
          }, (function(e, n) {
            t(e, n)
          }))
        },
        getBucket: function(e, t) {
          var n = {};
          n.prefix = e.Prefix || "", n.delimiter = e.Delimiter, n.marker = e.Marker, n["max-keys"] = e.MaxKeys, n["encoding-type"] = e.EncodingType, d.call(this, {
            Action: "name/cos:GetBucket",
            ResourceKey: n.prefix,
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            qs: n
          }, (function(e, n) {
            if (e) return t(e);
            var r = n.ListBucketResult || {},
              i = r.Contents || [],
              a = r.CommonPrefixes || [];
            i = o.isArray(i) ? i : [i], a = o.isArray(a) ? a : [a];
            var s = o.clone(r);
            o.extend(s, {
              Contents: i,
              CommonPrefixes: a,
              statusCode: n.statusCode,
              headers: n.headers
            }), t(null, s)
          }))
        },
        deleteBucket: function(e, t) {
          d.call(this, {
            Action: "name/cos:DeleteBucket",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            method: "DELETE"
          }, (function(e, n) {
            return e && 204 === e.statusCode ? t(null, {
              statusCode: e.statusCode
            }) : e ? t(e) : void t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        putBucketAcl: function(e, t) {
          var n = e.Headers,
            r = "";
          if (e.AccessControlPolicy) {
            var i = o.clone(e.AccessControlPolicy || {}),
              a = i.Grants || i.Grant;
            a = o.isArray(a) ? a : [a], delete i.Grant, delete i.Grants, i.AccessControlList = {
              Grant: a
            }, r = o.json2xml({
              AccessControlPolicy: i
            }), n["Content-Type"] = "application/xml", n["Content-MD5"] = o.binaryBase64(o.md5(r))
          }
          o.each(n, (function(e, t) {
            0 === t.indexOf("x-cos-grant-") && (n[t] = s(n[t]))
          })), d.call(this, {
            Action: "name/cos:PutBucketACL",
            method: "PUT",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: n,
            action: "acl",
            body: r
          }, (function(e, n) {
            if (e) return t(e);
            t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        getBucketAcl: function(e, t) {
          d.call(this, {
            Action: "name/cos:GetBucketACL",
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "acl"
          }, (function(e, n) {
            if (e) return t(e);
            var r = n.AccessControlPolicy || {},
              i = r.Owner || {},
              s = r.AccessControlList.Grant || [];
            s = o.isArray(s) ? s : [s];
            var c = a(r);
            n.headers && n.headers["x-cos-acl"] && (c.ACL = n.headers["x-cos-acl"]), c = o.extend(c, {
              Owner: i,
              Grants: s,
              statusCode: n.statusCode,
              headers: n.headers
            }), t(null, c)
          }))
        },
        putBucketCors: function(e, t) {
          var n = (e.CORSConfiguration || {}).CORSRules || e.CORSRules || [];
          n = o.clone(o.isArray(n) ? n : [n]), o.each(n, (function(e) {
            o.each(["AllowedOrigin", "AllowedHeader", "AllowedMethod", "ExposeHeader"], (function(t) {
              var n = t + "s",
                r = e[n] || e[t] || [];
              delete e[n], e[t] = o.isArray(r) ? r : [r]
            }))
          }));
          var r = {
            CORSRule: n
          };
          e.ResponseVary && (r.ResponseVary = e.ResponseVary);
          var i = o.json2xml({
              CORSConfiguration: r
            }),
            a = e.Headers;
          a["Content-Type"] = "application/xml", a["Content-MD5"] = o.binaryBase64(o.md5(i)), d.call(this, {
            Action: "name/cos:PutBucketCORS",
            method: "PUT",
            Bucket: e.Bucket,
            Region: e.Region,
            body: i,
            action: "cors",
            headers: a
          }, (function(e, n) {
            if (e) return t(e);
            t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        getBucketCors: function(e, t) {
          d.call(this, {
            Action: "name/cos:GetBucketCORS",
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "cors"
          }, (function(e, n) {
            if (e)
              if (404 === e.statusCode && e.error && "NoSuchCORSConfiguration" === e.error.Code) {
                var r = {
                  CORSRules: [],
                  statusCode: e.statusCode
                };
                e.headers && (r.headers = e.headers), t(null, r)
              } else t(e);
            else {
              var i = n.CORSConfiguration || {},
                a = i.CORSRules || i.CORSRule || [];
              a = o.clone(o.isArray(a) ? a : [a]);
              var s = i.ResponseVary;
              o.each(a, (function(e) {
                o.each(["AllowedOrigin", "AllowedHeader", "AllowedMethod", "ExposeHeader"], (function(t) {
                  var n = t + "s",
                    r = e[n] || e[t] || [];
                  delete e[t], e[n] = o.isArray(r) ? r : [r]
                }))
              })), t(null, {
                CORSRules: a,
                ResponseVary: s,
                statusCode: n.statusCode,
                headers: n.headers
              })
            }
          }))
        },
        deleteBucketCors: function(e, t) {
          d.call(this, {
            Action: "name/cos:DeleteBucketCORS",
            method: "DELETE",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "cors"
          }, (function(e, n) {
            return e && 204 === e.statusCode ? t(null, {
              statusCode: e.statusCode
            }) : e ? t(e) : void t(null, {
              statusCode: n.statusCode || e.statusCode,
              headers: n.headers
            })
          }))
        },
        getBucketLocation: function(e, t) {
          d.call(this, {
            Action: "name/cos:GetBucketLocation",
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "location"
          }, (function(e, n) {
            if (e) return t(e);
            t(null, n)
          }))
        },
        getBucketPolicy: function(e, t) {
          d.call(this, {
            Action: "name/cos:GetBucketPolicy",
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "policy",
            rawBody: !0
          }, (function(e, n) {
            if (e) return e.statusCode && 403 === e.statusCode ? t({
              ErrorStatus: "Access Denied"
            }) : e.statusCode && 405 === e.statusCode ? t({
              ErrorStatus: "Method Not Allowed"
            }) : e.statusCode && 404 === e.statusCode ? t({
              ErrorStatus: "Policy Not Found"
            }) : t(e);
            var r = {};
            try {
              r = JSON.parse(n.body)
            } catch (e) {}
            t(null, {
              Policy: r,
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        putBucketPolicy: function(e, t) {
          var n = e.Policy,
            r = n;
          try {
            "string" == typeof n ? n = JSON.parse(r) : r = JSON.stringify(n)
          } catch (e) {
            t({
              error: "Policy format error"
            })
          }
          var i = e.Headers;
          i["Content-Type"] = "application/json", i["Content-MD5"] = o.binaryBase64(o.md5(r)), d.call(this, {
            Action: "name/cos:PutBucketPolicy",
            method: "PUT",
            Bucket: e.Bucket,
            Region: e.Region,
            action: "policy",
            body: r,
            headers: i,
            json: !0
          }, (function(e, n) {
            return e && 204 === e.statusCode ? t(null, {
              statusCode: e.statusCode
            }) : e ? t(e) : void t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        deleteBucketPolicy: function(e, t) {
          d.call(this, {
            Action: "name/cos:DeleteBucketPolicy",
            method: "DELETE",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "policy"
          }, (function(e, n) {
            return e && 204 === e.statusCode ? t(null, {
              statusCode: e.statusCode
            }) : e ? t(e) : void t(null, {
              statusCode: n.statusCode || e.statusCode,
              headers: n.headers
            })
          }))
        },
        putBucketTagging: function(e, t) {
          var n = e.Tagging || {},
            r = n.TagSet || n.Tags || e.Tags || [];
          r = o.clone(o.isArray(r) ? r : [r]);
          var i = o.json2xml({
              Tagging: {
                TagSet: {
                  Tag: r
                }
              }
            }),
            a = e.Headers;
          a["Content-Type"] = "application/xml", a["Content-MD5"] = o.binaryBase64(o.md5(i)), d.call(this, {
            Action: "name/cos:PutBucketTagging",
            method: "PUT",
            Bucket: e.Bucket,
            Region: e.Region,
            body: i,
            action: "tagging",
            headers: a
          }, (function(e, n) {
            return e && 204 === e.statusCode ? t(null, {
              statusCode: e.statusCode
            }) : e ? t(e) : void t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        getBucketTagging: function(e, t) {
          d.call(this, {
            Action: "name/cos:GetBucketTagging",
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "tagging"
          }, (function(e, n) {
            if (e)
              if (404 !== e.statusCode || !e.error || "Not Found" !== e.error && "NoSuchTagSet" !== e.error.Code) t(e);
              else {
                var r = {
                  Tags: [],
                  statusCode: e.statusCode
                };
                e.headers && (r.headers = e.headers), t(null, r)
              }
            else {
              var i = [];
              try {
                i = n.Tagging.TagSet.Tag || []
              } catch (e) {}
              i = o.clone(o.isArray(i) ? i : [i]), t(null, {
                Tags: i,
                statusCode: n.statusCode,
                headers: n.headers
              })
            }
          }))
        },
        deleteBucketTagging: function(e, t) {
          d.call(this, {
            Action: "name/cos:DeleteBucketTagging",
            method: "DELETE",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "tagging"
          }, (function(e, n) {
            return e && 204 === e.statusCode ? t(null, {
              statusCode: e.statusCode
            }) : e ? t(e) : void t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        putBucketLifecycle: function(e, t) {
          var n = (e.LifecycleConfiguration || {}).Rules || e.Rules || [];
          n = o.clone(n);
          var r = o.json2xml({
              LifecycleConfiguration: {
                Rule: n
              }
            }),
            i = e.Headers;
          i["Content-Type"] = "application/xml", i["Content-MD5"] = o.binaryBase64(o.md5(r)), d.call(this, {
            Action: "name/cos:PutBucketLifecycle",
            method: "PUT",
            Bucket: e.Bucket,
            Region: e.Region,
            body: r,
            action: "lifecycle",
            headers: i
          }, (function(e, n) {
            return e && 204 === e.statusCode ? t(null, {
              statusCode: e.statusCode
            }) : e ? t(e) : void t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        getBucketLifecycle: function(e, t) {
          d.call(this, {
            Action: "name/cos:GetBucketLifecycle",
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "lifecycle"
          }, (function(e, n) {
            if (e)
              if (404 === e.statusCode && e.error && "NoSuchLifecycleConfiguration" === e.error.Code) {
                var r = {
                  Rules: [],
                  statusCode: e.statusCode
                };
                e.headers && (r.headers = e.headers), t(null, r)
              } else t(e);
            else {
              var i = [];
              try {
                i = n.LifecycleConfiguration.Rule || []
              } catch (e) {}
              i = o.clone(o.isArray(i) ? i : [i]), t(null, {
                Rules: i,
                statusCode: n.statusCode,
                headers: n.headers
              })
            }
          }))
        },
        deleteBucketLifecycle: function(e, t) {
          d.call(this, {
            Action: "name/cos:DeleteBucketLifecycle",
            method: "DELETE",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "lifecycle"
          }, (function(e, n) {
            return e && 204 === e.statusCode ? t(null, {
              statusCode: e.statusCode
            }) : e ? t(e) : void t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        putBucketVersioning: function(e, t) {
          if (e.VersioningConfiguration) {
            var n = e.VersioningConfiguration || {},
              r = o.json2xml({
                VersioningConfiguration: n
              }),
              i = e.Headers;
            i["Content-Type"] = "application/xml", i["Content-MD5"] = o.binaryBase64(o.md5(r)), d.call(this, {
              Action: "name/cos:PutBucketVersioning",
              method: "PUT",
              Bucket: e.Bucket,
              Region: e.Region,
              body: r,
              action: "versioning",
              headers: i
            }, (function(e, n) {
              return e && 204 === e.statusCode ? t(null, {
                statusCode: e.statusCode
              }) : e ? t(e) : void t(null, {
                statusCode: n.statusCode,
                headers: n.headers
              })
            }))
          } else t({
            error: "missing param VersioningConfiguration"
          })
        },
        getBucketVersioning: function(e, t) {
          d.call(this, {
            Action: "name/cos:GetBucketVersioning",
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "versioning"
          }, (function(e, n) {
            e || !n.VersioningConfiguration && (n.VersioningConfiguration = {}), t(e, n)
          }))
        },
        putBucketReplication: function(e, t) {
          var n = o.clone(e.ReplicationConfiguration),
            r = o.json2xml({
              ReplicationConfiguration: n
            });
          r = (r = r.replace(/<(\/?)Rules>/gi, "<$1Rule>")).replace(/<(\/?)Tags>/gi, "<$1Tag>");
          var i = e.Headers;
          i["Content-Type"] = "application/xml", i["Content-MD5"] = o.binaryBase64(o.md5(r)), d.call(this, {
            Action: "name/cos:PutBucketReplication",
            method: "PUT",
            Bucket: e.Bucket,
            Region: e.Region,
            body: r,
            action: "replication",
            headers: i
          }, (function(e, n) {
            return e && 204 === e.statusCode ? t(null, {
              statusCode: e.statusCode
            }) : e ? t(e) : void t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        getBucketReplication: function(e, t) {
          d.call(this, {
            Action: "name/cos:GetBucketReplication",
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "replication"
          }, (function(e, n) {
            if (e)
              if (404 !== e.statusCode || !e.error || "Not Found" !== e.error && "ReplicationConfigurationnotFoundError" !== e.error.Code) t(e);
              else {
                var r = {
                  ReplicationConfiguration: {
                    Rules: []
                  },
                  statusCode: e.statusCode
                };
                e.headers && (r.headers = e.headers), t(null, r)
              }
            else e || !n.ReplicationConfiguration && (n.ReplicationConfiguration = {}), n.ReplicationConfiguration.Rule && (n.ReplicationConfiguration.Rules = n.ReplicationConfiguration.Rule, delete n.ReplicationConfiguration.Rule), t(e, n)
          }))
        },
        deleteBucketReplication: function(e, t) {
          d.call(this, {
            Action: "name/cos:DeleteBucketReplication",
            method: "DELETE",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "replication"
          }, (function(e, n) {
            return e && 204 === e.statusCode ? t(null, {
              statusCode: e.statusCode
            }) : e ? t(e) : void t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        putBucketWebsite: function(e, t) {
          if (e.WebsiteConfiguration) {
            var n = o.clone(e.WebsiteConfiguration || {}),
              r = n.RoutingRules || n.RoutingRule || [];
            r = o.isArray(r) ? r : [r], delete n.RoutingRule, delete n.RoutingRules, r.length && (n.RoutingRules = {
              RoutingRule: r
            });
            var i = o.json2xml({
                WebsiteConfiguration: n
              }),
              a = e.Headers;
            a["Content-Type"] = "application/xml", a["Content-MD5"] = o.binaryBase64(o.md5(i)), d.call(this, {
              Action: "name/cos:PutBucketWebsite",
              method: "PUT",
              Bucket: e.Bucket,
              Region: e.Region,
              body: i,
              action: "website",
              headers: a
            }, (function(e, n) {
              return e && 204 === e.statusCode ? t(null, {
                statusCode: e.statusCode
              }) : e ? t(e) : void t(null, {
                statusCode: n.statusCode,
                headers: n.headers
              })
            }))
          } else t({
            error: "missing param WebsiteConfiguration"
          })
        },
        getBucketWebsite: function(e, t) {
          d.call(this, {
            Action: "name/cos:GetBucketWebsite",
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            Key: e.Key,
            headers: e.Headers,
            action: "website"
          }, (function(e, n) {
            if (e)
              if (404 === e.statusCode && "NoSuchWebsiteConfiguration" === e.error.Code) {
                var r = {
                  WebsiteConfiguration: {},
                  statusCode: e.statusCode
                };
                e.headers && (r.headers = e.headers), t(null, r)
              } else t(e);
            else {
              var i = n.WebsiteConfiguration || {};
              if (i.RoutingRules) {
                var a = o.clone(i.RoutingRules.RoutingRule || []);
                a = o.makeArray(a), i.RoutingRules = a
              }
              t(null, {
                WebsiteConfiguration: i,
                statusCode: n.statusCode,
                headers: n.headers
              })
            }
          }))
        },
        deleteBucketWebsite: function(e, t) {
          d.call(this, {
            Action: "name/cos:DeleteBucketWebsite",
            method: "DELETE",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "website"
          }, (function(e, n) {
            return e && 204 === e.statusCode ? t(null, {
              statusCode: e.statusCode
            }) : e ? t(e) : void t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        putBucketReferer: function(e, t) {
          if (e.RefererConfiguration) {
            var n = o.clone(e.RefererConfiguration || {}),
              r = n.DomainList || {},
              i = r.Domains || r.Domain || [];
            (i = o.isArray(i) ? i : [i]).length && (n.DomainList = {
              Domain: i
            });
            var a = o.json2xml({
                RefererConfiguration: n
              }),
              s = e.Headers;
            s["Content-Type"] = "application/xml", s["Content-MD5"] = o.binaryBase64(o.md5(a)), d.call(this, {
              Action: "name/cos:PutBucketReferer",
              method: "PUT",
              Bucket: e.Bucket,
              Region: e.Region,
              body: a,
              action: "referer",
              headers: s
            }, (function(e, n) {
              return e && 204 === e.statusCode ? t(null, {
                statusCode: e.statusCode
              }) : e ? t(e) : void t(null, {
                statusCode: n.statusCode,
                headers: n.headers
              })
            }))
          } else t({
            error: "missing param RefererConfiguration"
          })
        },
        getBucketReferer: function(e, t) {
          d.call(this, {
            Action: "name/cos:GetBucketReferer",
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            Key: e.Key,
            headers: e.Headers,
            action: "referer"
          }, (function(e, n) {
            if (e)
              if (404 === e.statusCode && "NoSuchRefererConfiguration" === e.error.Code) {
                var r = {
                  WebsiteConfiguration: {},
                  statusCode: e.statusCode
                };
                e.headers && (r.headers = e.headers), t(null, r)
              } else t(e);
            else {
              var i = n.RefererConfiguration || {};
              if (i.DomainList) {
                var a = o.makeArray(i.DomainList.Domain || []);
                i.DomainList = {
                  Domains: a
                }
              }
              t(null, {
                RefererConfiguration: i,
                statusCode: n.statusCode,
                headers: n.headers
              })
            }
          }))
        },
        putBucketDomain: function(e, t) {
          var n = (e.DomainConfiguration || {}).DomainRule || e.DomainRule || [];
          n = o.clone(n);
          var r = o.json2xml({
              DomainConfiguration: {
                DomainRule: n
              }
            }),
            i = e.Headers;
          i["Content-Type"] = "application/xml", i["Content-MD5"] = o.binaryBase64(o.md5(r)), d.call(this, {
            Action: "name/cos:PutBucketDomain",
            method: "PUT",
            Bucket: e.Bucket,
            Region: e.Region,
            body: r,
            action: "domain",
            headers: i
          }, (function(e, n) {
            return e && 204 === e.statusCode ? t(null, {
              statusCode: e.statusCode
            }) : e ? t(e) : void t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        getBucketDomain: function(e, t) {
          d.call(this, {
            Action: "name/cos:GetBucketDomain",
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "domain"
          }, (function(e, n) {
            if (e) return t(e);
            var r = [];
            try {
              r = n.DomainConfiguration.DomainRule || []
            } catch (e) {}
            r = o.clone(o.isArray(r) ? r : [r]), t(null, {
              DomainRule: r,
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        deleteBucketDomain: function(e, t) {
          d.call(this, {
            Action: "name/cos:DeleteBucketDomain",
            method: "DELETE",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "domain"
          }, (function(e, n) {
            return e && 204 === e.statusCode ? t(null, {
              statusCode: e.statusCode
            }) : e ? t(e) : void t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        putBucketOrigin: function(e, t) {
          var n = (e.OriginConfiguration || {}).OriginRule || e.OriginRule || [];
          n = o.clone(n);
          var r = o.json2xml({
              OriginConfiguration: {
                OriginRule: n
              }
            }),
            i = e.Headers;
          i["Content-Type"] = "application/xml", i["Content-MD5"] = o.binaryBase64(o.md5(r)), d.call(this, {
            Action: "name/cos:PutBucketOrigin",
            method: "PUT",
            Bucket: e.Bucket,
            Region: e.Region,
            body: r,
            action: "origin",
            headers: i
          }, (function(e, n) {
            return e && 204 === e.statusCode ? t(null, {
              statusCode: e.statusCode
            }) : e ? t(e) : void t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        getBucketOrigin: function(e, t) {
          d.call(this, {
            Action: "name/cos:GetBucketOrigin",
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "origin"
          }, (function(e, n) {
            if (e) return t(e);
            var r = [];
            try {
              r = n.OriginConfiguration.OriginRule || []
            } catch (e) {}
            r = o.clone(o.isArray(r) ? r : [r]), t(null, {
              OriginRule: r,
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        deleteBucketOrigin: function(e, t) {
          d.call(this, {
            Action: "name/cos:DeleteBucketOrigin",
            method: "DELETE",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "origin"
          }, (function(e, n) {
            return e && 204 === e.statusCode ? t(null, {
              statusCode: e.statusCode
            }) : e ? t(e) : void t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        putBucketLogging: function(e, t) {
          var n = o.json2xml({
              BucketLoggingStatus: e.BucketLoggingStatus || ""
            }),
            r = e.Headers;
          r["Content-Type"] = "application/xml", r["Content-MD5"] = o.binaryBase64(o.md5(n)), d.call(this, {
            Action: "name/cos:PutBucketLogging",
            method: "PUT",
            Bucket: e.Bucket,
            Region: e.Region,
            body: n,
            action: "logging",
            headers: r
          }, (function(e, n) {
            return e && 204 === e.statusCode ? t(null, {
              statusCode: e.statusCode
            }) : e ? t(e) : void t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        getBucketLogging: function(e, t) {
          d.call(this, {
            Action: "name/cos:GetBucketLogging",
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "logging"
          }, (function(e, n) {
            if (e) return t(e);
            delete n.BucketLoggingStatus._xmlns, t(null, {
              BucketLoggingStatus: n.BucketLoggingStatus,
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        putBucketInventory: function(e, t) {
          var n = o.clone(e.InventoryConfiguration);
          if (n.OptionalFields) {
            var r = n.OptionalFields || [];
            n.OptionalFields = {
              Field: r
            }
          }
          if (n.Destination && n.Destination.COSBucketDestination && n.Destination.COSBucketDestination.Encryption) {
            var i = n.Destination.COSBucketDestination.Encryption;
            Object.keys(i).indexOf("SSECOS") > -1 && (i["SSE-COS"] = i.SSECOS, delete i.SSECOS)
          }
          var a = o.json2xml({
              InventoryConfiguration: n
            }),
            s = e.Headers;
          s["Content-Type"] = "application/xml", s["Content-MD5"] = o.binaryBase64(o.md5(a)), d.call(this, {
            Action: "name/cos:PutBucketInventory",
            method: "PUT",
            Bucket: e.Bucket,
            Region: e.Region,
            body: a,
            action: "inventory",
            qs: {
              id: e.Id
            },
            headers: s
          }, (function(e, n) {
            return e && 204 === e.statusCode ? t(null, {
              statusCode: e.statusCode
            }) : e ? t(e) : void t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        getBucketInventory: function(e, t) {
          d.call(this, {
            Action: "name/cos:GetBucketInventory",
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "inventory",
            qs: {
              id: e.Id
            }
          }, (function(e, n) {
            if (e) return t(e);
            var r = n.InventoryConfiguration;
            if (r && r.OptionalFields && r.OptionalFields.Field) {
              var i = r.OptionalFields.Field;
              o.isArray(i) || (i = [i]), r.OptionalFields = i
            }
            if (r.Destination && r.Destination.COSBucketDestination && r.Destination.COSBucketDestination.Encryption) {
              var a = r.Destination.COSBucketDestination.Encryption;
              Object.keys(a).indexOf("SSE-COS") > -1 && (a.SSECOS = a["SSE-COS"], delete a["SSE-COS"])
            }
            t(null, {
              InventoryConfiguration: r,
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        listBucketInventory: function(e, t) {
          d.call(this, {
            Action: "name/cos:ListBucketInventory",
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "inventory",
            qs: {
              "continuation-token": e.ContinuationToken
            }
          }, (function(e, n) {
            if (e) return t(e);
            var r = n.ListInventoryConfigurationResult,
              i = r.InventoryConfiguration || [];
            i = o.isArray(i) ? i : [i], delete r.InventoryConfiguration, o.each(i, (function(e) {
              if (e && e.OptionalFields && e.OptionalFields.Field) {
                var t = e.OptionalFields.Field;
                o.isArray(t) || (t = [t]), e.OptionalFields = t
              }
              if (e.Destination && e.Destination.COSBucketDestination && e.Destination.COSBucketDestination.Encryption) {
                var n = e.Destination.COSBucketDestination.Encryption;
                Object.keys(n).indexOf("SSE-COS") > -1 && (n.SSECOS = n["SSE-COS"], delete n["SSE-COS"])
              }
            })), r.InventoryConfigurations = i, o.extend(r, {
              statusCode: n.statusCode,
              headers: n.headers
            }), t(null, r)
          }))
        },
        deleteBucketInventory: function(e, t) {
          d.call(this, {
            Action: "name/cos:DeleteBucketInventory",
            method: "DELETE",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "inventory",
            qs: {
              id: e.Id
            }
          }, (function(e, n) {
            return e && 204 === e.statusCode ? t(null, {
              statusCode: e.statusCode
            }) : e ? t(e) : void t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        putBucketAccelerate: function(e, t) {
          if (e.AccelerateConfiguration) {
            var n = {
                AccelerateConfiguration: e.AccelerateConfiguration || {}
              },
              r = o.json2xml(n),
              i = {
                "Content-Type": "application/xml"
              };
            i["Content-MD5"] = o.binaryBase64(o.md5(r)), d.call(this, {
              Interface: "putBucketAccelerate",
              Action: "name/cos:PutBucketAccelerate",
              method: "PUT",
              Bucket: e.Bucket,
              Region: e.Region,
              body: r,
              action: "accelerate",
              headers: i
            }, (function(e, n) {
              if (e) return t(e);
              t(null, {
                statusCode: n.statusCode,
                headers: n.headers
              })
            }))
          } else t({
            error: "missing param AccelerateConfiguration"
          })
        },
        getBucketAccelerate: function(e, t) {
          d.call(this, {
            Interface: "getBucketAccelerate",
            Action: "name/cos:GetBucketAccelerate",
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            action: "accelerate"
          }, (function(e, n) {
            e || !n.AccelerateConfiguration && (n.AccelerateConfiguration = {}), t(e, n)
          }))
        },
        getObject: function(e, t) {
          var n = e.Query || {},
            r = e.QueryString || "",
            i = e.tracker;
          i && i.setParams({
            signStartTime: (new Date).getTime()
          }), n["response-content-type"] = e.ResponseContentType, n["response-content-language"] = e.ResponseContentLanguage, n["response-expires"] = e.ResponseExpires, n["response-cache-control"] = e.ResponseCacheControl, n["response-content-disposition"] = e.ResponseContentDisposition, n["response-content-encoding"] = e.ResponseContentEncoding, d.call(this, {
            Action: "name/cos:GetObject",
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            Key: e.Key,
            VersionId: e.VersionId,
            headers: e.Headers,
            qs: n,
            qsStr: r,
            rawBody: !0,
            tracker: i
          }, (function(n, r) {
            if (n) {
              var i = n.statusCode;
              return e.Headers["If-Modified-Since"] && i && 304 === i ? t(null, {
                NotModified: !0
              }) : t(n)
            }
            t(null, {
              Body: r.body,
              ETag: o.attr(r.headers, "etag", ""),
              statusCode: r.statusCode,
              headers: r.headers
            })
          }))
        },
        headObject: function(e, t) {
          d.call(this, {
            Action: "name/cos:HeadObject",
            method: "HEAD",
            Bucket: e.Bucket,
            Region: e.Region,
            Key: e.Key,
            VersionId: e.VersionId,
            headers: e.Headers
          }, (function(n, r) {
            if (n) {
              var i = n.statusCode;
              return e.Headers["If-Modified-Since"] && i && 304 === i ? t(null, {
                NotModified: !0,
                statusCode: i
              }) : t(n)
            }
            r.ETag = o.attr(r.headers, "etag", ""), t(null, r)
          }))
        },
        listObjectVersions: function(e, t) {
          var n = {};
          n.prefix = e.Prefix || "", n.delimiter = e.Delimiter, n["key-marker"] = e.KeyMarker, n["version-id-marker"] = e.VersionIdMarker, n["max-keys"] = e.MaxKeys, n["encoding-type"] = e.EncodingType, d.call(this, {
            Action: "name/cos:GetBucketObjectVersions",
            ResourceKey: n.prefix,
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            qs: n,
            action: "versions"
          }, (function(e, n) {
            if (e) return t(e);
            var r = n.ListVersionsResult || {},
              i = r.DeleteMarker || [];
            i = o.isArray(i) ? i : [i];
            var a = r.Version || [];
            a = o.isArray(a) ? a : [a];
            var s = o.clone(r);
            delete s.DeleteMarker, delete s.Version, o.extend(s, {
              DeleteMarkers: i,
              Versions: a,
              statusCode: n.statusCode,
              headers: n.headers
            }), t(null, s)
          }))
        },
        putObject: function(e, t) {
          var n = this,
            r = e.ContentLength,
            a = o.throttleOnProgress.call(n, r, e.onProgress),
            s = e.Headers;
          s["Cache-Control"] || s["cache-control"] || (s["Cache-Control"] = ""), s["Content-Type"] || s["content-type"] || (s["Content-Type"] = i.getType(e.Key) || "application/octet-stream");
          var l = e.UploadAddMetaMd5 || n.options.UploadAddMetaMd5 || n.options.UploadCheckContentMd5,
            u = e.tracker;
          l && u && u.setParams({
            md5StartTime: (new Date).getTime()
          }), o.getBodyMd5(l, e.Body, (function(i) {
            i && (u && u.setParams({
              md5EndTime: (new Date).getTime()
            }), n.options.UploadCheckContentMd5 && (s["Content-MD5"] = o.binaryBase64(i)), (e.UploadAddMetaMd5 || n.options.UploadAddMetaMd5) && (s["x-cos-meta-md5"] = i)), void 0 !== e.ContentLength && (s["Content-Length"] = e.ContentLength), a(null, !0), d.call(n, {
              Action: "name/cos:PutObject",
              TaskId: e.TaskId,
              method: "PUT",
              Bucket: e.Bucket,
              Region: e.Region,
              Key: e.Key,
              headers: e.Headers,
              qs: e.Query,
              body: e.Body,
              onProgress: a,
              tracker: u
            }, (function(i, s) {
              if (i) return a(null, !0), t(i);
              a({
                loaded: r,
                total: r
              }, !0);
              var l = c({
                ForcePathStyle: n.options.ForcePathStyle,
                protocol: n.options.Protocol,
                domain: n.options.Domain,
                bucket: e.Bucket,
                region: n.options.UseAccelerate ? "accelerate" : e.Region,
                object: e.Key
              });
              l = l.substr(l.indexOf("://") + 3), s.Location = l, s.ETag = o.attr(s.headers, "etag", ""), t(null, s)
            }))
          }))
        },
        postObject: function(e, t) {
          var n = this,
            r = {},
            i = e.FilePath;
          if (i) {
            for (var a in r["Cache-Control"] = e.CacheControl, r["Content-Disposition"] = e.ContentDisposition, r["Content-Encoding"] = e.ContentEncoding, r["Content-MD5"] = e.ContentMD5, r["Content-Length"] = e.ContentLength, r["Content-Type"] = e.ContentType, r.Expect = e.Expect, r.Expires = e.Expires, r["x-cos-acl"] = e.ACL, r["x-cos-grant-read"] = e.GrantRead, r["x-cos-grant-write"] = e.GrantWrite, r["x-cos-grant-full-control"] = e.GrantFullControl, r["x-cos-storage-class"] = e.StorageClass, r["x-cos-mime-limit"] = e.MimeLimit, r["x-cos-traffic-limit"] = e.TrafficLimit, r["x-cos-forbid-overwrite"] = e.ForbidOverwrite, r["x-cos-server-side-encryption-customer-algorithm"] = e.SSECustomerAlgorithm, r["x-cos-server-side-encryption-customer-key"] = e.SSECustomerKey, r["x-cos-server-side-encryption-customer-key-MD5"] = e.SSECustomerKeyMD5, r["x-cos-server-side-encryption"] = e.ServerSideEncryption, r["x-cos-server-side-encryption-cos-kms-key-id"] = e.SSEKMSKeyId, r["x-cos-server-side-encryption-context"] = e.SSEContext, delete r["Content-Length"], delete r["content-length"], e) a.indexOf("x-cos-meta-") > -1 && (r[a] = e[a]);
            var s = o.throttleOnProgress.call(n, r["Content-Length"], e.onProgress);
            d.call(this, {
              Action: "name/cos:PostObject",
              method: "POST",
              Bucket: e.Bucket,
              Region: e.Region,
              Key: e.Key,
              headers: r,
              qs: e.Query,
              filePath: i,
              TaskId: e.TaskId,
              onProgress: s
            }, (function(r, o) {
              if (s(null, !0), r) return t(r);
              if (o && o.headers) {
                var a = o.headers,
                  l = a.etag || a.Etag || a.ETag || "",
                  u = i.substr(i.lastIndexOf("/") + 1),
                  p = c({
                    ForcePathStyle: n.options.ForcePathStyle,
                    protocol: n.options.Protocol,
                    domain: n.options.Domain,
                    bucket: e.Bucket,
                    region: e.Region,
                    object: e.Key.replace(/\$\{filename\}/g, u),
                    isLocation: !0
                  });
                return t(null, {
                  Location: p,
                  statusCode: o.statusCode,
                  headers: a,
                  ETag: l
                })
              }
              t(null, o)
            }))
          } else t({
            error: "missing param FilePath"
          })
        },
        deleteObject: function(e, t) {
          d.call(this, {
            Action: "name/cos:DeleteObject",
            method: "DELETE",
            Bucket: e.Bucket,
            Region: e.Region,
            Key: e.Key,
            headers: e.Headers,
            VersionId: e.VersionId
          }, (function(e, n) {
            if (e) {
              var r = e.statusCode;
              return r && 204 === r ? t(null, {
                statusCode: r
              }) : r && 404 === r ? t(null, {
                BucketNotFound: !0,
                statusCode: r
              }) : t(e)
            }
            t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        getObjectAcl: function(e, t) {
          var n = {};
          e.VersionId && (n.versionId = e.VersionId), d.call(this, {
            Action: "name/cos:GetObjectACL",
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            Key: e.Key,
            headers: e.Headers,
            qs: n,
            action: "acl"
          }, (function(e, n) {
            if (e) return t(e);
            var r = n.AccessControlPolicy || {},
              i = r.Owner || {},
              s = r.AccessControlList && r.AccessControlList.Grant || [];
            s = o.isArray(s) ? s : [s];
            var c = a(r);
            n.headers && n.headers["x-cos-acl"] && (c.ACL = n.headers["x-cos-acl"]), c = o.extend(c, {
              Owner: i,
              Grants: s,
              statusCode: n.statusCode,
              headers: n.headers
            }), t(null, c)
          }))
        },
        putObjectAcl: function(e, t) {
          var n = e.Headers,
            r = "";
          if (e.AccessControlPolicy) {
            var i = o.clone(e.AccessControlPolicy || {}),
              a = i.Grants || i.Grant;
            a = o.isArray(a) ? a : [a], delete i.Grant, delete i.Grants, i.AccessControlList = {
              Grant: a
            }, r = o.json2xml({
              AccessControlPolicy: i
            }), n["Content-Type"] = "application/xml", n["Content-MD5"] = o.binaryBase64(o.md5(r))
          }
          o.each(n, (function(e, t) {
            0 === t.indexOf("x-cos-grant-") && (n[t] = s(n[t]))
          })), d.call(this, {
            Action: "name/cos:PutObjectACL",
            method: "PUT",
            Bucket: e.Bucket,
            Region: e.Region,
            Key: e.Key,
            action: "acl",
            headers: n,
            body: r
          }, (function(e, n) {
            if (e) return t(e);
            t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        optionsObject: function(e, t) {
          var n = e.Headers;
          n.Origin = e.Origin, n["Access-Control-Request-Method"] = e.AccessControlRequestMethod, n["Access-Control-Request-Headers"] = e.AccessControlRequestHeaders, d.call(this, {
            Action: "name/cos:OptionsObject",
            method: "OPTIONS",
            Bucket: e.Bucket,
            Region: e.Region,
            Key: e.Key,
            headers: n
          }, (function(e, n) {
            if (e) return e.statusCode && 403 === e.statusCode ? t(null, {
              OptionsForbidden: !0,
              statusCode: e.statusCode
            }) : t(e);
            var r = n.headers || {};
            t(null, {
              AccessControlAllowOrigin: r["access-control-allow-origin"],
              AccessControlAllowMethods: r["access-control-allow-methods"],
              AccessControlAllowHeaders: r["access-control-allow-headers"],
              AccessControlExposeHeaders: r["access-control-expose-headers"],
              AccessControlMaxAge: r["access-control-max-age"],
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        putObjectCopy: function(e, t) {
          var n = e.Headers;
          !n["Cache-Control"] && n["cache-control"] && (n["Cache-Control"] = "");
          var r = e.CopySource || "",
            i = o.getSourceParams.call(this, r);
          if (i) {
            var a = i.Bucket,
              s = i.Region,
              c = decodeURIComponent(i.Key);
            d.call(this, {
              Scope: [{
                action: "name/cos:GetObject",
                bucket: a,
                region: s,
                prefix: c
              }, {
                action: "name/cos:PutObject",
                bucket: e.Bucket,
                region: e.Region,
                prefix: e.Key
              }],
              method: "PUT",
              Bucket: e.Bucket,
              Region: e.Region,
              Key: e.Key,
              VersionId: e.VersionId,
              headers: e.Headers
            }, (function(e, n) {
              if (e) return t(e);
              var r = o.clone(n.CopyObjectResult || {});
              o.extend(r, {
                statusCode: n.statusCode,
                headers: n.headers
              }), t(null, r)
            }))
          } else t({
            error: "CopySource format error"
          })
        },
        deleteMultipleObject: function(e, t) {
          var n = e.Objects || [],
            r = e.Quiet;
          n = o.isArray(n) ? n : [n];
          var i = o.json2xml({
              Delete: {
                Object: n,
                Quiet: r || !1
              }
            }),
            a = e.Headers;
          a["Content-Type"] = "application/xml", a["Content-MD5"] = o.binaryBase64(o.md5(i));
          var s = o.map(n, (function(t) {
            return {
              action: "name/cos:DeleteObject",
              bucket: e.Bucket,
              region: e.Region,
              prefix: t.Key
            }
          }));
          d.call(this, {
            Scope: s,
            method: "POST",
            Bucket: e.Bucket,
            Region: e.Region,
            body: i,
            action: "delete",
            headers: a
          }, (function(e, n) {
            if (e) return t(e);
            var r = n.DeleteResult || {},
              i = r.Deleted || [],
              a = r.Error || [];
            i = o.isArray(i) ? i : [i], a = o.isArray(a) ? a : [a];
            var s = o.clone(r);
            o.extend(s, {
              Error: a,
              Deleted: i,
              statusCode: n.statusCode,
              headers: n.headers
            }), t(null, s)
          }))
        },
        restoreObject: function(e, t) {
          var n = e.Headers;
          if (e.RestoreRequest) {
            var r = e.RestoreRequest || {},
              i = o.json2xml({
                RestoreRequest: r
              });
            n["Content-Type"] = "application/xml", n["Content-MD5"] = o.binaryBase64(o.md5(i)), d.call(this, {
              Action: "name/cos:RestoreObject",
              method: "POST",
              Bucket: e.Bucket,
              Region: e.Region,
              Key: e.Key,
              VersionId: e.VersionId,
              body: i,
              action: "restore",
              headers: n
            }, (function(e, n) {
              t(e, n)
            }))
          } else t({
            error: "missing param RestoreRequest"
          })
        },
        putObjectTagging: function(e, t) {
          var n = e.Tagging || {},
            r = n.TagSet || n.Tags || e.Tags || [];
          r = o.clone(o.isArray(r) ? r : [r]);
          var i = o.json2xml({
              Tagging: {
                TagSet: {
                  Tag: r
                }
              }
            }),
            a = e.Headers;
          a["Content-Type"] = "application/xml", a["Content-MD5"] = o.binaryBase64(o.md5(i)), d.call(this, {
            Interface: "putObjectTagging",
            Action: "name/cos:PutObjectTagging",
            method: "PUT",
            Bucket: e.Bucket,
            Key: e.Key,
            Region: e.Region,
            body: i,
            action: "tagging",
            headers: a,
            VersionId: e.VersionId
          }, (function(e, n) {
            return e && 204 === e.statusCode ? t(null, {
              statusCode: e.statusCode
            }) : e ? t(e) : void t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        getObjectTagging: function(e, t) {
          d.call(this, {
            Interface: "getObjectTagging",
            Action: "name/cos:GetObjectTagging",
            method: "GET",
            Key: e.Key,
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            action: "tagging",
            VersionId: e.VersionId
          }, (function(e, n) {
            if (e)
              if (404 !== e.statusCode || !e.error || "Not Found" !== e.error && "NoSuchTagSet" !== e.error.Code) t(e);
              else {
                var r = {
                  Tags: [],
                  statusCode: e.statusCode
                };
                e.headers && (r.headers = e.headers), t(null, r)
              }
            else {
              var i = [];
              try {
                i = n.Tagging.TagSet.Tag || []
              } catch (e) {}
              i = o.clone(o.isArray(i) ? i : [i]), t(null, {
                Tags: i,
                statusCode: n.statusCode,
                headers: n.headers
              })
            }
          }))
        },
        deleteObjectTagging: function(e, t) {
          d.call(this, {
            Interface: "deleteObjectTagging",
            Action: "name/cos:DeleteObjectTagging",
            method: "DELETE",
            Bucket: e.Bucket,
            Region: e.Region,
            Key: e.Key,
            headers: e.Headers,
            action: "tagging",
            VersionId: e.VersionId
          }, (function(e, n) {
            return e && 204 === e.statusCode ? t(null, {
              statusCode: e.statusCode
            }) : e ? t(e) : void t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        appendObject: function(e, t) {
          d.call(this, {
            Action: "name/cos:AppendObject",
            method: "POST",
            Bucket: e.Bucket,
            Region: e.Region,
            action: "append",
            Key: e.Key,
            body: e.Body,
            qs: {
              position: e.Position
            },
            headers: e.Headers
          }, (function(e, n) {
            if (e) return t(e);
            t(null, n)
          }))
        },
        uploadPartCopy: function(e, t) {
          var n = e.CopySource || "",
            r = o.getSourceParams.call(this, n);
          if (r) {
            var i = r.Bucket,
              a = r.Region,
              s = decodeURIComponent(r.Key);
            d.call(this, {
              Scope: [{
                action: "name/cos:GetObject",
                bucket: i,
                region: a,
                prefix: s
              }, {
                action: "name/cos:PutObject",
                bucket: e.Bucket,
                region: e.Region,
                prefix: e.Key
              }],
              method: "PUT",
              Bucket: e.Bucket,
              Region: e.Region,
              Key: e.Key,
              VersionId: e.VersionId,
              qs: {
                partNumber: e.PartNumber,
                uploadId: e.UploadId
              },
              headers: e.Headers
            }, (function(e, n) {
              if (e) return t(e);
              var r = o.clone(n.CopyPartResult || {});
              o.extend(r, {
                statusCode: n.statusCode,
                headers: n.headers
              }), t(null, r)
            }))
          } else t({
            error: "CopySource format error"
          })
        },
        multipartInit: function(e, t) {
          var n = e.Headers,
            r = e.tracker;
          n["Cache-Control"] || n["cache-control"] || (n["Cache-Control"] = ""), n["Content-Type"] || n["content-type"] || (n["Content-Type"] = i.getType(e.Key) || "application/octet-stream"), d.call(this, {
            Action: "name/cos:InitiateMultipartUpload",
            method: "POST",
            Bucket: e.Bucket,
            Region: e.Region,
            Key: e.Key,
            action: "uploads",
            headers: e.Headers,
            qs: e.Query,
            tracker: r
          }, (function(e, n) {
            return e ? (r && r.parent && r.parent.setParams({
              errorNode: "multipartInit"
            }), t(e)) : (n = o.clone(n || {})) && n.InitiateMultipartUploadResult ? t(null, o.extend(n.InitiateMultipartUploadResult, {
              statusCode: n.statusCode,
              headers: n.headers
            })) : void t(null, n)
          }))
        },
        multipartUpload: function(e, t) {
          var n = this;
          o.getFileSize("multipartUpload", e, (function() {
            var r = e.tracker,
              i = n.options.UploadCheckContentMd5;
            i && r && r.setParams({
              md5StartTime: (new Date).getTime()
            }), o.getBodyMd5(i, e.Body, (function(a) {
              a && (e.Headers["Content-MD5"] = o.binaryBase64(a), i && r && r.setParams({
                md5EndTime: (new Date).getTime()
              })), r && r.setParams({
                partNumber: e.PartNumber
              }), d.call(n, {
                Action: "name/cos:UploadPart",
                TaskId: e.TaskId,
                method: "PUT",
                Bucket: e.Bucket,
                Region: e.Region,
                Key: e.Key,
                qs: {
                  partNumber: e.PartNumber,
                  uploadId: e.UploadId
                },
                headers: e.Headers,
                onProgress: e.onProgress,
                body: e.Body || null,
                tracker: r
              }, (function(e, n) {
                if (e) return r && r.parent && r.parent.setParams({
                  errorNode: "multipartUpload"
                }), t(e);
                t(null, {
                  ETag: o.attr(n.headers, "etag", {}),
                  statusCode: n.statusCode,
                  headers: n.headers
                })
              }))
            }))
          }))
        },
        multipartComplete: function(e, t) {
          for (var n = this, r = e.UploadId, i = e.Parts, a = e.tracker, s = 0, l = i.length; s < l; s++) 0 !== i[s].ETag.indexOf('"') && (i[s].ETag = '"' + i[s].ETag + '"');
          var u = o.json2xml({
              CompleteMultipartUpload: {
                Part: i
              }
            }),
            p = e.Headers;
          p["Content-Type"] = "application/xml", p["Content-MD5"] = o.binaryBase64(o.md5(u)), d.call(this, {
            Action: "name/cos:CompleteMultipartUpload",
            method: "POST",
            Bucket: e.Bucket,
            Region: e.Region,
            Key: e.Key,
            qs: {
              uploadId: r
            },
            body: u,
            headers: p,
            tracker: a
          }, (function(r, i) {
            if (r) return a && a.parent && a.parent.setParams({
              errorNode: "multipartComplete"
            }), t(r);
            var s = c({
                ForcePathStyle: n.options.ForcePathStyle,
                protocol: n.options.Protocol,
                domain: n.options.Domain,
                bucket: e.Bucket,
                region: e.Region,
                object: e.Key,
                isLocation: !0
              }),
              l = i.CompleteMultipartUploadResult || {},
              u = o.extend(l, {
                Location: s,
                statusCode: i.statusCode,
                headers: i.headers
              });
            t(null, u)
          }))
        },
        multipartList: function(e, t) {
          var n = {};
          n.delimiter = e.Delimiter, n["encoding-type"] = e.EncodingType, n.prefix = e.Prefix || "", n["max-uploads"] = e.MaxUploads, n["key-marker"] = e.KeyMarker, n["upload-id-marker"] = e.UploadIdMarker, n = o.clearKey(n);
          var r = e.tracker;
          r && r.setParams({
            signStartTime: (new Date).getTime()
          }), d.call(this, {
            Action: "name/cos:ListMultipartUploads",
            ResourceKey: n.prefix,
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            headers: e.Headers,
            qs: n,
            action: "uploads",
            tracker: r
          }, (function(e, n) {
            if (e) return r && r.parent && r.parent.setParams({
              errorNode: "multipartList"
            }), t(e);
            if (n && n.ListMultipartUploadsResult) {
              var i = n.ListMultipartUploadsResult.Upload || [],
                a = n.ListMultipartUploadsResult.CommonPrefixes || [];
              a = o.isArray(a) ? a : [a], i = o.isArray(i) ? i : [i], n.ListMultipartUploadsResult.Upload = i, n.ListMultipartUploadsResult.CommonPrefixes = a
            }
            var s = o.clone(n.ListMultipartUploadsResult || {});
            o.extend(s, {
              statusCode: n.statusCode,
              headers: n.headers
            }), t(null, s)
          }))
        },
        multipartListPart: function(e, t) {
          var n = {},
            r = e.tracker;
          n.uploadId = e.UploadId, n["encoding-type"] = e.EncodingType, n["max-parts"] = e.MaxParts, n["part-number-marker"] = e.PartNumberMarker, d.call(this, {
            Action: "name/cos:ListParts",
            method: "GET",
            Bucket: e.Bucket,
            Region: e.Region,
            Key: e.Key,
            headers: e.Headers,
            qs: n,
            tracker: r
          }, (function(e, n) {
            if (e) return r && r.parent && r.parent.setParams({
              errorNode: "multipartListPart"
            }), t(e);
            var i = n.ListPartsResult || {},
              a = i.Part || [];
            a = o.isArray(a) ? a : [a], i.Part = a;
            var s = o.clone(i);
            o.extend(s, {
              statusCode: n.statusCode,
              headers: n.headers
            }), t(null, s)
          }))
        },
        multipartAbort: function(e, t) {
          var n = {};
          n.uploadId = e.UploadId, d.call(this, {
            Action: "name/cos:AbortMultipartUpload",
            method: "DELETE",
            Bucket: e.Bucket,
            Region: e.Region,
            Key: e.Key,
            headers: e.Headers,
            qs: n
          }, (function(e, n) {
            if (e) return t(e);
            t(null, {
              statusCode: n.statusCode,
              headers: n.headers
            })
          }))
        },
        request: function(e, t) {
          d.call(this, {
            method: e.Method,
            Bucket: e.Bucket,
            Region: e.Region,
            Key: e.Key,
            action: e.Action,
            headers: e.Headers,
            qs: e.Query,
            body: e.Body,
            Url: e.Url,
            rawBody: e.RawBody
          }, (function(e, n) {
            if (e) return t(e);
            n && n.body && (n.Body = n.body, delete n.body), t(e, n)
          }))
        },
        getObjectUrl: function(e, t) {
          var n = this,
            r = void 0 === e.UseAccelerate ? n.options.UseAccelerate : e.UseAccelerate,
            i = c({
              ForcePathStyle: n.options.ForcePathStyle,
              protocol: e.Protocol || n.options.Protocol,
              domain: e.Domain || n.options.Domain,
              bucket: e.Bucket,
              region: r ? "accelerate" : e.Region,
              object: e.Key
            }),
            a = "";
          e.Query && (a += o.obj2str(e.Query)), e.QueryString && (a += (a ? "&" : "") + e.QueryString);
          var s = i;
          if (void 0 !== e.Sign && !e.Sign) return a && (s += "?" + a), t(null, {
            Url: s
          }), s;
          var p = l.call(this, {
              Bucket: e.Bucket,
              Region: e.Region,
              UseAccelerate: e.UseAccelerate,
              Url: i
            }),
            d = u.call(this, {
              Action: "PUT" === (e.Method || "").toUpperCase() ? "name/cos:PutObject" : "name/cos:GetObject",
              Bucket: e.Bucket || "",
              Region: e.Region || "",
              Method: e.Method || "get",
              Key: e.Key,
              Expires: e.Expires,
              Headers: e.Headers,
              Query: e.Query,
              SignHost: p,
              ForceSignHost: !1 !== e.ForceSignHost && n.options.ForceSignHost
            }, (function(e, n) {
              if (t)
                if (e) t(e);
                else {
                  var r = i;
                  r += "?" + (n.Authorization.indexOf("q-signature") > -1 ? (o = n.Authorization, s = o.match(/q-url-param-list.*?(?=&)/g)[0], c = "q-url-param-list=" + encodeURIComponent(s.replace(/q-url-param-list=/, "")).toLowerCase(), l = new RegExp(s, "g"), o.replace(l, c)) : "sign=" + encodeURIComponent(n.Authorization)), n.SecurityToken && (r += "&x-cos-security-token=" + n.SecurityToken), n.ClientIP && (r += "&clientIP=" + n.ClientIP), n.ClientUA && (r += "&clientUA=" + n.ClientUA), n.Token && (r += "&token=" + n.Token), a && (r += "&" + a), setTimeout((function() {
                    t(null, {
                      Url: r
                    })
                  }))
                } var o, s, c, l
            }));
          return d ? (s += "?" + d.Authorization + (d.SecurityToken ? "&x-cos-security-token=" + d.SecurityToken : ""), a && (s += "&" + a)) : a && (s += "?" + a), s
        },
        getAuth: function(e) {
          return o.getAuth({
            SecretId: e.SecretId || this.options.SecretId || "",
            SecretKey: e.SecretKey || this.options.SecretKey || "",
            Bucket: e.Bucket,
            Region: e.Region,
            Method: e.Method,
            Key: e.Key,
            Query: e.Query,
            Headers: e.Headers,
            Expires: e.Expires,
            SystemClockOffset: this.options.SystemClockOffset
          })
        }
      };
      e.exports.init = function(e, t) {
        t.transferToTaskMethod(h, "postObject"), t.transferToTaskMethod(h, "putObject"), o.each(h, (function(t, n) {
          e.prototype[n] = o.apiWrapper(n, t)
        }))
      }
    }, function(e, t) {
      function n(e) {
        return encodeURIComponent(e).replace(/!/g, "%21").replace(/'/g, "%27").replace(/\(/g, "%28").replace(/\)/g, "%29").replace(/\*/g, "%2A")
      }
      e.exports = function(e, t) {
        var r, o = e.filePath,
          i = e.headers || {},
          a = e.url || e.Url,
          s = e.method,
          c = e.onProgress,
          l = e.httpDNSServiceId,
          u = function(e, n) {
            var r = n.header,
              o = {};
            if (r)
              for (var i in r) r.hasOwnProperty(i) && (o[i.toLowerCase()] = r[i]);
            t(e, {
              statusCode: n.statusCode,
              headers: o
            }, n.data)
          };
        if (o) {
          var p, d = a.match(/^(https?:\/\/[^/]+\/)([^/]*\/?)(.*)$/);
          e.pathStyle ? (p = decodeURIComponent(d[3] || ""), a = d[1] + d[2]) : (p = decodeURIComponent(d[2] + d[3] || ""), a = d[1]);
          var f = {
              key: p,
              success_action_status: 200,
              Signature: i.Authorization
            },
            h = ["Cache-Control", "Content-Type", "Content-Disposition", "Content-Encoding", "Expires", "x-cos-storage-class", "x-cos-security-token", "x-ci-security-token"];
          for (var m in e.headers) e.headers.hasOwnProperty(m) && (m.indexOf("x-cos-meta-") > -1 || h.indexOf(m) > -1) && (f[m] = e.headers[m]);
          i["x-cos-acl"] && (f.acl = i["x-cos-acl"]), !f["Content-Type"] && (f["Content-Type"] = ""), (r = wx.uploadFile({
            url: a,
            method: s,
            name: "file",
            header: i,
            filePath: o,
            formData: f,
            timeout: e.timeout,
            success: function(e) {
              u(null, e)
            },
            fail: function(e) {
              u(e.errMsg, e)
            }
          })).onProgressUpdate((function(e) {
            c && c({
              loaded: e.totalBytesSent,
              total: e.totalBytesExpectedToSend,
              progress: e.progress / 100
            })
          }))
        } else {
          var g = e.qs && function(e, t) {
            var r, o, i, a = [],
              s = function(e, t) {
                var n = [];
                for (var r in e) e.hasOwnProperty(r) && n.push(r);
                return n.sort((function(e, t) {
                  return (e = e.toLowerCase()) === (t = t.toLowerCase()) ? 0 : e > t ? 1 : -1
                }))
              }(e);
            for (r = 0; r < s.length; r++) i = void 0 === e[o = s[r]] || null === e[o] ? "" : "" + e[o], o = t ? n(o).toLowerCase() : n(o), i = n(i) || "", a.push(o + "=" + i);
            return a.join("&")
          }(e.qs) || "";
          g && (a += (a.indexOf("?") > -1 ? "&" : "?") + g), i["Content-Length"] && delete i["Content-Length"];
          var v = {
            url: a,
            method: s,
            header: i,
            dataType: "text",
            data: e.body,
            timeout: e.timeout,
            success: function(e) {
              u(null, e)
            },
            fail: function(e) {
              u(e.errMsg, e)
            }
          };
          l && Object.assign(v, {
            enableHttpDNS: !0,
            httpDNSServiceId: l
          }), r = wx.request(v)
        }
        return r
      }
    }, function(e, t, n) {
      let r = n(27);
      e.exports = new r(n(28), n(29))
    }, function(e, t, n) {
      function r() {
        this._types = Object.create(null), this._extensions = Object.create(null);
        for (let e = 0; e < arguments.length; e++) this.define(arguments[e]);
        this.define = this.define.bind(this), this.getType = this.getType.bind(this), this.getExtension = this.getExtension.bind(this)
      }
      r.prototype.define = function(e, t) {
        for (let n in e) {
          let r = e[n].map((function(e) {
            return e.toLowerCase()
          }));
          n = n.toLowerCase();
          for (let e = 0; e < r.length; e++) {
            const o = r[e];
            if ("*" !== o[0]) {
              if (!t && o in this._types) throw new Error('Attempt to change mapping for "' + o + '" extension from "' + this._types[o] + '" to "' + n + '". Pass `force=true` to allow this, otherwise remove "' + o + '" from the list of extensions for "' + n + '".');
              this._types[o] = n
            }
          }
          if (t || !this._extensions[n]) {
            const e = r[0];
            this._extensions[n] = "*" !== e[0] ? e : e.substr(1)
          }
        }
      }, r.prototype.getType = function(e) {
        let t = (e = String(e)).replace(/^.*[/\\]/, "").toLowerCase(),
          n = t.replace(/^.*\./, "").toLowerCase(),
          r = t.length < e.length;
        return (n.length < t.length - 1 || !r) && this._types[n] || null
      }, r.prototype.getExtension = function(e) {
        return (e = /^\s*([^;\s]*)/.test(e) && RegExp.$1) && this._extensions[e.toLowerCase()] || null
      }, e.exports = r
    }, function(e, t) {
      e.exports = {
        "application/andrew-inset": ["ez"],
        "application/applixware": ["aw"],
        "application/atom+xml": ["atom"],
        "application/atomcat+xml": ["atomcat"],
        "application/atomdeleted+xml": ["atomdeleted"],
        "application/atomsvc+xml": ["atomsvc"],
        "application/atsc-dwd+xml": ["dwd"],
        "application/atsc-held+xml": ["held"],
        "application/atsc-rsat+xml": ["rsat"],
        "application/bdoc": ["bdoc"],
        "application/calendar+xml": ["xcs"],
        "application/ccxml+xml": ["ccxml"],
        "application/cdfx+xml": ["cdfx"],
        "application/cdmi-capability": ["cdmia"],
        "application/cdmi-container": ["cdmic"],
        "application/cdmi-domain": ["cdmid"],
        "application/cdmi-object": ["cdmio"],
        "application/cdmi-queue": ["cdmiq"],
        "application/cu-seeme": ["cu"],
        "application/dash+xml": ["mpd"],
        "application/davmount+xml": ["davmount"],
        "application/docbook+xml": ["dbk"],
        "application/dssc+der": ["dssc"],
        "application/dssc+xml": ["xdssc"],
        "application/ecmascript": ["es", "ecma"],
        "application/emma+xml": ["emma"],
        "application/emotionml+xml": ["emotionml"],
        "application/epub+zip": ["epub"],
        "application/exi": ["exi"],
        "application/express": ["exp"],
        "application/fdt+xml": ["fdt"],
        "application/font-tdpfr": ["pfr"],
        "application/geo+json": ["geojson"],
        "application/gml+xml": ["gml"],
        "application/gpx+xml": ["gpx"],
        "application/gxf": ["gxf"],
        "application/gzip": ["gz"],
        "application/hjson": ["hjson"],
        "application/hyperstudio": ["stk"],
        "application/inkml+xml": ["ink", "inkml"],
        "application/ipfix": ["ipfix"],
        "application/its+xml": ["its"],
        "application/java-archive": ["jar", "war", "ear"],
        "application/java-serialized-object": ["ser"],
        "application/java-vm": ["class"],
        "application/javascript": ["js", "mjs"],
        "application/json": ["json", "map"],
        "application/json5": ["json5"],
        "application/jsonml+json": ["jsonml"],
        "application/ld+json": ["jsonld"],
        "application/lgr+xml": ["lgr"],
        "application/lost+xml": ["lostxml"],
        "application/mac-binhex40": ["hqx"],
        "application/mac-compactpro": ["cpt"],
        "application/mads+xml": ["mads"],
        "application/manifest+json": ["webmanifest"],
        "application/marc": ["mrc"],
        "application/marcxml+xml": ["mrcx"],
        "application/mathematica": ["ma", "nb", "mb"],
        "application/mathml+xml": ["mathml"],
        "application/mbox": ["mbox"],
        "application/mediaservercontrol+xml": ["mscml"],
        "application/metalink+xml": ["metalink"],
        "application/metalink4+xml": ["meta4"],
        "application/mets+xml": ["mets"],
        "application/mmt-aei+xml": ["maei"],
        "application/mmt-usd+xml": ["musd"],
        "application/mods+xml": ["mods"],
        "application/mp21": ["m21", "mp21"],
        "application/mp4": ["mp4s", "m4p"],
        "application/msword": ["doc", "dot"],
        "application/mxf": ["mxf"],
        "application/n-quads": ["nq"],
        "application/n-triples": ["nt"],
        "application/node": ["cjs"],
        "application/octet-stream": ["bin", "dms", "lrf", "mar", "so", "dist", "distz", "pkg", "bpk", "dump", "elc", "deploy", "exe", "dll", "deb", "dmg", "iso", "img", "msi", "msp", "msm", "buffer"],
        "application/oda": ["oda"],
        "application/oebps-package+xml": ["opf"],
        "application/ogg": ["ogx"],
        "application/omdoc+xml": ["omdoc"],
        "application/onenote": ["onetoc", "onetoc2", "onetmp", "onepkg"],
        "application/oxps": ["oxps"],
        "application/p2p-overlay+xml": ["relo"],
        "application/patch-ops-error+xml": ["xer"],
        "application/pdf": ["pdf"],
        "application/pgp-encrypted": ["pgp"],
        "application/pgp-signature": ["asc", "sig"],
        "application/pics-rules": ["prf"],
        "application/pkcs10": ["p10"],
        "application/pkcs7-mime": ["p7m", "p7c"],
        "application/pkcs7-signature": ["p7s"],
        "application/pkcs8": ["p8"],
        "application/pkix-attr-cert": ["ac"],
        "application/pkix-cert": ["cer"],
        "application/pkix-crl": ["crl"],
        "application/pkix-pkipath": ["pkipath"],
        "application/pkixcmp": ["pki"],
        "application/pls+xml": ["pls"],
        "application/postscript": ["ai", "eps", "ps"],
        "application/provenance+xml": ["provx"],
        "application/pskc+xml": ["pskcxml"],
        "application/raml+yaml": ["raml"],
        "application/rdf+xml": ["rdf", "owl"],
        "application/reginfo+xml": ["rif"],
        "application/relax-ng-compact-syntax": ["rnc"],
        "application/resource-lists+xml": ["rl"],
        "application/resource-lists-diff+xml": ["rld"],
        "application/rls-services+xml": ["rs"],
        "application/route-apd+xml": ["rapd"],
        "application/route-s-tsid+xml": ["sls"],
        "application/route-usd+xml": ["rusd"],
        "application/rpki-ghostbusters": ["gbr"],
        "application/rpki-manifest": ["mft"],
        "application/rpki-roa": ["roa"],
        "application/rsd+xml": ["rsd"],
        "application/rss+xml": ["rss"],
        "application/rtf": ["rtf"],
        "application/sbml+xml": ["sbml"],
        "application/scvp-cv-request": ["scq"],
        "application/scvp-cv-response": ["scs"],
        "application/scvp-vp-request": ["spq"],
        "application/scvp-vp-response": ["spp"],
        "application/sdp": ["sdp"],
        "application/senml+xml": ["senmlx"],
        "application/sensml+xml": ["sensmlx"],
        "application/set-payment-initiation": ["setpay"],
        "application/set-registration-initiation": ["setreg"],
        "application/shf+xml": ["shf"],
        "application/sieve": ["siv", "sieve"],
        "application/smil+xml": ["smi", "smil"],
        "application/sparql-query": ["rq"],
        "application/sparql-results+xml": ["srx"],
        "application/srgs": ["gram"],
        "application/srgs+xml": ["grxml"],
        "application/sru+xml": ["sru"],
        "application/ssdl+xml": ["ssdl"],
        "application/ssml+xml": ["ssml"],
        "application/swid+xml": ["swidtag"],
        "application/tei+xml": ["tei", "teicorpus"],
        "application/thraud+xml": ["tfi"],
        "application/timestamped-data": ["tsd"],
        "application/toml": ["toml"],
        "application/trig": ["trig"],
        "application/ttml+xml": ["ttml"],
        "application/ubjson": ["ubj"],
        "application/urc-ressheet+xml": ["rsheet"],
        "application/urc-targetdesc+xml": ["td"],
        "application/voicexml+xml": ["vxml"],
        "application/wasm": ["wasm"],
        "application/widget": ["wgt"],
        "application/winhlp": ["hlp"],
        "application/wsdl+xml": ["wsdl"],
        "application/wspolicy+xml": ["wspolicy"],
        "application/xaml+xml": ["xaml"],
        "application/xcap-att+xml": ["xav"],
        "application/xcap-caps+xml": ["xca"],
        "application/xcap-diff+xml": ["xdf"],
        "application/xcap-el+xml": ["xel"],
        "application/xcap-ns+xml": ["xns"],
        "application/xenc+xml": ["xenc"],
        "application/xhtml+xml": ["xhtml", "xht"],
        "application/xliff+xml": ["xlf"],
        "application/xml": ["xml", "xsl", "xsd", "rng"],
        "application/xml-dtd": ["dtd"],
        "application/xop+xml": ["xop"],
        "application/xproc+xml": ["xpl"],
        "application/xslt+xml": ["*xsl", "xslt"],
        "application/xspf+xml": ["xspf"],
        "application/xv+xml": ["mxml", "xhvml", "xvml", "xvm"],
        "application/yang": ["yang"],
        "application/yin+xml": ["yin"],
        "application/zip": ["zip"],
        "audio/3gpp": ["*3gpp"],
        "audio/adpcm": ["adp"],
        "audio/amr": ["amr"],
        "audio/basic": ["au", "snd"],
        "audio/midi": ["mid", "midi", "kar", "rmi"],
        "audio/mobile-xmf": ["mxmf"],
        "audio/mp3": ["*mp3"],
        "audio/mp4": ["m4a", "mp4a"],
        "audio/mpeg": ["mpga", "mp2", "mp2a", "mp3", "m2a", "m3a"],
        "audio/ogg": ["oga", "ogg", "spx", "opus"],
        "audio/s3m": ["s3m"],
        "audio/silk": ["sil"],
        "audio/wav": ["wav"],
        "audio/wave": ["*wav"],
        "audio/webm": ["weba"],
        "audio/xm": ["xm"],
        "font/collection": ["ttc"],
        "font/otf": ["otf"],
        "font/ttf": ["ttf"],
        "font/woff": ["woff"],
        "font/woff2": ["woff2"],
        "image/aces": ["exr"],
        "image/apng": ["apng"],
        "image/avif": ["avif"],
        "image/bmp": ["bmp"],
        "image/cgm": ["cgm"],
        "image/dicom-rle": ["drle"],
        "image/emf": ["emf"],
        "image/fits": ["fits"],
        "image/g3fax": ["g3"],
        "image/gif": ["gif"],
        "image/heic": ["heic"],
        "image/heic-sequence": ["heics"],
        "image/heif": ["heif"],
        "image/heif-sequence": ["heifs"],
        "image/hej2k": ["hej2"],
        "image/hsj2": ["hsj2"],
        "image/ief": ["ief"],
        "image/jls": ["jls"],
        "image/jp2": ["jp2", "jpg2"],
        "image/jpeg": ["jpeg", "jpg", "jpe"],
        "image/jph": ["jph"],
        "image/jphc": ["jhc"],
        "image/jpm": ["jpm"],
        "image/jpx": ["jpx", "jpf"],
        "image/jxr": ["jxr"],
        "image/jxra": ["jxra"],
        "image/jxrs": ["jxrs"],
        "image/jxs": ["jxs"],
        "image/jxsc": ["jxsc"],
        "image/jxsi": ["jxsi"],
        "image/jxss": ["jxss"],
        "image/ktx": ["ktx"],
        "image/ktx2": ["ktx2"],
        "image/png": ["png"],
        "image/sgi": ["sgi"],
        "image/svg+xml": ["svg", "svgz"],
        "image/t38": ["t38"],
        "image/tiff": ["tif", "tiff"],
        "image/tiff-fx": ["tfx"],
        "image/webp": ["webp"],
        "image/wmf": ["wmf"],
        "message/disposition-notification": ["disposition-notification"],
        "message/global": ["u8msg"],
        "message/global-delivery-status": ["u8dsn"],
        "message/global-disposition-notification": ["u8mdn"],
        "message/global-headers": ["u8hdr"],
        "message/rfc822": ["eml", "mime"],
        "model/3mf": ["3mf"],
        "model/gltf+json": ["gltf"],
        "model/gltf-binary": ["glb"],
        "model/iges": ["igs", "iges"],
        "model/mesh": ["msh", "mesh", "silo"],
        "model/mtl": ["mtl"],
        "model/obj": ["obj"],
        "model/step+xml": ["stpx"],
        "model/step+zip": ["stpz"],
        "model/step-xml+zip": ["stpxz"],
        "model/stl": ["stl"],
        "model/vrml": ["wrl", "vrml"],
        "model/x3d+binary": ["*x3db", "x3dbz"],
        "model/x3d+fastinfoset": ["x3db"],
        "model/x3d+vrml": ["*x3dv", "x3dvz"],
        "model/x3d+xml": ["x3d", "x3dz"],
        "model/x3d-vrml": ["x3dv"],
        "text/cache-manifest": ["appcache", "manifest"],
        "text/calendar": ["ics", "ifb"],
        "text/coffeescript": ["coffee", "litcoffee"],
        "text/css": ["css"],
        "text/csv": ["csv"],
        "text/html": ["html", "htm", "shtml"],
        "text/jade": ["jade"],
        "text/jsx": ["jsx"],
        "text/less": ["less"],
        "text/markdown": ["markdown", "md"],
        "text/mathml": ["mml"],
        "text/mdx": ["mdx"],
        "text/n3": ["n3"],
        "text/plain": ["txt", "text", "conf", "def", "list", "log", "in", "ini"],
        "text/richtext": ["rtx"],
        "text/rtf": ["*rtf"],
        "text/sgml": ["sgml", "sgm"],
        "text/shex": ["shex"],
        "text/slim": ["slim", "slm"],
        "text/spdx": ["spdx"],
        "text/stylus": ["stylus", "styl"],
        "text/tab-separated-values": ["tsv"],
        "text/troff": ["t", "tr", "roff", "man", "me", "ms"],
        "text/turtle": ["ttl"],
        "text/uri-list": ["uri", "uris", "urls"],
        "text/vcard": ["vcard"],
        "text/vtt": ["vtt"],
        "text/xml": ["*xml"],
        "text/yaml": ["yaml", "yml"],
        "video/3gpp": ["3gp", "3gpp"],
        "video/3gpp2": ["3g2"],
        "video/h261": ["h261"],
        "video/h263": ["h263"],
        "video/h264": ["h264"],
        "video/iso.segment": ["m4s"],
        "video/jpeg": ["jpgv"],
        "video/jpm": ["*jpm", "jpgm"],
        "video/mj2": ["mj2", "mjp2"],
        "video/mp2t": ["ts"],
        "video/mp4": ["mp4", "mp4v", "mpg4"],
        "video/mpeg": ["mpeg", "mpg", "mpe", "m1v", "m2v"],
        "video/ogg": ["ogv"],
        "video/quicktime": ["qt", "mov"],
        "video/webm": ["webm"]
      }
    }, function(e, t) {
      e.exports = {
        "application/prs.cww": ["cww"],
        "application/vnd.1000minds.decision-model+xml": ["1km"],
        "application/vnd.3gpp.pic-bw-large": ["plb"],
        "application/vnd.3gpp.pic-bw-small": ["psb"],
        "application/vnd.3gpp.pic-bw-var": ["pvb"],
        "application/vnd.3gpp2.tcap": ["tcap"],
        "application/vnd.3m.post-it-notes": ["pwn"],
        "application/vnd.accpac.simply.aso": ["aso"],
        "application/vnd.accpac.simply.imp": ["imp"],
        "application/vnd.acucobol": ["acu"],
        "application/vnd.acucorp": ["atc", "acutc"],
        "application/vnd.adobe.air-application-installer-package+zip": ["air"],
        "application/vnd.adobe.formscentral.fcdt": ["fcdt"],
        "application/vnd.adobe.fxp": ["fxp", "fxpl"],
        "application/vnd.adobe.xdp+xml": ["xdp"],
        "application/vnd.adobe.xfdf": ["xfdf"],
        "application/vnd.ahead.space": ["ahead"],
        "application/vnd.airzip.filesecure.azf": ["azf"],
        "application/vnd.airzip.filesecure.azs": ["azs"],
        "application/vnd.amazon.ebook": ["azw"],
        "application/vnd.americandynamics.acc": ["acc"],
        "application/vnd.amiga.ami": ["ami"],
        "application/vnd.android.package-archive": ["apk"],
        "application/vnd.anser-web-certificate-issue-initiation": ["cii"],
        "application/vnd.anser-web-funds-transfer-initiation": ["fti"],
        "application/vnd.antix.game-component": ["atx"],
        "application/vnd.apple.installer+xml": ["mpkg"],
        "application/vnd.apple.keynote": ["key"],
        "application/vnd.apple.mpegurl": ["m3u8"],
        "application/vnd.apple.numbers": ["numbers"],
        "application/vnd.apple.pages": ["pages"],
        "application/vnd.apple.pkpass": ["pkpass"],
        "application/vnd.aristanetworks.swi": ["swi"],
        "application/vnd.astraea-software.iota": ["iota"],
        "application/vnd.audiograph": ["aep"],
        "application/vnd.balsamiq.bmml+xml": ["bmml"],
        "application/vnd.blueice.multipass": ["mpm"],
        "application/vnd.bmi": ["bmi"],
        "application/vnd.businessobjects": ["rep"],
        "application/vnd.chemdraw+xml": ["cdxml"],
        "application/vnd.chipnuts.karaoke-mmd": ["mmd"],
        "application/vnd.cinderella": ["cdy"],
        "application/vnd.citationstyles.style+xml": ["csl"],
        "application/vnd.claymore": ["cla"],
        "application/vnd.cloanto.rp9": ["rp9"],
        "application/vnd.clonk.c4group": ["c4g", "c4d", "c4f", "c4p", "c4u"],
        "application/vnd.cluetrust.cartomobile-config": ["c11amc"],
        "application/vnd.cluetrust.cartomobile-config-pkg": ["c11amz"],
        "application/vnd.commonspace": ["csp"],
        "application/vnd.contact.cmsg": ["cdbcmsg"],
        "application/vnd.cosmocaller": ["cmc"],
        "application/vnd.crick.clicker": ["clkx"],
        "application/vnd.crick.clicker.keyboard": ["clkk"],
        "application/vnd.crick.clicker.palette": ["clkp"],
        "application/vnd.crick.clicker.template": ["clkt"],
        "application/vnd.crick.clicker.wordbank": ["clkw"],
        "application/vnd.criticaltools.wbs+xml": ["wbs"],
        "application/vnd.ctc-posml": ["pml"],
        "application/vnd.cups-ppd": ["ppd"],
        "application/vnd.curl.car": ["car"],
        "application/vnd.curl.pcurl": ["pcurl"],
        "application/vnd.dart": ["dart"],
        "application/vnd.data-vision.rdz": ["rdz"],
        "application/vnd.dbf": ["dbf"],
        "application/vnd.dece.data": ["uvf", "uvvf", "uvd", "uvvd"],
        "application/vnd.dece.ttml+xml": ["uvt", "uvvt"],
        "application/vnd.dece.unspecified": ["uvx", "uvvx"],
        "application/vnd.dece.zip": ["uvz", "uvvz"],
        "application/vnd.denovo.fcselayout-link": ["fe_launch"],
        "application/vnd.dna": ["dna"],
        "application/vnd.dolby.mlp": ["mlp"],
        "application/vnd.dpgraph": ["dpg"],
        "application/vnd.dreamfactory": ["dfac"],
        "application/vnd.ds-keypoint": ["kpxx"],
        "application/vnd.dvb.ait": ["ait"],
        "application/vnd.dvb.service": ["svc"],
        "application/vnd.dynageo": ["geo"],
        "application/vnd.ecowin.chart": ["mag"],
        "application/vnd.enliven": ["nml"],
        "application/vnd.epson.esf": ["esf"],
        "application/vnd.epson.msf": ["msf"],
        "application/vnd.epson.quickanime": ["qam"],
        "application/vnd.epson.salt": ["slt"],
        "application/vnd.epson.ssf": ["ssf"],
        "application/vnd.eszigno3+xml": ["es3", "et3"],
        "application/vnd.ezpix-album": ["ez2"],
        "application/vnd.ezpix-package": ["ez3"],
        "application/vnd.fdf": ["fdf"],
        "application/vnd.fdsn.mseed": ["mseed"],
        "application/vnd.fdsn.seed": ["seed", "dataless"],
        "application/vnd.flographit": ["gph"],
        "application/vnd.fluxtime.clip": ["ftc"],
        "application/vnd.framemaker": ["fm", "frame", "maker", "book"],
        "application/vnd.frogans.fnc": ["fnc"],
        "application/vnd.frogans.ltf": ["ltf"],
        "application/vnd.fsc.weblaunch": ["fsc"],
        "application/vnd.fujitsu.oasys": ["oas"],
        "application/vnd.fujitsu.oasys2": ["oa2"],
        "application/vnd.fujitsu.oasys3": ["oa3"],
        "application/vnd.fujitsu.oasysgp": ["fg5"],
        "application/vnd.fujitsu.oasysprs": ["bh2"],
        "application/vnd.fujixerox.ddd": ["ddd"],
        "application/vnd.fujixerox.docuworks": ["xdw"],
        "application/vnd.fujixerox.docuworks.binder": ["xbd"],
        "application/vnd.fuzzysheet": ["fzs"],
        "application/vnd.genomatix.tuxedo": ["txd"],
        "application/vnd.geogebra.file": ["ggb"],
        "application/vnd.geogebra.tool": ["ggt"],
        "application/vnd.geometry-explorer": ["gex", "gre"],
        "application/vnd.geonext": ["gxt"],
        "application/vnd.geoplan": ["g2w"],
        "application/vnd.geospace": ["g3w"],
        "application/vnd.gmx": ["gmx"],
        "application/vnd.google-apps.document": ["gdoc"],
        "application/vnd.google-apps.presentation": ["gslides"],
        "application/vnd.google-apps.spreadsheet": ["gsheet"],
        "application/vnd.google-earth.kml+xml": ["kml"],
        "application/vnd.google-earth.kmz": ["kmz"],
        "application/vnd.grafeq": ["gqf", "gqs"],
        "application/vnd.groove-account": ["gac"],
        "application/vnd.groove-help": ["ghf"],
        "application/vnd.groove-identity-message": ["gim"],
        "application/vnd.groove-injector": ["grv"],
        "application/vnd.groove-tool-message": ["gtm"],
        "application/vnd.groove-tool-template": ["tpl"],
        "application/vnd.groove-vcard": ["vcg"],
        "application/vnd.hal+xml": ["hal"],
        "application/vnd.handheld-entertainment+xml": ["zmm"],
        "application/vnd.hbci": ["hbci"],
        "application/vnd.hhe.lesson-player": ["les"],
        "application/vnd.hp-hpgl": ["hpgl"],
        "application/vnd.hp-hpid": ["hpid"],
        "application/vnd.hp-hps": ["hps"],
        "application/vnd.hp-jlyt": ["jlt"],
        "application/vnd.hp-pcl": ["pcl"],
        "application/vnd.hp-pclxl": ["pclxl"],
        "application/vnd.hydrostatix.sof-data": ["sfd-hdstx"],
        "application/vnd.ibm.minipay": ["mpy"],
        "application/vnd.ibm.modcap": ["afp", "listafp", "list3820"],
        "application/vnd.ibm.rights-management": ["irm"],
        "application/vnd.ibm.secure-container": ["sc"],
        "application/vnd.iccprofile": ["icc", "icm"],
        "application/vnd.igloader": ["igl"],
        "application/vnd.immervision-ivp": ["ivp"],
        "application/vnd.immervision-ivu": ["ivu"],
        "application/vnd.insors.igm": ["igm"],
        "application/vnd.intercon.formnet": ["xpw", "xpx"],
        "application/vnd.intergeo": ["i2g"],
        "application/vnd.intu.qbo": ["qbo"],
        "application/vnd.intu.qfx": ["qfx"],
        "application/vnd.ipunplugged.rcprofile": ["rcprofile"],
        "application/vnd.irepository.package+xml": ["irp"],
        "application/vnd.is-xpr": ["xpr"],
        "application/vnd.isac.fcs": ["fcs"],
        "application/vnd.jam": ["jam"],
        "application/vnd.jcp.javame.midlet-rms": ["rms"],
        "application/vnd.jisp": ["jisp"],
        "application/vnd.joost.joda-archive": ["joda"],
        "application/vnd.kahootz": ["ktz", "ktr"],
        "application/vnd.kde.karbon": ["karbon"],
        "application/vnd.kde.kchart": ["chrt"],
        "application/vnd.kde.kformula": ["kfo"],
        "application/vnd.kde.kivio": ["flw"],
        "application/vnd.kde.kontour": ["kon"],
        "application/vnd.kde.kpresenter": ["kpr", "kpt"],
        "application/vnd.kde.kspread": ["ksp"],
        "application/vnd.kde.kword": ["kwd", "kwt"],
        "application/vnd.kenameaapp": ["htke"],
        "application/vnd.kidspiration": ["kia"],
        "application/vnd.kinar": ["kne", "knp"],
        "application/vnd.koan": ["skp", "skd", "skt", "skm"],
        "application/vnd.kodak-descriptor": ["sse"],
        "application/vnd.las.las+xml": ["lasxml"],
        "application/vnd.llamagraphics.life-balance.desktop": ["lbd"],
        "application/vnd.llamagraphics.life-balance.exchange+xml": ["lbe"],
        "application/vnd.lotus-1-2-3": ["123"],
        "application/vnd.lotus-approach": ["apr"],
        "application/vnd.lotus-freelance": ["pre"],
        "application/vnd.lotus-notes": ["nsf"],
        "application/vnd.lotus-organizer": ["org"],
        "application/vnd.lotus-screencam": ["scm"],
        "application/vnd.lotus-wordpro": ["lwp"],
        "application/vnd.macports.portpkg": ["portpkg"],
        "application/vnd.mapbox-vector-tile": ["mvt"],
        "application/vnd.mcd": ["mcd"],
        "application/vnd.medcalcdata": ["mc1"],
        "application/vnd.mediastation.cdkey": ["cdkey"],
        "application/vnd.mfer": ["mwf"],
        "application/vnd.mfmp": ["mfm"],
        "application/vnd.micrografx.flo": ["flo"],
        "application/vnd.micrografx.igx": ["igx"],
        "application/vnd.mif": ["mif"],
        "application/vnd.mobius.daf": ["daf"],
        "application/vnd.mobius.dis": ["dis"],
        "application/vnd.mobius.mbk": ["mbk"],
        "application/vnd.mobius.mqy": ["mqy"],
        "application/vnd.mobius.msl": ["msl"],
        "application/vnd.mobius.plc": ["plc"],
        "application/vnd.mobius.txf": ["txf"],
        "application/vnd.mophun.application": ["mpn"],
        "application/vnd.mophun.certificate": ["mpc"],
        "application/vnd.mozilla.xul+xml": ["xul"],
        "application/vnd.ms-artgalry": ["cil"],
        "application/vnd.ms-cab-compressed": ["cab"],
        "application/vnd.ms-excel": ["xls", "xlm", "xla", "xlc", "xlt", "xlw"],
        "application/vnd.ms-excel.addin.macroenabled.12": ["xlam"],
        "application/vnd.ms-excel.sheet.binary.macroenabled.12": ["xlsb"],
        "application/vnd.ms-excel.sheet.macroenabled.12": ["xlsm"],
        "application/vnd.ms-excel.template.macroenabled.12": ["xltm"],
        "application/vnd.ms-fontobject": ["eot"],
        "application/vnd.ms-htmlhelp": ["chm"],
        "application/vnd.ms-ims": ["ims"],
        "application/vnd.ms-lrm": ["lrm"],
        "application/vnd.ms-officetheme": ["thmx"],
        "application/vnd.ms-outlook": ["msg"],
        "application/vnd.ms-pki.seccat": ["cat"],
        "application/vnd.ms-pki.stl": ["*stl"],
        "application/vnd.ms-powerpoint": ["ppt", "pps", "pot"],
        "application/vnd.ms-powerpoint.addin.macroenabled.12": ["ppam"],
        "application/vnd.ms-powerpoint.presentation.macroenabled.12": ["pptm"],
        "application/vnd.ms-powerpoint.slide.macroenabled.12": ["sldm"],
        "application/vnd.ms-powerpoint.slideshow.macroenabled.12": ["ppsm"],
        "application/vnd.ms-powerpoint.template.macroenabled.12": ["potm"],
        "application/vnd.ms-project": ["mpp", "mpt"],
        "application/vnd.ms-word.document.macroenabled.12": ["docm"],
        "application/vnd.ms-word.template.macroenabled.12": ["dotm"],
        "application/vnd.ms-works": ["wps", "wks", "wcm", "wdb"],
        "application/vnd.ms-wpl": ["wpl"],
        "application/vnd.ms-xpsdocument": ["xps"],
        "application/vnd.mseq": ["mseq"],
        "application/vnd.musician": ["mus"],
        "application/vnd.muvee.style": ["msty"],
        "application/vnd.mynfc": ["taglet"],
        "application/vnd.neurolanguage.nlu": ["nlu"],
        "application/vnd.nitf": ["ntf", "nitf"],
        "application/vnd.noblenet-directory": ["nnd"],
        "application/vnd.noblenet-sealer": ["nns"],
        "application/vnd.noblenet-web": ["nnw"],
        "application/vnd.nokia.n-gage.ac+xml": ["*ac"],
        "application/vnd.nokia.n-gage.data": ["ngdat"],
        "application/vnd.nokia.n-gage.symbian.install": ["n-gage"],
        "application/vnd.nokia.radio-preset": ["rpst"],
        "application/vnd.nokia.radio-presets": ["rpss"],
        "application/vnd.novadigm.edm": ["edm"],
        "application/vnd.novadigm.edx": ["edx"],
        "application/vnd.novadigm.ext": ["ext"],
        "application/vnd.oasis.opendocument.chart": ["odc"],
        "application/vnd.oasis.opendocument.chart-template": ["otc"],
        "application/vnd.oasis.opendocument.database": ["odb"],
        "application/vnd.oasis.opendocument.formula": ["odf"],
        "application/vnd.oasis.opendocument.formula-template": ["odft"],
        "application/vnd.oasis.opendocument.graphics": ["odg"],
        "application/vnd.oasis.opendocument.graphics-template": ["otg"],
        "application/vnd.oasis.opendocument.image": ["odi"],
        "application/vnd.oasis.opendocument.image-template": ["oti"],
        "application/vnd.oasis.opendocument.presentation": ["odp"],
        "application/vnd.oasis.opendocument.presentation-template": ["otp"],
        "application/vnd.oasis.opendocument.spreadsheet": ["ods"],
        "application/vnd.oasis.opendocument.spreadsheet-template": ["ots"],
        "application/vnd.oasis.opendocument.text": ["odt"],
        "application/vnd.oasis.opendocument.text-master": ["odm"],
        "application/vnd.oasis.opendocument.text-template": ["ott"],
        "application/vnd.oasis.opendocument.text-web": ["oth"],
        "application/vnd.olpc-sugar": ["xo"],
        "application/vnd.oma.dd2+xml": ["dd2"],
        "application/vnd.openblox.game+xml": ["obgx"],
        "application/vnd.openofficeorg.extension": ["oxt"],
        "application/vnd.openstreetmap.data+xml": ["osm"],
        "application/vnd.openxmlformats-officedocument.presentationml.presentation": ["pptx"],
        "application/vnd.openxmlformats-officedocument.presentationml.slide": ["sldx"],
        "application/vnd.openxmlformats-officedocument.presentationml.slideshow": ["ppsx"],
        "application/vnd.openxmlformats-officedocument.presentationml.template": ["potx"],
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ["xlsx"],
        "application/vnd.openxmlformats-officedocument.spreadsheetml.template": ["xltx"],
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ["docx"],
        "application/vnd.openxmlformats-officedocument.wordprocessingml.template": ["dotx"],
        "application/vnd.osgeo.mapguide.package": ["mgp"],
        "application/vnd.osgi.dp": ["dp"],
        "application/vnd.osgi.subsystem": ["esa"],
        "application/vnd.palm": ["pdb", "pqa", "oprc"],
        "application/vnd.pawaafile": ["paw"],
        "application/vnd.pg.format": ["str"],
        "application/vnd.pg.osasli": ["ei6"],
        "application/vnd.picsel": ["efif"],
        "application/vnd.pmi.widget": ["wg"],
        "application/vnd.pocketlearn": ["plf"],
        "application/vnd.powerbuilder6": ["pbd"],
        "application/vnd.previewsystems.box": ["box"],
        "application/vnd.proteus.magazine": ["mgz"],
        "application/vnd.publishare-delta-tree": ["qps"],
        "application/vnd.pvi.ptid1": ["ptid"],
        "application/vnd.quark.quarkxpress": ["qxd", "qxt", "qwd", "qwt", "qxl", "qxb"],
        "application/vnd.rar": ["rar"],
        "application/vnd.realvnc.bed": ["bed"],
        "application/vnd.recordare.musicxml": ["mxl"],
        "application/vnd.recordare.musicxml+xml": ["musicxml"],
        "application/vnd.rig.cryptonote": ["cryptonote"],
        "application/vnd.rim.cod": ["cod"],
        "application/vnd.rn-realmedia": ["rm"],
        "application/vnd.rn-realmedia-vbr": ["rmvb"],
        "application/vnd.route66.link66+xml": ["link66"],
        "application/vnd.sailingtracker.track": ["st"],
        "application/vnd.seemail": ["see"],
        "application/vnd.sema": ["sema"],
        "application/vnd.semd": ["semd"],
        "application/vnd.semf": ["semf"],
        "application/vnd.shana.informed.formdata": ["ifm"],
        "application/vnd.shana.informed.formtemplate": ["itp"],
        "application/vnd.shana.informed.interchange": ["iif"],
        "application/vnd.shana.informed.package": ["ipk"],
        "application/vnd.simtech-mindmapper": ["twd", "twds"],
        "application/vnd.smaf": ["mmf"],
        "application/vnd.smart.teacher": ["teacher"],
        "application/vnd.software602.filler.form+xml": ["fo"],
        "application/vnd.solent.sdkm+xml": ["sdkm", "sdkd"],
        "application/vnd.spotfire.dxp": ["dxp"],
        "application/vnd.spotfire.sfs": ["sfs"],
        "application/vnd.stardivision.calc": ["sdc"],
        "application/vnd.stardivision.draw": ["sda"],
        "application/vnd.stardivision.impress": ["sdd"],
        "application/vnd.stardivision.math": ["smf"],
        "application/vnd.stardivision.writer": ["sdw", "vor"],
        "application/vnd.stardivision.writer-global": ["sgl"],
        "application/vnd.stepmania.package": ["smzip"],
        "application/vnd.stepmania.stepchart": ["sm"],
        "application/vnd.sun.wadl+xml": ["wadl"],
        "application/vnd.sun.xml.calc": ["sxc"],
        "application/vnd.sun.xml.calc.template": ["stc"],
        "application/vnd.sun.xml.draw": ["sxd"],
        "application/vnd.sun.xml.draw.template": ["std"],
        "application/vnd.sun.xml.impress": ["sxi"],
        "application/vnd.sun.xml.impress.template": ["sti"],
        "application/vnd.sun.xml.math": ["sxm"],
        "application/vnd.sun.xml.writer": ["sxw"],
        "application/vnd.sun.xml.writer.global": ["sxg"],
        "application/vnd.sun.xml.writer.template": ["stw"],
        "application/vnd.sus-calendar": ["sus", "susp"],
        "application/vnd.svd": ["svd"],
        "application/vnd.symbian.install": ["sis", "sisx"],
        "application/vnd.syncml+xml": ["xsm"],
        "application/vnd.syncml.dm+wbxml": ["bdm"],
        "application/vnd.syncml.dm+xml": ["xdm"],
        "application/vnd.syncml.dmddf+xml": ["ddf"],
        "application/vnd.tao.intent-module-archive": ["tao"],
        "application/vnd.tcpdump.pcap": ["pcap", "cap", "dmp"],
        "application/vnd.tmobile-livetv": ["tmo"],
        "application/vnd.trid.tpt": ["tpt"],
        "application/vnd.triscape.mxs": ["mxs"],
        "application/vnd.trueapp": ["tra"],
        "application/vnd.ufdl": ["ufd", "ufdl"],
        "application/vnd.uiq.theme": ["utz"],
        "application/vnd.umajin": ["umj"],
        "application/vnd.unity": ["unityweb"],
        "application/vnd.uoml+xml": ["uoml"],
        "application/vnd.vcx": ["vcx"],
        "application/vnd.visio": ["vsd", "vst", "vss", "vsw"],
        "application/vnd.visionary": ["vis"],
        "application/vnd.vsf": ["vsf"],
        "application/vnd.wap.wbxml": ["wbxml"],
        "application/vnd.wap.wmlc": ["wmlc"],
        "application/vnd.wap.wmlscriptc": ["wmlsc"],
        "application/vnd.webturbo": ["wtb"],
        "application/vnd.wolfram.player": ["nbp"],
        "application/vnd.wordperfect": ["wpd"],
        "application/vnd.wqd": ["wqd"],
        "application/vnd.wt.stf": ["stf"],
        "application/vnd.xara": ["xar"],
        "application/vnd.xfdl": ["xfdl"],
        "application/vnd.yamaha.hv-dic": ["hvd"],
        "application/vnd.yamaha.hv-script": ["hvs"],
        "application/vnd.yamaha.hv-voice": ["hvp"],
        "application/vnd.yamaha.openscoreformat": ["osf"],
        "application/vnd.yamaha.openscoreformat.osfpvg+xml": ["osfpvg"],
        "application/vnd.yamaha.smaf-audio": ["saf"],
        "application/vnd.yamaha.smaf-phrase": ["spf"],
        "application/vnd.yellowriver-custom-menu": ["cmp"],
        "application/vnd.zul": ["zir", "zirz"],
        "application/vnd.zzazz.deck+xml": ["zaz"],
        "application/x-7z-compressed": ["7z"],
        "application/x-abiword": ["abw"],
        "application/x-ace-compressed": ["ace"],
        "application/x-apple-diskimage": ["*dmg"],
        "application/x-arj": ["arj"],
        "application/x-authorware-bin": ["aab", "x32", "u32", "vox"],
        "application/x-authorware-map": ["aam"],
        "application/x-authorware-seg": ["aas"],
        "application/x-bcpio": ["bcpio"],
        "application/x-bdoc": ["*bdoc"],
        "application/x-bittorrent": ["torrent"],
        "application/x-blorb": ["blb", "blorb"],
        "application/x-bzip": ["bz"],
        "application/x-bzip2": ["bz2", "boz"],
        "application/x-cbr": ["cbr", "cba", "cbt", "cbz", "cb7"],
        "application/x-cdlink": ["vcd"],
        "application/x-cfs-compressed": ["cfs"],
        "application/x-chat": ["chat"],
        "application/x-chess-pgn": ["pgn"],
        "application/x-chrome-extension": ["crx"],
        "application/x-cocoa": ["cco"],
        "application/x-conference": ["nsc"],
        "application/x-cpio": ["cpio"],
        "application/x-csh": ["csh"],
        "application/x-debian-package": ["*deb", "udeb"],
        "application/x-dgc-compressed": ["dgc"],
        "application/x-director": ["dir", "dcr", "dxr", "cst", "cct", "cxt", "w3d", "fgd", "swa"],
        "application/x-doom": ["wad"],
        "application/x-dtbncx+xml": ["ncx"],
        "application/x-dtbook+xml": ["dtb"],
        "application/x-dtbresource+xml": ["res"],
        "application/x-dvi": ["dvi"],
        "application/x-envoy": ["evy"],
        "application/x-eva": ["eva"],
        "application/x-font-bdf": ["bdf"],
        "application/x-font-ghostscript": ["gsf"],
        "application/x-font-linux-psf": ["psf"],
        "application/x-font-pcf": ["pcf"],
        "application/x-font-snf": ["snf"],
        "application/x-font-type1": ["pfa", "pfb", "pfm", "afm"],
        "application/x-freearc": ["arc"],
        "application/x-futuresplash": ["spl"],
        "application/x-gca-compressed": ["gca"],
        "application/x-glulx": ["ulx"],
        "application/x-gnumeric": ["gnumeric"],
        "application/x-gramps-xml": ["gramps"],
        "application/x-gtar": ["gtar"],
        "application/x-hdf": ["hdf"],
        "application/x-httpd-php": ["php"],
        "application/x-install-instructions": ["install"],
        "application/x-iso9660-image": ["*iso"],
        "application/x-iwork-keynote-sffkey": ["*key"],
        "application/x-iwork-numbers-sffnumbers": ["*numbers"],
        "application/x-iwork-pages-sffpages": ["*pages"],
        "application/x-java-archive-diff": ["jardiff"],
        "application/x-java-jnlp-file": ["jnlp"],
        "application/x-keepass2": ["kdbx"],
        "application/x-latex": ["latex"],
        "application/x-lua-bytecode": ["luac"],
        "application/x-lzh-compressed": ["lzh", "lha"],
        "application/x-makeself": ["run"],
        "application/x-mie": ["mie"],
        "application/x-mobipocket-ebook": ["prc", "mobi"],
        "application/x-ms-application": ["application"],
        "application/x-ms-shortcut": ["lnk"],
        "application/x-ms-wmd": ["wmd"],
        "application/x-ms-wmz": ["wmz"],
        "application/x-ms-xbap": ["xbap"],
        "application/x-msaccess": ["mdb"],
        "application/x-msbinder": ["obd"],
        "application/x-mscardfile": ["crd"],
        "application/x-msclip": ["clp"],
        "application/x-msdos-program": ["*exe"],
        "application/x-msdownload": ["*exe", "*dll", "com", "bat", "*msi"],
        "application/x-msmediaview": ["mvb", "m13", "m14"],
        "application/x-msmetafile": ["*wmf", "*wmz", "*emf", "emz"],
        "application/x-msmoney": ["mny"],
        "application/x-mspublisher": ["pub"],
        "application/x-msschedule": ["scd"],
        "application/x-msterminal": ["trm"],
        "application/x-mswrite": ["wri"],
        "application/x-netcdf": ["nc", "cdf"],
        "application/x-ns-proxy-autoconfig": ["pac"],
        "application/x-nzb": ["nzb"],
        "application/x-perl": ["pl", "pm"],
        "application/x-pilot": ["*prc", "*pdb"],
        "application/x-pkcs12": ["p12", "pfx"],
        "application/x-pkcs7-certificates": ["p7b", "spc"],
        "application/x-pkcs7-certreqresp": ["p7r"],
        "application/x-rar-compressed": ["*rar"],
        "application/x-redhat-package-manager": ["rpm"],
        "application/x-research-info-systems": ["ris"],
        "application/x-sea": ["sea"],
        "application/x-sh": ["sh"],
        "application/x-shar": ["shar"],
        "application/x-shockwave-flash": ["swf"],
        "application/x-silverlight-app": ["xap"],
        "application/x-sql": ["sql"],
        "application/x-stuffit": ["sit"],
        "application/x-stuffitx": ["sitx"],
        "application/x-subrip": ["srt"],
        "application/x-sv4cpio": ["sv4cpio"],
        "application/x-sv4crc": ["sv4crc"],
        "application/x-t3vm-image": ["t3"],
        "application/x-tads": ["gam"],
        "application/x-tar": ["tar"],
        "application/x-tcl": ["tcl", "tk"],
        "application/x-tex": ["tex"],
        "application/x-tex-tfm": ["tfm"],
        "application/x-texinfo": ["texinfo", "texi"],
        "application/x-tgif": ["*obj"],
        "application/x-ustar": ["ustar"],
        "application/x-virtualbox-hdd": ["hdd"],
        "application/x-virtualbox-ova": ["ova"],
        "application/x-virtualbox-ovf": ["ovf"],
        "application/x-virtualbox-vbox": ["vbox"],
        "application/x-virtualbox-vbox-extpack": ["vbox-extpack"],
        "application/x-virtualbox-vdi": ["vdi"],
        "application/x-virtualbox-vhd": ["vhd"],
        "application/x-virtualbox-vmdk": ["vmdk"],
        "application/x-wais-source": ["src"],
        "application/x-web-app-manifest+json": ["webapp"],
        "application/x-x509-ca-cert": ["der", "crt", "pem"],
        "application/x-xfig": ["fig"],
        "application/x-xliff+xml": ["*xlf"],
        "application/x-xpinstall": ["xpi"],
        "application/x-xz": ["xz"],
        "application/x-zmachine": ["z1", "z2", "z3", "z4", "z5", "z6", "z7", "z8"],
        "audio/vnd.dece.audio": ["uva", "uvva"],
        "audio/vnd.digital-winds": ["eol"],
        "audio/vnd.dra": ["dra"],
        "audio/vnd.dts": ["dts"],
        "audio/vnd.dts.hd": ["dtshd"],
        "audio/vnd.lucent.voice": ["lvp"],
        "audio/vnd.ms-playready.media.pya": ["pya"],
        "audio/vnd.nuera.ecelp4800": ["ecelp4800"],
        "audio/vnd.nuera.ecelp7470": ["ecelp7470"],
        "audio/vnd.nuera.ecelp9600": ["ecelp9600"],
        "audio/vnd.rip": ["rip"],
        "audio/x-aac": ["aac"],
        "audio/x-aiff": ["aif", "aiff", "aifc"],
        "audio/x-caf": ["caf"],
        "audio/x-flac": ["flac"],
        "audio/x-m4a": ["*m4a"],
        "audio/x-matroska": ["mka"],
        "audio/x-mpegurl": ["m3u"],
        "audio/x-ms-wax": ["wax"],
        "audio/x-ms-wma": ["wma"],
        "audio/x-pn-realaudio": ["ram", "ra"],
        "audio/x-pn-realaudio-plugin": ["rmp"],
        "audio/x-realaudio": ["*ra"],
        "audio/x-wav": ["*wav"],
        "chemical/x-cdx": ["cdx"],
        "chemical/x-cif": ["cif"],
        "chemical/x-cmdf": ["cmdf"],
        "chemical/x-cml": ["cml"],
        "chemical/x-csml": ["csml"],
        "chemical/x-xyz": ["xyz"],
        "image/prs.btif": ["btif"],
        "image/prs.pti": ["pti"],
        "image/vnd.adobe.photoshop": ["psd"],
        "image/vnd.airzip.accelerator.azv": ["azv"],
        "image/vnd.dece.graphic": ["uvi", "uvvi", "uvg", "uvvg"],
        "image/vnd.djvu": ["djvu", "djv"],
        "image/vnd.dvb.subtitle": ["*sub"],
        "image/vnd.dwg": ["dwg"],
        "image/vnd.dxf": ["dxf"],
        "image/vnd.fastbidsheet": ["fbs"],
        "image/vnd.fpx": ["fpx"],
        "image/vnd.fst": ["fst"],
        "image/vnd.fujixerox.edmics-mmr": ["mmr"],
        "image/vnd.fujixerox.edmics-rlc": ["rlc"],
        "image/vnd.microsoft.icon": ["ico"],
        "image/vnd.ms-dds": ["dds"],
        "image/vnd.ms-modi": ["mdi"],
        "image/vnd.ms-photo": ["wdp"],
        "image/vnd.net-fpx": ["npx"],
        "image/vnd.pco.b16": ["b16"],
        "image/vnd.tencent.tap": ["tap"],
        "image/vnd.valve.source.texture": ["vtf"],
        "image/vnd.wap.wbmp": ["wbmp"],
        "image/vnd.xiff": ["xif"],
        "image/vnd.zbrush.pcx": ["pcx"],
        "image/x-3ds": ["3ds"],
        "image/x-cmu-raster": ["ras"],
        "image/x-cmx": ["cmx"],
        "image/x-freehand": ["fh", "fhc", "fh4", "fh5", "fh7"],
        "image/x-icon": ["*ico"],
        "image/x-jng": ["jng"],
        "image/x-mrsid-image": ["sid"],
        "image/x-ms-bmp": ["*bmp"],
        "image/x-pcx": ["*pcx"],
        "image/x-pict": ["pic", "pct"],
        "image/x-portable-anymap": ["pnm"],
        "image/x-portable-bitmap": ["pbm"],
        "image/x-portable-graymap": ["pgm"],
        "image/x-portable-pixmap": ["ppm"],
        "image/x-rgb": ["rgb"],
        "image/x-tga": ["tga"],
        "image/x-xbitmap": ["xbm"],
        "image/x-xpixmap": ["xpm"],
        "image/x-xwindowdump": ["xwd"],
        "message/vnd.wfa.wsc": ["wsc"],
        "model/vnd.collada+xml": ["dae"],
        "model/vnd.dwf": ["dwf"],
        "model/vnd.gdl": ["gdl"],
        "model/vnd.gtw": ["gtw"],
        "model/vnd.mts": ["mts"],
        "model/vnd.opengex": ["ogex"],
        "model/vnd.parasolid.transmit.binary": ["x_b"],
        "model/vnd.parasolid.transmit.text": ["x_t"],
        "model/vnd.sap.vds": ["vds"],
        "model/vnd.usdz+zip": ["usdz"],
        "model/vnd.valve.source.compiled-map": ["bsp"],
        "model/vnd.vtu": ["vtu"],
        "text/prs.lines.tag": ["dsc"],
        "text/vnd.curl": ["curl"],
        "text/vnd.curl.dcurl": ["dcurl"],
        "text/vnd.curl.mcurl": ["mcurl"],
        "text/vnd.curl.scurl": ["scurl"],
        "text/vnd.dvb.subtitle": ["sub"],
        "text/vnd.fly": ["fly"],
        "text/vnd.fmi.flexstor": ["flx"],
        "text/vnd.graphviz": ["gv"],
        "text/vnd.in3d.3dml": ["3dml"],
        "text/vnd.in3d.spot": ["spot"],
        "text/vnd.sun.j2me.app-descriptor": ["jad"],
        "text/vnd.wap.wml": ["wml"],
        "text/vnd.wap.wmlscript": ["wmls"],
        "text/x-asm": ["s", "asm"],
        "text/x-c": ["c", "cc", "cxx", "cpp", "h", "hh", "dic"],
        "text/x-component": ["htc"],
        "text/x-fortran": ["f", "for", "f77", "f90"],
        "text/x-handlebars-template": ["hbs"],
        "text/x-java-source": ["java"],
        "text/x-lua": ["lua"],
        "text/x-markdown": ["mkd"],
        "text/x-nfo": ["nfo"],
        "text/x-opml": ["opml"],
        "text/x-org": ["*org"],
        "text/x-pascal": ["p", "pas"],
        "text/x-processing": ["pde"],
        "text/x-sass": ["sass"],
        "text/x-scss": ["scss"],
        "text/x-setext": ["etx"],
        "text/x-sfv": ["sfv"],
        "text/x-suse-ymp": ["ymp"],
        "text/x-uuencode": ["uu"],
        "text/x-vcalendar": ["vcs"],
        "text/x-vcard": ["vcf"],
        "video/vnd.dece.hd": ["uvh", "uvvh"],
        "video/vnd.dece.mobile": ["uvm", "uvvm"],
        "video/vnd.dece.pd": ["uvp", "uvvp"],
        "video/vnd.dece.sd": ["uvs", "uvvs"],
        "video/vnd.dece.video": ["uvv", "uvvv"],
        "video/vnd.dvb.file": ["dvb"],
        "video/vnd.fvt": ["fvt"],
        "video/vnd.mpegurl": ["mxu", "m4u"],
        "video/vnd.ms-playready.media.pyv": ["pyv"],
        "video/vnd.uvvu.mp4": ["uvu", "uvvu"],
        "video/vnd.vivo": ["viv"],
        "video/x-f4v": ["f4v"],
        "video/x-fli": ["fli"],
        "video/x-flv": ["flv"],
        "video/x-m4v": ["m4v"],
        "video/x-matroska": ["mkv", "mk3d", "mks"],
        "video/x-mng": ["mng"],
        "video/x-ms-asf": ["asf", "asx"],
        "video/x-ms-vob": ["vob"],
        "video/x-ms-wm": ["wm"],
        "video/x-ms-wmv": ["wmv"],
        "video/x-ms-wmx": ["wmx"],
        "video/x-ms-wvx": ["wvx"],
        "video/x-msvideo": ["avi"],
        "video/x-sgi-movie": ["movie"],
        "video/x-smv": ["smv"],
        "x-conference/x-cooltalk": ["ice"]
      }
    }, function(e, t, n) {
      function r() {
        /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/facebook/regenerator/blob/main/LICENSE */
        r = function() {
          return t
        };
        var e, t = {},
          n = Object.prototype,
          i = n.hasOwnProperty,
          a = Object.defineProperty || function(e, t, n) {
            e[t] = n.value
          },
          s = "function" == typeof Symbol ? Symbol : {},
          c = s.iterator || "@@iterator",
          l = s.asyncIterator || "@@asyncIterator",
          u = s.toStringTag || "@@toStringTag";

        function p(e, t, n) {
          return Object.defineProperty(e, t, {
            value: n,
            enumerable: !0,
            configurable: !0,
            writable: !0
          }), e[t]
        }
        try {
          p({}, "")
        } catch (e) {
          p = function(e, t, n) {
            return e[t] = n
          }
        }

        function d(e, t, n, r) {
          var o = t && t.prototype instanceof b ? t : b,
            i = Object.create(o.prototype),
            s = new I(r || []);
          return a(i, "_invoke", {
            value: O(e, n, s)
          }), i
        }

        function f(e, t, n) {
          try {
            return {
              type: "normal",
              arg: e.call(t, n)
            }
          } catch (e) {
            return {
              type: "throw",
              arg: e
            }
          }
        }
        t.wrap = d;
        var h = "suspendedStart",
          m = "suspendedYield",
          g = "executing",
          v = "completed",
          y = {};

        function b() {}

        function x() {}

        function k() {}
        var _ = {};
        p(_, c, (function() {
          return this
        }));
        var w = Object.getPrototypeOf,
          C = w && w(w(N([])));
        C && C !== n && i.call(C, c) && (_ = C);
        var S = k.prototype = b.prototype = Object.create(_);

        function E(e) {
          ["next", "throw", "return"].forEach((function(t) {
            p(e, t, (function(e) {
              return this._invoke(t, e)
            }))
          }))
        }

        function A(e, t) {
          function n(r, a, s, c) {
            var l = f(e[r], e, a);
            if ("throw" !== l.type) {
              var u = l.arg,
                p = u.value;
              return p && "object" == o(p) && i.call(p, "__await") ? t.resolve(p.__await).then((function(e) {
                n("next", e, s, c)
              }), (function(e) {
                n("throw", e, s, c)
              })) : t.resolve(p).then((function(e) {
                u.value = e, s(u)
              }), (function(e) {
                return n("throw", e, s, c)
              }))
            }
            c(l.arg)
          }
          var r;
          a(this, "_invoke", {
            value: function(e, o) {
              function i() {
                return new t((function(t, r) {
                  n(e, o, t, r)
                }))
              }
              return r = r ? r.then(i, i) : i()
            }
          })
        }

        function O(t, n, r) {
          var o = h;
          return function(i, a) {
            if (o === g) throw new Error("Generator is already running");
            if (o === v) {
              if ("throw" === i) throw a;
              return {
                value: e,
                done: !0
              }
            }
            for (r.method = i, r.arg = a;;) {
              var s = r.delegate;
              if (s) {
                var c = T(s, r);
                if (c) {
                  if (c === y) continue;
                  return c
                }
              }
              if ("next" === r.method) r.sent = r._sent = r.arg;
              else if ("throw" === r.method) {
                if (o === h) throw o = v, r.arg;
                r.dispatchException(r.arg)
              } else "return" === r.method && r.abrupt("return", r.arg);
              o = g;
              var l = f(t, n, r);
              if ("normal" === l.type) {
                if (o = r.done ? v : m, l.arg === y) continue;
                return {
                  value: l.arg,
                  done: r.done
                }
              }
              "throw" === l.type && (o = v, r.method = "throw", r.arg = l.arg)
            }
          }
        }

        function T(t, n) {
          var r = n.method,
            o = t.iterator[r];
          if (o === e) return n.delegate = null, "throw" === r && t.iterator.return && (n.method = "return", n.arg = e, T(t, n), "throw" === n.method) || "return" !== r && (n.method = "throw", n.arg = new TypeError("The iterator does not provide a '" + r + "' method")), y;
          var i = f(o, t.iterator, n.arg);
          if ("throw" === i.type) return n.method = "throw", n.arg = i.arg, n.delegate = null, y;
          var a = i.arg;
          return a ? a.done ? (n[t.resultName] = a.value, n.next = t.nextLoc, "return" !== n.method && (n.method = "next", n.arg = e), n.delegate = null, y) : a : (n.method = "throw", n.arg = new TypeError("iterator result is not an object"), n.delegate = null, y)
        }

        function R(e) {
          var t = {
            tryLoc: e[0]
          };
          1 in e && (t.catchLoc = e[1]), 2 in e && (t.finallyLoc = e[2], t.afterLoc = e[3]), this.tryEntries.push(t)
        }

        function P(e) {
          var t = e.completion || {};
          t.type = "normal", delete t.arg, e.completion = t
        }

        function I(e) {
          this.tryEntries = [{
            tryLoc: "root"
          }], e.forEach(R, this), this.reset(!0)
        }

        function N(t) {
          if (t || "" === t) {
            var n = t[c];
            if (n) return n.call(t);
            if ("function" == typeof t.next) return t;
            if (!isNaN(t.length)) {
              var r = -1,
                a = function n() {
                  for (; ++r < t.length;)
                    if (i.call(t, r)) return n.value = t[r], n.done = !1, n;
                  return n.value = e, n.done = !0, n
                };
              return a.next = a
            }
          }
          throw new TypeError(o(t) + " is not iterable")
        }
        return x.prototype = k, a(S, "constructor", {
          value: k,
          configurable: !0
        }), a(k, "constructor", {
          value: x,
          configurable: !0
        }), x.displayName = p(k, u, "GeneratorFunction"), t.isGeneratorFunction = function(e) {
          var t = "function" == typeof e && e.constructor;
          return !!t && (t === x || "GeneratorFunction" === (t.displayName || t.name))
        }, t.mark = function(e) {
          return Object.setPrototypeOf ? Object.setPrototypeOf(e, k) : (e.__proto__ = k, p(e, u, "GeneratorFunction")), e.prototype = Object.create(S), e
        }, t.awrap = function(e) {
          return {
            __await: e
          }
        }, E(A.prototype), p(A.prototype, l, (function() {
          return this
        })), t.AsyncIterator = A, t.async = function(e, n, r, o, i) {
          void 0 === i && (i = Promise);
          var a = new A(d(e, n, r, o), i);
          return t.isGeneratorFunction(n) ? a : a.next().then((function(e) {
            return e.done ? e.value : a.next()
          }))
        }, E(S), p(S, u, "Generator"), p(S, c, (function() {
          return this
        })), p(S, "toString", (function() {
          return "[object Generator]"
        })), t.keys = function(e) {
          var t = Object(e),
            n = [];
          for (var r in t) n.push(r);
          return n.reverse(),
            function e() {
              for (; n.length;) {
                var r = n.pop();
                if (r in t) return e.value = r, e.done = !1, e
              }
              return e.done = !0, e
            }
        }, t.values = N, I.prototype = {
          constructor: I,
          reset: function(t) {
            if (this.prev = 0, this.next = 0, this.sent = this._sent = e, this.done = !1, this.delegate = null, this.method = "next", this.arg = e, this.tryEntries.forEach(P), !t)
              for (var n in this) "t" === n.charAt(0) && i.call(this, n) && !isNaN(+n.slice(1)) && (this[n] = e)
          },
          stop: function() {
            this.done = !0;
            var e = this.tryEntries[0].completion;
            if ("throw" === e.type) throw e.arg;
            return this.rval
          },
          dispatchException: function(t) {
            if (this.done) throw t;
            var n = this;

            function r(r, o) {
              return s.type = "throw", s.arg = t, n.next = r, o && (n.method = "next", n.arg = e), !!o
            }
            for (var o = this.tryEntries.length - 1; o >= 0; --o) {
              var a = this.tryEntries[o],
                s = a.completion;
              if ("root" === a.tryLoc) return r("end");
              if (a.tryLoc <= this.prev) {
                var c = i.call(a, "catchLoc"),
                  l = i.call(a, "finallyLoc");
                if (c && l) {
                  if (this.prev < a.catchLoc) return r(a.catchLoc, !0);
                  if (this.prev < a.finallyLoc) return r(a.finallyLoc)
                } else if (c) {
                  if (this.prev < a.catchLoc) return r(a.catchLoc, !0)
                } else {
                  if (!l) throw new Error("try statement without catch or finally");
                  if (this.prev < a.finallyLoc) return r(a.finallyLoc)
                }
              }
            }
          },
          abrupt: function(e, t) {
            for (var n = this.tryEntries.length - 1; n >= 0; --n) {
              var r = this.tryEntries[n];
              if (r.tryLoc <= this.prev && i.call(r, "finallyLoc") && this.prev < r.finallyLoc) {
                var o = r;
                break
              }
            }
            o && ("break" === e || "continue" === e) && o.tryLoc <= t && t <= o.finallyLoc && (o = null);
            var a = o ? o.completion : {};
            return a.type = e, a.arg = t, o ? (this.method = "next", this.next = o.finallyLoc, y) : this.complete(a)
          },
          complete: function(e, t) {
            if ("throw" === e.type) throw e.arg;
            return "break" === e.type || "continue" === e.type ? this.next = e.arg : "return" === e.type ? (this.rval = this.arg = e.arg, this.method = "return", this.next = "end") : "normal" === e.type && t && (this.next = t), y
          },
          finish: function(e) {
            for (var t = this.tryEntries.length - 1; t >= 0; --t) {
              var n = this.tryEntries[t];
              if (n.finallyLoc === e) return this.complete(n.completion, n.afterLoc), P(n), y
            }
          },
          catch: function(e) {
            for (var t = this.tryEntries.length - 1; t >= 0; --t) {
              var n = this.tryEntries[t];
              if (n.tryLoc === e) {
                var r = n.completion;
                if ("throw" === r.type) {
                  var o = r.arg;
                  P(n)
                }
                return o
              }
            }
            throw new Error("illegal catch attempt")
          },
          delegateYield: function(t, n, r) {
            return this.delegate = {
              iterator: N(t),
              resultName: n,
              nextLoc: r
            }, "next" === this.method && (this.arg = e), y
          }
        }, t
      }

      function o(e) {
        return (o = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(e) {
          return typeof e
        } : function(e) {
          return e && "function" == typeof Symbol && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e
        })(e)
      }

      function i(e, t, n, r, o, i, a) {
        try {
          var s = e[i](a),
            c = s.value
        } catch (e) {
          return void n(e)
        }
        s.done ? t(c) : Promise.resolve(c).then(r, o)
      }

      function a(e) {
        return function() {
          var t = this,
            n = arguments;
          return new Promise((function(r, o) {
            var a = e.apply(t, n);

            function s(e) {
              i(a, r, o, s, c, "next", e)
            }

            function c(e) {
              i(a, r, o, s, c, "throw", e)
            }
            s(void 0)
          }))
        }
      }
      var s = n(8),
        c = n(31),
        l = n(7).EventProxy,
        u = n(0),
        p = n(5);

      function d(e, t) {
        var n = e.TaskId,
          r = e.Bucket,
          o = e.Region,
          i = e.Key,
          a = e.StorageClass,
          p = this,
          d = {},
          m = e.FileSize,
          g = e.SliceSize,
          v = Math.ceil(m / g),
          y = 0,
          b = u.throttleOnProgress.call(p, m, e.onHashProgress),
          x = new l;
        x.on("error", (function(e) {
          if (p._isRunningTask(n)) return t(e)
        })), x.on("upload_id_available", (function(e) {
          var n = {},
            r = [];
          u.each(e.PartList, (function(e) {
            n[e.PartNumber] = e
          }));
          for (var o = 1; o <= v; o++) {
            var i = n[o];
            i ? (i.PartNumber = o, i.Uploaded = !0) : i = {
              PartNumber: o,
              ETag: null,
              Uploaded: !1
            }, r.push(i)
          }
          e.PartList = r, t(null, e)
        })), x.on("no_available_upload_id", (function() {
          if (p._isRunningTask(n)) {
            var s = u.extend({
              Bucket: r,
              Region: o,
              Key: i,
              Headers: u.clone(e.Headers),
              Query: u.clone(e.Query),
              StorageClass: a,
              calledBySdk: "sliceUploadFile",
              tracker: e.tracker
            }, e);
            p.multipartInit(s, (function(e, r) {
              if (p._isRunningTask(n)) {
                if (e) return x.emit("error", e);
                var o = r.UploadId;
                if (!o) return t({
                  Message: "no upload id"
                });
                x.emit("upload_id_available", {
                  UploadId: o,
                  PartList: []
                })
              }
            }))
          }
        })), x.on("has_and_check_upload_id", (function(t) {
          t = t.reverse(), c.eachLimit(t, 1, (function(t, a) {
            p._isRunningTask(n) && (s.using[t] ? a() : h.call(p, {
              Bucket: r,
              Region: o,
              Key: i,
              UploadId: t,
              tracker: e.tracker
            }, (function(r, o) {
              if (p._isRunningTask(n)) {
                if (r) return s.removeUsing(t), x.emit("error", r);
                var i = o.PartList;
                i.forEach((function(e) {
                    e.PartNumber *= 1, e.Size *= 1, e.ETag = e.ETag || ""
                  })),
                  function(t, n) {
                    var r = t.length;
                    0 === r ? n(null, !0) : r > v || r > 1 && Math.max(t[0].Size, t[1].Size) !== g ? n(null, !1) : function o(i) {
                      if (i < r) {
                        var a = t[i];
                        s = a.PartNumber, c = function(e, t) {
                          t && t.ETag === a.ETag && t.Size === a.Size ? o(i + 1) : n(null, !1)
                        }, l = g * (s - 1), p = Math.min(l + g, m), f = p - l, d[s] ? c(0, {
                          PartNumber: s,
                          ETag: d[s],
                          Size: f
                        }) : u.fileSlice(e.FilePath, l, p, (function(e) {
                          try {
                            var t = u.getFileMd5(e)
                          } catch (e) {
                            return c()
                          }
                          var n = '"' + t + '"';
                          d[s] = n, y += f, c(0, {
                            PartNumber: s,
                            ETag: n,
                            Size: f
                          }), b({
                            loaded: y,
                            total: m
                          })
                        }))
                      } else n(null, !0);
                      var s, c, l, p, f
                    }(0)
                  }(i, (function(e, r) {
                    if (p._isRunningTask(n)) return e ? x.emit("error", e) : void(r ? a({
                      UploadId: t,
                      PartList: i
                    }) : a())
                  }))
              }
            })))
          }), (function(e) {
            p._isRunningTask(n) && (b(null, !0), e && e.UploadId ? x.emit("upload_id_available", e) : x.emit("no_available_upload_id"))
          }))
        })), x.on("seek_local_avail_upload_id", (function(t) {
          var a = s.getFileId(e.FileStat, e.ChunkSize, r, i),
            c = s.getUploadIdList(a);
          a && c ? function a(l) {
            if (l >= c.length) x.emit("has_and_check_upload_id", t);
            else {
              var d = c[l];
              if (!u.isInArray(t, d)) return s.removeUploadId(d), void a(l + 1);
              s.using[d] ? a(l + 1) : h.call(p, {
                Bucket: r,
                Region: o,
                Key: i,
                UploadId: d,
                tracker: e.tracker
              }, (function(e, t) {
                p._isRunningTask(n) && (e ? (s.removeUploadId(d), a(l + 1)) : x.emit("upload_id_available", {
                  UploadId: d,
                  PartList: t.PartList
                }))
              }))
            }
          }(0) : x.emit("has_and_check_upload_id", t)
        })), x.on("get_remote_upload_id_list", (function() {
          f.call(p, {
            Bucket: r,
            Region: o,
            Key: i,
            tracker: e.tracker
          }, (function(t, o) {
            if (p._isRunningTask(n)) {
              if (t) return x.emit("error", t);
              var c = u.filter(o.UploadList, (function(e) {
                return e.Key === i && (!a || e.StorageClass.toUpperCase() === a.toUpperCase())
              })).reverse().map((function(e) {
                return e.UploadId || e.UploadID
              }));
              if (c.length) x.emit("seek_local_avail_upload_id", c);
              else {
                var l, d = s.getFileId(e.FileStat, e.ChunkSize, r, i);
                d && (l = s.getUploadIdList(d)) && u.each(l, (function(e) {
                  s.removeUploadId(e)
                })), x.emit("no_available_upload_id")
              }
            }
          }))
        })), x.emit("get_remote_upload_id_list")
      }

      function f(e, t) {
        var n = this,
          r = [],
          o = {
            Bucket: e.Bucket,
            Region: e.Region,
            Prefix: e.Key,
            calledBySdk: e.calledBySdk || "sliceUploadFile",
            tracker: e.tracker
          };
        ! function e() {
          n.multipartList(o, (function(n, i) {
            if (n) return t(n);
            r.push.apply(r, i.Upload || []), "true" === i.IsTruncated ? (o.KeyMarker = i.NextKeyMarker, o.UploadIdMarker = i.NextUploadIdMarker, e()) : t(null, {
              UploadList: r
            })
          }))
        }()
      }

      function h(e, t) {
        var n = this,
          r = [],
          o = {
            Bucket: e.Bucket,
            Region: e.Region,
            Key: e.Key,
            UploadId: e.UploadId,
            calledBySdk: "sliceUploadFile",
            tracker: e.tracker
          };
        ! function e() {
          n.multipartListPart(o, (function(n, i) {
            if (n) return t(n);
            r.push.apply(r, i.Part || []), "true" === i.IsTruncated ? (o.PartNumberMarker = i.NextPartNumberMarker, e()) : t(null, {
              PartList: r
            })
          }))
        }()
      }

      function m(e, t) {
        var n = this,
          r = e.TaskId,
          o = e.Bucket,
          i = e.Region,
          a = e.Key,
          s = e.UploadData,
          l = e.FileSize,
          p = e.SliceSize,
          d = Math.min(e.AsyncLimit || n.options.ChunkParallelLimit || 1, 256),
          f = e.FilePath,
          h = Math.ceil(l / p),
          m = 0,
          v = e.ServerSideEncryption,
          y = u.filter(s.PartList, (function(e) {
            return e.Uploaded && (m += e.PartNumber >= h && l % p || p), !e.Uploaded
          })),
          b = e.onProgress;
        c.eachLimit(y, d, (function(t, c) {
          if (n._isRunningTask(r)) {
            var u = t.PartNumber,
              d = Math.min(l, t.PartNumber * p) - (t.PartNumber - 1) * p,
              h = 0;
            g.call(n, {
              TaskId: r,
              Bucket: o,
              Region: i,
              Key: a,
              SliceSize: p,
              FileSize: l,
              PartNumber: u,
              ServerSideEncryption: v,
              FilePath: f,
              UploadData: s,
              onProgress: function(e) {
                m += e.loaded - h, h = e.loaded, b({
                  loaded: m,
                  total: l
                })
              },
              tracker: e.tracker
            }, (function(e, o) {
              n._isRunningTask(r) && (e ? m -= h : (m += d - h, t.ETag = o.ETag), b({
                loaded: m,
                total: l
              }), c(e || null, o))
            }))
          }
        }), (function(e) {
          if (n._isRunningTask(r)) return e ? t(e) : void t(null, {
            UploadId: s.UploadId,
            SliceList: s.PartList
          })
        }))
      }

      function g(e, t) {
        var n = this,
          r = e.TaskId,
          o = e.Bucket,
          i = e.Region,
          a = e.Key,
          s = e.FileSize,
          l = e.FilePath,
          p = 1 * e.PartNumber,
          d = e.SliceSize,
          f = e.ServerSideEncryption,
          h = e.UploadData,
          m = n.options.ChunkRetryTimes + 1,
          g = e.Headers || {},
          v = d * (p - 1),
          y = d,
          b = v + d;
        b > s && (y = (b = s) - v);
        var x = ["x-cos-traffic-limit", "x-cos-mime-limit"],
          k = {};
        u.each(g, (function(e, t) {
          x.indexOf(t) > -1 && (k[t] = e)
        })), u.fileSlice(l, v, b, (function(s) {
          var l = u.getFileMd5(s),
            d = l ? u.binaryBase64(l) : null,
            g = h.PartList[p - 1];
          c.retry(m, (function(t) {
            n._isRunningTask(r) && n.multipartUpload({
              TaskId: r,
              Bucket: o,
              Region: i,
              Key: a,
              ContentLength: y,
              PartNumber: p,
              UploadId: h.UploadId,
              ServerSideEncryption: f,
              Body: s,
              Headers: k,
              onProgress: e.onProgress,
              ContentMD5: d,
              calledBySdk: "sliceUploadFile",
              tracker: e.tracker
            }, (function(e, o) {
              if (n._isRunningTask(r)) return e ? t(e) : (g.Uploaded = !0, t(null, o))
            }))
          }), (function(e, o) {
            if (n._isRunningTask(r)) return t(e, o)
          }))
        }))
      }

      function v(e, t) {
        var n = e.Bucket,
          r = e.Region,
          o = e.Key,
          i = e.UploadId,
          a = e.SliceList,
          s = this,
          l = this.options.ChunkRetryTimes + 1,
          u = a.map((function(e) {
            return {
              PartNumber: e.PartNumber,
              ETag: e.ETag
            }
          }));
        c.retry(l, (function(t) {
          s.multipartComplete({
            Bucket: n,
            Region: r,
            Key: o,
            UploadId: i,
            Parts: u,
            calledBySdk: "sliceUploadFile",
            tracker: e.tracker
          }, t)
        }), (function(e, n) {
          t(e, n)
        }))
      }

      function y(e, t) {
        var n = e.Bucket,
          r = e.Region,
          o = e.Key,
          i = e.AbortArray,
          a = e.AsyncLimit || 1,
          s = this,
          l = 0,
          u = new Array(i.length);
        c.eachLimit(i, a, (function(t, i) {
          var a = l;
          if (o && o !== t.Key) return u[a] = {
            error: {
              KeyNotMatch: !0
            }
          }, void i(null);
          var c = t.UploadId || t.UploadID;
          s.multipartAbort({
            Bucket: n,
            Region: r,
            Key: t.Key,
            Headers: e.Headers,
            UploadId: c
          }, (function(e) {
            var o = {
              Bucket: n,
              Region: r,
              Key: t.Key,
              UploadId: c
            };
            u[a] = {
              error: e,
              task: o
            }, i(null)
          })), l++
        }), (function(e) {
          if (e) return t(e);
          for (var n = [], r = [], o = 0, i = u.length; o < i; o++) {
            var a = u[o];
            a.task && (a.error ? r.push(a.task) : n.push(a.task))
          }
          return t(null, {
            successList: n,
            errorList: r
          })
        }))
      }

      function b() {
        return (b = a(r().mark((function e(t, n) {
          var i, a, s, c, l, d, f, h, m, g, v;
          return r().wrap((function(e) {
            for (;;) switch (e.prev = e.next) {
              case 0:
                return i = this, a = void 0 === t.SliceSize ? i.options.SliceSize : t.SliceSize, s = [], e.prev = 3, e.next = 6, u.getFileSizeByPath(t.FilePath);
              case 6:
                c = e.sent, e.next = 12;
                break;
              case 9:
                e.prev = 9, e.t0 = e.catch(3), n({
                  error: e.t0
                });
              case 12:
                l = {
                  TaskId: ""
                }, i.options.EnableTracker && (d = i.options.UseAccelerate || "string" == typeof i.options.Domain && i.options.Domain.includes("accelerate."), t.tracker = new p({
                  bucket: t.Bucket,
                  region: t.Region,
                  apiName: "uploadFile",
                  fileKey: t.Key,
                  fileSize: c,
                  accelerate: d,
                  deepTracker: i.options.DeepTracker,
                  customId: i.options.CustomId,
                  delay: i.options.TrackerDelay
                })), u.each(t, (function(e, t) {
                  "object" !== o(e) && "function" != typeof e && (l[t] = e)
                })), f = t.onTaskReady, t.onTaskReady = function(e) {
                  l.TaskId = e, f && f(e)
                }, h = t.onFileFinish, m = function(e, r) {
                  t.tracker && t.tracker.formatResult(e, r), h && h(e, r, l), n && n(e, r)
                }, g = "postObject" === i.options.SimpleUploadMethod ? "postObject" : "putObject", v = c > a ? "sliceUploadFile" : g, s.push({
                  api: v,
                  params: t,
                  callback: m
                }), i._addTasks(s);
              case 23:
              case "end":
                return e.stop()
            }
          }), e, this, [
            [3, 9]
          ])
        })))).apply(this, arguments)
      }

      function x() {
        return x = a(r().mark((function e(t, n) {
          var i, s, c, l, d, f, h, m, g, v, y;
          return r().wrap((function(e) {
            for (;;) switch (e.prev = e.next) {
              case 0:
                return i = this, s = void 0 === t.SliceSize ? i.options.SliceSize : t.SliceSize, c = 0, l = 0, d = u.throttleOnProgress.call(i, l, t.onProgress), f = t.files.length, h = t.onFileFinish, m = Array(f), g = function(e, t, r) {
                  d(null, !0), h && h(e, t, r), m[r.Index] = {
                    options: r,
                    error: e,
                    data: t
                  }, --f <= 0 && n && n(null, {
                    files: m
                  })
                }, v = [], y = function() {
                  return t.files.map((function(e, t) {
                    return new Promise((n = a(r().mark((function n(a) {
                      var f, h, m, y, b, x, k, _, w, C;
                      return r().wrap((function(n) {
                        for (;;) switch (n.prev = n.next) {
                          case 0:
                            return f = 0, n.prev = 1, n.next = 4, u.getFileSizeByPath(e.FilePath);
                          case 4:
                            f = n.sent, n.next = 9;
                            break;
                          case 7:
                            n.prev = 7, n.t0 = n.catch(1);
                          case 9:
                            h = {
                              Index: t,
                              TaskId: ""
                            }, c += f, i.options.EnableTracker && (m = i.options.UseAccelerate || "string" == typeof i.options.Domain && i.options.Domain.includes("accelerate."), e.tracker = new p({
                              bucket: e.Bucket,
                              region: e.Region,
                              apiName: "uploadFiles",
                              fileKey: e.Key,
                              fileSize: f,
                              accelerate: m,
                              deepTracker: i.options.DeepTracker,
                              customId: i.options.CustomId,
                              delay: i.options.TrackerDelay
                            })), u.each(e, (function(e, t) {
                              "object" !== o(e) && "function" != typeof e && (h[t] = e)
                            })), y = e.onTaskReady, e.onTaskReady = function(e) {
                              h.TaskId = e, y && y(e)
                            }, b = 0, x = e.onProgress, e.onProgress = function(e) {
                              l = l - b + e.loaded, b = e.loaded, x && x(e), d({
                                loaded: l,
                                total: c
                              })
                            }, k = e.onFileFinish, _ = function(t, n) {
                              e.tracker && e.tracker.formatResult(t, n), k && k(t, n), g && g(t, n, h)
                            }, w = "postObject" === i.options.SimpleUploadMethod ? "postObject" : "putObject", C = f > s ? "sliceUploadFile" : w, v.push({
                              api: C,
                              params: e,
                              callback: _
                            }), a(!0);
                          case 24:
                          case "end":
                            return n.stop()
                        }
                      }), n, null, [
                        [1, 7]
                      ])
                    }))), function(e) {
                      return n.apply(this, arguments)
                    }));
                    var n
                  }))
                }, e.next = 13, Promise.all(y());
              case 13:
                i._addTasks(v);
              case 14:
              case "end":
                return e.stop()
            }
          }), e, this)
        }))), x.apply(this, arguments)
      }

      function k(e, t) {
        var n = e.TaskId,
          r = e.Bucket,
          o = e.Region,
          i = e.Key,
          a = e.CopySource,
          s = e.UploadId,
          l = 1 * e.PartNumber,
          u = e.CopySourceRange,
          p = this.options.ChunkRetryTimes + 1,
          d = this;
        c.retry(p, (function(t) {
          d.uploadPartCopy({
            TaskId: n,
            Bucket: r,
            Region: o,
            Key: i,
            CopySource: a,
            UploadId: s,
            PartNumber: l,
            CopySourceRange: u,
            onProgress: e.onProgress
          }, (function(e, n) {
            t(e || null, n)
          }))
        }), (function(e, n) {
          return t(e, n)
        }))
      }
      var _ = {
        sliceUploadFile: function(e, t) {
          var n = this;
          if (!u.canFileSlice()) return e.SkipTask = !0, void("postObject" === n.options.SimpleUploadMethod ? n.postObject(e, t) : n.putObject(e, t));
          var r, o, i = new l,
            a = e.TaskId,
            c = e.Bucket,
            p = e.Region,
            f = e.Key,
            h = e.FilePath,
            g = e.ChunkSize || e.SliceSize || n.options.ChunkSize,
            y = e.AsyncLimit,
            b = e.StorageClass,
            x = e.ServerSideEncryption,
            k = e.onHashProgress,
            _ = e.tracker;
          _ && _.setParams({
              chunkSize: g
            }), i.on("error", (function(r) {
              if (n._isRunningTask(a)) {
                var o = {
                  UploadId: e.UploadData.UploadId || "",
                  err: r,
                  error: r
                };
                return t(o)
              }
            })), i.on("upload_complete", (function(n) {
              var r = u.extend({
                UploadId: e.UploadData.UploadId || ""
              }, n);
              t(null, r)
            })), i.on("upload_slice_complete", (function(e) {
              v.call(n, {
                Bucket: c,
                Region: p,
                Key: f,
                UploadId: e.UploadId,
                SliceList: e.SliceList,
                tracker: _
              }, (function(t, c) {
                if (n._isRunningTask(a)) {
                  if (s.removeUsing(e.UploadId), t) return o(null, !0), i.emit("error", t);
                  s.removeUploadId(e.UploadId), o({
                    loaded: r,
                    total: r
                  }, !0), i.emit("upload_complete", c)
                }
              }))
            })), i.on("get_upload_data_finish", (function(t) {
              var l = s.getFileId(e.FileStat, e.ChunkSize, c, f);
              l && s.saveUploadId(l, t.UploadId, n.options.UploadIdCacheLimit), s.setUsing(t.UploadId), o(null, !0), m.call(n, {
                TaskId: a,
                Bucket: c,
                Region: p,
                Key: f,
                FilePath: h,
                FileSize: r,
                SliceSize: g,
                AsyncLimit: y,
                ServerSideEncryption: x,
                UploadData: t,
                onProgress: o,
                tracker: _
              }, (function(e, t) {
                if (n._isRunningTask(a)) return e ? (o(null, !0), i.emit("error", e)) : void i.emit("upload_slice_complete", t)
              }))
            })), i.on("get_file_size_finish", (function() {
              if (o = u.throttleOnProgress.call(n, r, e.onProgress), e.UploadData.UploadId) i.emit("get_upload_data_finish", e.UploadData);
              else {
                var t = u.extend({
                  TaskId: a,
                  Bucket: c,
                  Region: p,
                  Key: f,
                  Headers: e.Headers,
                  StorageClass: b,
                  FilePath: h,
                  FileSize: r,
                  SliceSize: g,
                  onHashProgress: k,
                  tracker: _
                }, e);
                t.FileSize = r, d.call(n, t, (function(t, r) {
                  if (n._isRunningTask(a)) {
                    if (t) return i.emit("error", t);
                    e.UploadData.UploadId = r.UploadId, e.UploadData.PartList = r.PartList, i.emit("get_upload_data_finish", e.UploadData)
                  }
                }))
              }
            })), r = e.ContentLength, delete e.ContentLength, !e.Headers && (e.Headers = {}), u.each(e.Headers, (function(t, n) {
              "content-length" === n.toLowerCase() && delete e.Headers[n]
            })),
            function() {
              for (var t = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 5120], o = 1048576, i = 0; i < t.length && !(r / (o = 1024 * t[i] * 1024) <= n.options.MaxPartNumber); i++);
              e.ChunkSize = e.SliceSize = g = Math.max(g, o)
            }(), 0 === r ? (e.Body = "", e.ContentLength = 0, e.SkipTask = !0, n.putObject(e, (function(e, n) {
              if (e) return t(e);
              t(null, n)
            }))) : i.emit("get_file_size_finish")
        },
        abortUploadTask: function(e, t) {
          var n = e.Bucket,
            r = e.Region,
            o = e.Key,
            i = e.UploadId,
            a = e.Level || "task",
            s = e.AsyncLimit,
            c = this,
            u = new l;
          if (u.on("error", (function(e) {
              return t(e)
            })), u.on("get_abort_array", (function(i) {
              y.call(c, {
                Bucket: n,
                Region: r,
                Key: o,
                Headers: e.Headers,
                AsyncLimit: s,
                AbortArray: i
              }, (function(e, n) {
                if (e) return t(e);
                t(null, n)
              }))
            })), "bucket" === a) f.call(c, {
            Bucket: n,
            Region: r,
            calledBySdk: "abortUploadTask"
          }, (function(e, n) {
            if (e) return t(e);
            u.emit("get_abort_array", n.UploadList || [])
          }));
          else if ("file" === a) {
            if (!o) return t({
              error: "abort_upload_task_no_key"
            });
            f.call(c, {
              Bucket: n,
              Region: r,
              Key: o,
              calledBySdk: "abortUploadTask"
            }, (function(e, n) {
              if (e) return t(e);
              u.emit("get_abort_array", n.UploadList || [])
            }))
          } else {
            if ("task" !== a) return t({
              error: "abort_unknown_level"
            });
            if (!i) return t({
              error: "abort_upload_task_no_id"
            });
            if (!o) return t({
              error: "abort_upload_task_no_key"
            });
            u.emit("get_abort_array", [{
              Key: o,
              UploadId: i
            }])
          }
        },
        uploadFile: function(e, t) {
          return b.apply(this, arguments)
        },
        uploadFiles: function(e, t) {
          return x.apply(this, arguments)
        },
        sliceCopyFile: function(e, t) {
          var n = new l,
            r = this,
            o = e.Bucket,
            i = e.Region,
            a = e.Key,
            p = e.CopySource,
            d = u.getSourceParams.call(this, p);
          if (d) {
            var f = d.Bucket,
              m = d.Region,
              g = decodeURIComponent(d.Key),
              v = void 0 === e.CopySliceSize ? r.options.CopySliceSize : e.CopySliceSize;
            v = Math.max(0, v);
            var y, b, x = e.CopyChunkSize || this.options.CopyChunkSize,
              _ = this.options.CopyChunkParallelLimit,
              w = this.options.ChunkRetryTimes + 1,
              C = 0,
              S = 0,
              E = {},
              A = {},
              O = {};
            n.on("copy_slice_complete", (function(n) {
              u.each(e.Headers, (function(e, t) {
                t.toLowerCase().indexOf("x-cos-meta-")
              }));
              var l = u.map(n.PartList, (function(e) {
                return {
                  PartNumber: e.PartNumber,
                  ETag: e.ETag
                }
              }));
              c.retry(w, (function(e) {
                r.multipartComplete({
                  Bucket: o,
                  Region: i,
                  Key: a,
                  UploadId: n.UploadId,
                  Parts: l,
                  calledBySdk: "sliceCopyFile"
                }, e)
              }), (function(e, r) {
                if (s.removeUsing(n.UploadId), e) return b(null, !0), t(e);
                s.removeUploadId(n.UploadId), b({
                  loaded: y,
                  total: y
                }, !0), t(null, r)
              }))
            })), n.on("get_copy_data_finish", (function(e) {
              var l = s.getCopyFileId(p, E, x, o, a);
              l && s.saveUploadId(l, e.UploadId, r.options.UploadIdCacheLimit), s.setUsing(e.UploadId);
              var d = u.filter(e.PartList, (function(e) {
                return e.Uploaded && (S += e.PartNumber >= C && y % x || x), !e.Uploaded
              }));
              c.eachLimit(d, _, (function(t, n) {
                var s = t.PartNumber,
                  l = t.CopySourceRange,
                  u = t.end - t.start,
                  d = 0;
                c.retry(w, (function(t) {
                  k.call(r, {
                    Bucket: o,
                    Region: i,
                    Key: a,
                    CopySource: p,
                    UploadId: e.UploadId,
                    PartNumber: s,
                    CopySourceRange: l,
                    onProgress: function(e) {
                      S += e.loaded - d, d = e.loaded, b({
                        loaded: S,
                        total: y
                      })
                    }
                  }, t)
                }), (function(e, r) {
                  if (e) return n(e);
                  b({
                    loaded: S,
                    total: y
                  }), S += u - d, t.ETag = r.ETag, n(e || null, r)
                }))
              }), (function(r) {
                if (r) return s.removeUsing(e.UploadId), b(null, !0), t(r);
                n.emit("copy_slice_complete", e)
              }))
            })), n.on("get_chunk_size_finish", (function() {
              var c = function() {
                  r.multipartInit({
                    Bucket: o,
                    Region: i,
                    Key: a,
                    Headers: O
                  }, (function(r, o) {
                    if (r) return t(r);
                    e.UploadId = o.UploadId, n.emit("get_copy_data_finish", {
                      UploadId: e.UploadId,
                      PartList: e.PartList
                    })
                  }))
                },
                l = s.getCopyFileId(p, E, x, o, a),
                d = s.getUploadIdList(l);
              if (!l || !d) return c();
              ! function t(l) {
                if (l >= d.length) return c();
                var p = d[l];
                if (s.using[p]) return t(l + 1);
                h.call(r, {
                  Bucket: o,
                  Region: i,
                  Key: a,
                  UploadId: p
                }, (function(r, o) {
                  if (r) s.removeUploadId(p), t(l + 1);
                  else {
                    if (s.using[p]) return t(l + 1);
                    var i = {},
                      a = 0;
                    u.each(o.PartList, (function(e) {
                      var t = parseInt(e.Size),
                        n = a + t - 1;
                      i[e.PartNumber + "|" + a + "|" + n] = e.ETag, a += t
                    })), u.each(e.PartList, (function(e) {
                      var t = i[e.PartNumber + "|" + e.start + "|" + e.end];
                      t && (e.ETag = t, e.Uploaded = !0)
                    })), n.emit("get_copy_data_finish", {
                      UploadId: p,
                      PartList: e.PartList
                    })
                  }
                }))
              }(0)
            })), n.on("get_file_size_finish", (function() {
              var o;
              if (function() {
                  for (var t = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 5120], n = 1048576, o = 0; o < t.length && !(y / (n = 1024 * t[o] * 1024) <= r.options.MaxPartNumber); o++);
                  e.ChunkSize = x = Math.max(x, n), C = Math.ceil(y / x);
                  for (var i = [], a = 1; a <= C; a++) {
                    var s = (a - 1) * x,
                      c = a * x < y ? a * x - 1 : y - 1,
                      l = {
                        PartNumber: a,
                        start: s,
                        end: c,
                        CopySourceRange: "bytes=" + s + "-" + c
                      };
                    i.push(l)
                  }
                  e.PartList = i
                }(), (o = "Replaced" === e.Headers["x-cos-metadata-directive"] ? e.Headers : A)["x-cos-storage-class"] = e.Headers["x-cos-storage-class"] || A["x-cos-storage-class"], o = u.clearKey(o), "ARCHIVE" === A["x-cos-storage-class"] || "DEEP_ARCHIVE" === A["x-cos-storage-class"]) {
                var i = A["x-cos-restore"];
                if (!i || 'ongoing-request="true"' === i) return void t({
                  error: "Unrestored archive object is not allowed to be copied"
                })
              }
              delete o["x-cos-copy-source"], delete o["x-cos-metadata-directive"], delete o["x-cos-copy-source-If-Modified-Since"], delete o["x-cos-copy-source-If-Unmodified-Since"], delete o["x-cos-copy-source-If-Match"], delete o["x-cos-copy-source-If-None-Match"], n.emit("get_chunk_size_finish")
            })), r.headObject({
              Bucket: f,
              Region: m,
              Key: g
            }, (function(o, i) {
              if (o) o.statusCode && 404 === o.statusCode ? t({
                ErrorStatus: g + " Not Exist"
              }) : t(o);
              else if (void 0 !== (y = e.FileSize = i.headers["content-length"]) && y)
                if (b = u.throttleOnProgress.call(r, y, e.onProgress), y <= v) e.Headers["x-cos-metadata-directive"] || (e.Headers["x-cos-metadata-directive"] = "Copy"), r.putObjectCopy(e, (function(e, n) {
                  if (e) return b(null, !0), t(e);
                  b({
                    loaded: y,
                    total: y
                  }, !0), t(e, n)
                }));
                else {
                  var a = i.headers;
                  E = a, A = {
                    "Cache-Control": a["cache-control"],
                    "Content-Disposition": a["content-disposition"],
                    "Content-Encoding": a["content-encoding"],
                    "Content-Type": a["content-type"],
                    Expires: a.expires,
                    "x-cos-storage-class": a["x-cos-storage-class"]
                  }, u.each(a, (function(e, t) {
                    0 === t.indexOf("x-cos-meta-") && t.length > 11 && (A[t] = e)
                  })), n.emit("get_file_size_finish")
                }
              else t({
                error: 'get Content-Length error, please add "Content-Length" to CORS ExposeHeader setting.'
              })
            }))
          } else t({
            error: "CopySource format error"
          })
        }
      };
      e.exports.init = function(e, t) {
        t.transferToTaskMethod(_, "sliceUploadFile"), u.each(_, (function(t, n) {
          e.prototype[n] = u.apiWrapper(n, t)
        }))
      }
    }, function(e, t) {
      e.exports = {
        eachLimit: function(e, t, n, r) {
          if (r = r || function() {}, !e.length || t <= 0) return r();
          var o = 0,
            i = 0,
            a = 0;
          ! function s() {
            if (o >= e.length) return r();
            for (; a < t && i < e.length;) a += 1, n(e[(i += 1) - 1], (function(t) {
              t ? (r(t), r = function() {}) : (a -= 1, (o += 1) >= e.length ? r() : s())
            }))
          }()
        },
        retry: function(e, t, n) {
          e < 1 ? n() : function r(o) {
            t((function(t, i) {
              t && o < e ? r(o + 1) : n(t, i)
            }))
          }(1)
        }
      }
    }])
  }, module.exports = t2()
})(cosWxSdkV5_min);
var Cos = getDefaultExportFromCjs(cosWxSdkV5_min.exports);
let activeEffectScope;

function recordEffectScope(e, t = activeEffectScope) {
  t && t.active && t.effects.push(e)
}
const createDep = e => {
    const t = new Set(e);
    return t.w = 0, t.n = 0, t
  },
  wasTracked = e => (e.w & trackOpBit) > 0,
  newTracked = e => (e.n & trackOpBit) > 0,
  initDepMarkers = ({
    deps: e
  }) => {
    if (e.length)
      for (let t = 0; t < e.length; t++) e[t].w |= trackOpBit
  },
  finalizeDepMarkers = e => {
    const {
      deps: t
    } = e;
    if (t.length) {
      let n = 0;
      for (let r = 0; r < t.length; r++) {
        const o = t[r];
        wasTracked(o) && !newTracked(o) ? o.delete(e) : t[n++] = o, o.w &= ~trackOpBit, o.n &= ~trackOpBit
      }
      t.length = n
    }
  };
let effectTrackDepth = 0,
  trackOpBit = 1;
const maxMarkerBits = 30;
let activeEffect;
class ReactiveEffect {
  constructor(e, t = null, n) {
    this.fn = e, this.scheduler = t, this.active = !0, this.deps = [], this.parent = void 0, recordEffectScope(this, n)
  }
  run() {
    if (!this.active) return this.fn();
    let e = activeEffect,
      t = shouldTrack;
    for (; e;) {
      if (e === this) return;
      e = e.parent
    }
    try {
      return this.parent = activeEffect, activeEffect = this, shouldTrack = !0, trackOpBit = 1 << ++effectTrackDepth, effectTrackDepth <= maxMarkerBits ? initDepMarkers(this) : cleanupEffect(this), this.fn()
    } finally {
      effectTrackDepth <= maxMarkerBits && finalizeDepMarkers(this), trackOpBit = 1 << --effectTrackDepth, activeEffect = this.parent, shouldTrack = t, this.parent = void 0, this.deferStop && this.stop()
    }
  }
  stop() {
    activeEffect === this ? this.deferStop = !0 : this.active && (cleanupEffect(this), this.onStop && this.onStop(), this.active = !1)
  }
}

function cleanupEffect(e) {
  const {
    deps: t
  } = e;
  if (t.length) {
    for (let n = 0; n < t.length; n++) t[n].delete(e);
    t.length = 0
  }
}
let shouldTrack = !0;

function trackEffects(e, t) {
  let n = !1;
  effectTrackDepth <= maxMarkerBits ? newTracked(e) || (e.n |= trackOpBit, n = !wasTracked(e)) : n = !e.has(activeEffect), n && (e.add(activeEffect), activeEffect.deps.push(e), activeEffect.onTrack && activeEffect.onTrack(Object.assign({
    effect: activeEffect
  }, t)))
}

function triggerEffects(e, t) {
  const n = isArray$3(e) ? e : [...e];
  for (const e of n) e.computed && triggerEffect(e, t);
  for (const e of n) e.computed || triggerEffect(e, t)
}

function triggerEffect(e, t) {
  (e !== activeEffect || e.allowRecurse) && (e.onTrigger && e.onTrigger(extend({
    effect: e
  }, t)), e.scheduler ? e.scheduler() : e.run())
}

function toRaw(e) {
  const t = e && e.__v_raw;
  return t ? toRaw(t) : e
}

function trackRefValue(e) {
  shouldTrack && activeEffect && trackEffects((e = toRaw(e)).dep || (e.dep = createDep()), {
    target: e,
    type: "get",
    key: "value"
  })
}

function triggerRefValue(e, t) {
  (e = toRaw(e)).dep && triggerEffects(e.dep, {
    target: e,
    type: "set",
    key: "value",
    newValue: t
  })
}
class ComputedRefImpl {
  constructor(e, t, n, r) {
    this._setter = t, this.dep = void 0, this.__v_isRef = !0, this._dirty = !0, this.effect = new ReactiveEffect(e, (() => {
      this._dirty || (this._dirty = !0, triggerRefValue(this))
    })), this.effect.computed = this, this.effect.active = this._cacheable = !r, this.__v_isReadonly = n
  }
  get value() {
    const e = toRaw(this);
    return trackRefValue(e), !e._dirty && e._cacheable || (e._dirty = !1, e._value = e.effect.run()), e._value
  }
  set value(e) {
    this._setter(e)
  }
}

function computed(e, t, n = !1) {
  let r, o;
  const i = isFunction(e);
  i ? (r = e, o = () => {
    console.warn("Write operation failed: computed value is readonly")
  }) : (r = e.get, o = e.set);
  const a = new ComputedRefImpl(r, o, i || !o, n);
  return t && !n && (a.effect.onTrack = t.onTrack, a.effect.onTrigger = t.onTrigger), a
}
exports.Base64 = Base64, exports.Cos = Cos, exports._export_sfc = _export_sfc, exports.computed = computed, exports.computed$1 = computed$1$1, exports.createSSRApp = createSSRApp, exports.defineComponent = defineComponent, exports.e = e, exports.f = f, exports.getCurrentInstance = getCurrentInstance, exports.index = index$1, exports.index$1 = index, exports.isRef = isRef, exports.lib = lib, exports.n = n, exports.nextTick = nextTick, exports.o = o, exports.onAddToFavorites = onAddToFavorites, exports.onBeforeMount = onBeforeMount, exports.onBeforeUnmount = onBeforeUnmount, exports.onHide = onHide, exports.onLaunch = onLaunch, exports.onLoad = onLoad, exports.onMounted = onMounted, exports.onPageScroll = onPageScroll, exports.onPullDownRefresh = onPullDownRefresh, exports.onReachBottom = onReachBottom, exports.onReady = onReady, exports.onShareAppMessage = onShareAppMessage, exports.onShareTimeline = onShareTimeline, exports.onShow = onShow, exports.onUnload = onUnload, exports.onUnmounted = onUnmounted, exports.p = p, exports.r = r, exports.reactive = reactive, exports.ref = ref, exports.resolveComponent = resolveComponent, exports.s = s, exports.sr = sr, exports.t = t, exports.unref = unref, exports.useSlots = useSlots, exports.w = w, exports.watch = watch;