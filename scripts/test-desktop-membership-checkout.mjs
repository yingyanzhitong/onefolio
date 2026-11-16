import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const requirePc = createRequire(path.resolve(root, '../onefolio-pc/package.json'));
const {chromium} = requirePc('playwright');
const output = path.join(root, 'backend/.tmp/desktop-membership-checkout');
await mkdir(output, {recursive: true});
const mocks = new Map([
  ['@tarojs/components', `import React from 'react';
    export const View=({children,...props})=>React.createElement('div',props,children);
    export const Button=({children,loading,openType,...props})=>React.createElement('button',props,children);`],
  ['@tarojs/taro', `export const useRouter=()=>({params:{plan:'2',home:'desktop-member'}});
    export default {reLaunch:value=>{window.__MOBILE_STATE__.navigation.push(value.url);return Promise.resolve();},showToast:value=>window.__MOBILE_STATE__.toasts.push(value),navigateTo:value=>{window.__MOBILE_STATE__.navigation.push(value.url);return Promise.resolve();}};`],
  ['../../services/payments', `export const pendingPaymentId=()=>'';
    export const getPaymentQuote=async productId=>{const s=window.__MOBILE_STATE__;s.quotes.push(productId);if(s.failQuote)throw Error('报价暂不可用');return {product:{productId},action:'upgrade',totalFen:17000,remainingMonths:12,expiresAt:1825632000,available:true};};
    export const buyProduct=async(...args)=>{window.__MOBILE_STATE__.purchases.push(args);return {status:'delivered'};};
    export const checkProductPayment=async()=>({status:'pending'});`],
  ['../../services/api', `export const session=()=>window.__MOBILE_STATE__.loggedIn?{homeId:'desktop-member'}:null;
    export const getAccount=async()=>({home:{id:window.__MOBILE_STATE__.accountId}});
    export const loginWithWechat=async()=>{window.__MOBILE_STATE__.loggedIn=true;window.__MOBILE_STATE__.logins++;};`],
  ['../../services/use-refresh-on-show', `import {useEffect} from 'react';export const useRefreshOnShow=(resources,refresh)=>useEffect(()=>{void refresh();},[]);`],
  ['../../services/profile', `export const profileFailure=error=>window.__MOBILE_STATE__.errors.push(error.message);`],
  ['../account/Agreement', `import React from 'react';export default function Agreement({accepted,onChange}){return React.createElement('input',{type:'checkbox',checked:accepted,onChange:event=>onChange(event.target.checked),'aria-label':'同意协议'});}`],
]);
const result = await build({stdin:{contents:`import React from 'react';import {createRoot} from 'react-dom/client';import Checkout from './src/packages/membership/checkout';createRoot(document.getElementById('app')).render(React.createElement(Checkout));`,resolveDir:root,loader:'tsx'},
  bundle:true,write:false,jsx:'automatic',platform:'browser',plugins:[{name:'isolated-mobile-services',setup(plugin){
    plugin.onResolve({filter:/.*/},args=>mocks.has(args.path)?{path:args.path,namespace:'mobile-mock'}:undefined);
    plugin.onLoad({filter:/.*/,namespace:'mobile-mock'},args=>({contents:mocks.get(args.path),loader:'js',resolveDir:root}));
    plugin.onLoad({filter:/\.scss$/},()=>({contents:'',loader:'js'}));
  }}]});
const server = createServer((request,response)=>{
  response.setHeader('content-type',request.url==='/bundle.js'?'text/javascript':'text/html');
  response.end(request.url==='/bundle.js'?result.outputFiles[0].text:'<!doctype html><div id="app"></div><script src="/bundle.js"></script>');
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser = await chromium.launch({channel:'chrome',headless:true});
const checks=[];
try {
  for(const scenario of ['payment','wrong-account','login','quote-error']){
    const context=await browser.newContext({viewport:{width:390,height:844}});
    await context.addInitScript(value=>{window.__MOBILE_STATE__=value;},{loggedIn:scenario!=='login',accountId:scenario==='wrong-account'?'other-account':'desktop-member',failQuote:scenario==='quote-error',quotes:[],purchases:[],navigation:[],toasts:[],logins:0,errors:[]});
    const page=await context.newPage();
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto(`http://127.0.0.1:${server.address().port}`);
    if(scenario==='login'){
      const login=page.getByRole('button',{name:'微信登录并继续',exact:true});
      await login.waitFor();assert(await login.isDisabled());
      await page.getByRole('checkbox',{name:'同意协议'}).check();await login.click();
      await page.getByRole('button',{name:'支付差价并升级',exact:true}).waitFor();
      assert.equal(await page.evaluate(()=>window.__MOBILE_STATE__.logins),1);
    }
    if(scenario==='payment'||scenario==='login'){
      const pay=page.getByRole('button',{name:'支付差价并升级',exact:true});
      await pay.waitFor();assert(await pay.isEnabled());
      assert((await page.locator('.checkout-price').innerText()).includes('170'));
      await pay.click();await page.waitForFunction(()=>window.__MOBILE_STATE__.purchases.length===1);
      assert.deepEqual(await page.evaluate(()=>window.__MOBILE_STATE__.purchases[0]),['vip_max_12m',17000,'desktop-member']);
      await page.getByText('支付完成，电脑端将同步更新会员状态。',{exact:true}).waitFor();
      assert.equal(await page.getByRole('button',{name:'支付差价并升级',exact:true}).count(),0);
    }else if(scenario==='wrong-account'){
      await page.getByText('请切换到电脑端的账号或工作台后重新扫码',{exact:true}).waitFor();
      await page.getByRole('button',{name:'切换工作台',exact:true}).click();
      assert.deepEqual(await page.evaluate(()=>window.__MOBILE_STATE__.quotes),[]);
      assert.deepEqual(await page.evaluate(()=>window.__MOBILE_STATE__.navigation),['/packages/collaboration/workspaces']);
    }else{
      await page.getByText('报价暂不可用',{exact:true}).waitFor();
      assert((await page.locator('.checkout-price').innerText()).includes('—'));
      assert(await page.getByRole('button',{name:'支付配置确认中',exact:true}).isDisabled());
    }
    assert.deepEqual(errors,[]);
    checks.push({scenario,passed:true});
    await context.close();
  }
  console.log('4组小程序结算源码交互回归通过，覆盖补差价、账号核对、协议登录和报价失败');
}finally{
  await writeFile(path.join(output,'verification.json'),JSON.stringify({passed:checks.length===4,scope:'真实结算页源码，React浏览器隔离执行，Taro和支付服务使用替身，不代表微信真机支付验收',checks},null,2));
  await browser.close();await new Promise(resolve=>server.close(resolve));
}
