const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');

function setup() {
  let token = 'account-a';
  const requests = [];
  const exports = {};
  const api = {
    session: () => token ? {token} : null,
    api: (path, method, data) => new Promise((resolve, reject) => requests.push({path, method, data, resolve, reject})),
  };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/services/notifications.ts', 'utf8'), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020},
  }).outputText, {exports, require: () => api});
  return {service: exports, requests, session: value => {token = value;}};
}

test('未读统计合并并发刷新，取消订阅后停止通知回调', async () => {
  const {service, requests} = setup();
  let changes = 0;
  const unsubscribe = service.subscribeNotifications(() => changes++);
  const first = service.refreshNotifications(), second = service.refreshNotifications();
  assert.equal(requests.length, 1);
  requests[0].resolve({unreadCount: 7, throughId: 8});
  await Promise.all([first, second]);
  assert.equal(service.unreadCount(), 7); assert.equal(changes, 1);
  unsubscribe();
  const next = service.refreshNotifications(true);
  requests[1].resolve({unreadCount: 3, throughId: 8}); await next;
  assert.equal(changes, 1);
});

test('已读提交后，迟到的旧统计不能把角标恢复为未读', async () => {
  const {service, requests} = setup();
  const old = service.refreshNotifications();
  const read = service.markNotificationsRead({throughId: 10});
  requests[1].resolve({unreadCount: 0, throughId: 10}); await read;
  requests[0].resolve({unreadCount: 10, throughId: 10}); await old;
  assert.equal(service.unreadCount(), 0);
});

test('退出和切换账号立即隔离角标，旧账号响应不能回写新账号', async () => {
  const {service, requests, session} = setup();
  const old = service.refreshNotifications();
  session('account-b'); assert.equal(service.unreadCount(), 0);
  const next = service.refreshNotifications();
  requests[1].resolve({unreadCount: 2, throughId: 99}); await next;
  requests[0].resolve({unreadCount: 8, throughId: 90}); await old;
  assert.equal(service.unreadCount(), 2);
  session(''); assert.equal(service.unreadCount(), 0);
});

function unreadHook() {
  let token = 'account-a', count = 4, cursor = 0;
  const states = [], effects = [], dependencies = [];
  const listeners = new Set(), timers = new Set(), exports = {};
  let shown, hidden;
  const react = {
    useState(initial) {
      const index = cursor++;
      if (!(index in states)) states[index] = typeof initial === 'function' ? initial() : initial;
      return [states[index], value => {states[index] = typeof value === 'function' ? value(states[index]) : value;}];
    },
    useRef(initial) {
      const index = cursor++;
      if (!(index in states)) states[index] = {current: initial};
      return states[index];
    },
    useEffect(effect, next) {
      const index = cursor++;
      if (!dependencies[index] || next.some((value, key) => value !== dependencies[index][key])) {
        dependencies[index] = next;
        effects.push(effect);
      }
    },
  };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/services/use-unread-count.ts', 'utf8'), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020},
  }).outputText, {
    exports,
    require(name) {
      if (name === 'react') return react;
      if (name === '@tarojs/taro') return {useDidShow: callback => {shown = callback;}, useDidHide: callback => {hidden = callback;}};
      if (name === './api') return {session: () => token ? {token} : null};
      if (name === './notifications') return {
        unreadCount: () => token ? count : 0,
        subscribeNotifications: listener => {listeners.add(listener); return () => listeners.delete(listener);},
        refreshNotifications: () => Promise.resolve(),
      };
      throw Error(`Unexpected dependency ${name}`);
    },
    setInterval: callback => {timers.add(callback); return callback;},
    clearInterval: callback => timers.delete(callback),
  });
  return {
    render: () => {cursor = 0; return exports.useUnreadCount();},
    flush: () => {for (const effect of effects.splice(0)) effect();},
    switchAccount: (value, unread) => {token = value; count = unread;},
    publish: unread => {count = unread; for (const listener of listeners) listener();},
    show: () => shown(), hide: () => hidden(),
    tick: () => {for (const callback of [...timers]) callback();},
    timers,
  };
}

test('铃铛切换账号的首帧隐藏旧账号数字，已读同步后立即更新', () => {
  const hook = unreadHook();
  assert.equal(hook.render(), 4); hook.flush();
  hook.switchAccount('account-b', 2);
  assert.equal(hook.render(), 0);
  hook.flush(); assert.equal(hook.render(), 2);
  hook.publish(0); assert.equal(hook.render(), 0);
  hook.hide(); assert.equal(hook.timers.size, 0);
  hook.show(); assert.equal(hook.timers.size, 1);
});

test('铃铛轮询发现会话失效时清除角标并停止轮询', () => {
  const hook = unreadHook();
  hook.render(); hook.flush();
  hook.switchAccount('', 0); hook.tick();
  assert.equal(hook.render(), 0);
  assert.equal(hook.timers.size, 0);
});
