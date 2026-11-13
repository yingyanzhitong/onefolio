const test = require('node:test');
const assert = require('node:assert/strict');
const {build} = require('../backend/node_modules/esbuild');
const {JSDOM} = require('../node_modules/jsdom');
const {mkdtempSync, writeFileSync, rmSync} = require('node:fs');
const path = require('node:path');

// 微信键盘由真机验证；这里复现聚焦后的视口缩小和连续输入，检查弹窗不再反复移动。
test('反馈聚焦后视口缩小仍保持高度、焦点和内容，可选图、预览并提交', async () => {
  const dom = new JSDOM('<!doctype html><div id="root"></div>', {url: 'https://test.example/'});
  global.window = dom.window; global.document = dom.window.document;
  global.HTMLElement = dom.window.HTMLElement; global.IS_REACT_ACT_ENVIRONMENT = true;
  const React = require('../node_modules/react');
  const {createRoot} = require('../node_modules/react-dom/client');
  const temporary = mkdtempSync(path.resolve(__dirname, '../.feedback-test-'));
  const probe = global.__feedbackTest = {
    window: {windowHeight: 800, statusBarHeight: 44}, closes: 0, submitted: [], previews: [],
    image: {path: 'https://test.example/photo.png', size: 100},
  };
  writeFileSync(path.join(temporary, 'components.js'), `
    import React from 'react';
    export const View=({children,catchMove,...props})=>React.createElement('div',props,children);
    export const Text=({children,...props})=>React.createElement('span',props,children);
    export const ScrollView=({scrollY,children,...props})=>React.createElement('div',props,children);
    export const Button=({loading,children,...props})=>React.createElement('button',props,children);
    export const Image=({mode,...props})=>React.createElement('img',props);
    export const Textarea=({onInput,onKeyboardHeightChange,adjustPosition,fixed,cursorSpacing,maxlength,placeholderStyle,...props})=>{
      global.__feedbackTest.keyboard=onKeyboardHeightChange;
      return React.createElement('textarea',{...props,maxLength:maxlength,onInput:e=>onInput({detail:{value:e.target.value}})});
    };
  `);
  writeFileSync(path.join(temporary, 'icons.js'), `export const Close=()=>null;export const Plus=()=>null;`);
  writeFileSync(path.join(temporary, 'taro.js'), `export default {
    getWindowInfo:()=>global.__feedbackTest.window, hideKeyboard:async()=>{},showToast:async()=>{},
    chooseImage:async()=>({tempFiles:[global.__feedbackTest.image]}),getImageInfo:async()=>({type:'png'}),
    previewImage:async options=>global.__feedbackTest.previews.push(options),
  };`);
  writeFileSync(path.join(temporary, 'api.js'), `export class ApiRequestError extends Error{};export const session=()=>({homeId:'owner',token:'test-session'});`);
  writeFileSync(path.join(temporary, 'feedback.js'), `
    export const feedbackDiagnostics=()=>({});export const uploadFeedbackImage=async()=>({id:'image-id'});
    export const sendFeedback=async input=>{global.__feedbackTest.submitted.push(input);return {id:'feedback-id'};};
  `);
  const output = path.join(temporary, 'component.cjs');
  await build({entryPoints:[path.resolve(__dirname,'../src/components/FeedbackSheet.tsx')],outfile:output,bundle:true,platform:'node',format:'cjs',packages:'external',jsx:'automatic',loader:{'.scss':'empty'},alias:{
    '@tarojs/components':path.join(temporary,'components.js'),'@tarojs/taro':path.join(temporary,'taro.js'),
    '@nutui/icons-react-taro':path.join(temporary,'icons.js'),
  },plugins:[{name:'feedback-io',setup(builder){
    builder.onResolve({filter:/^\.\.\/services\/(api|feedback)$/},args=>({path:path.join(temporary,args.path.endsWith('/api')?'api.js':'feedback.js')}));
  }}]});
  const Component=require(output).default,root=createRoot(document.getElementById('root'));
  try {
    await React.act(async()=>root.render(React.createElement(Component,{visible:true,accountId:'owner',onClose:()=>probe.closes++})));
    const input=document.querySelector('textarea'), sheet=document.querySelector('.feedback-sheet');
    const original=sheet.getAttribute('style');
    input.focus(); probe.window={windowHeight:420,statusBarHeight:44};
    await React.act(async()=>{probe.keyboard?.({detail:{height:336}});});
    for(const value of ['反','反馈','反馈测试']) {
      await React.act(async()=>{input.value=value;input.dispatchEvent(new dom.window.Event('input',{bubbles:true}));});
      assert.equal(sheet.getAttribute('style'),original,'键盘和输入不应触发弹窗重排');
      assert.equal(document.activeElement,input,'输入后应保留焦点');
      assert.equal(input.value,value);
    }
    await React.act(async()=>document.querySelector('.feedback-add').click());
    const image=document.querySelector('.feedback-thumbnail');assert(image);
    await React.act(async()=>image.click());assert.equal(probe.previews[0].current,probe.image.path);
    await React.act(async()=>document.querySelector('.feedback-submit').click());
    assert.equal(probe.submitted.length,1);assert.equal(probe.submitted[0].content,'反馈测试');
    assert.deepEqual(probe.submitted[0].imageIds,['image-id']);assert.equal(probe.closes,1);
    assert.equal(input.value,'');assert.equal(document.querySelector('.feedback-thumbnail'),null);
  } finally {
    await React.act(async()=>root.unmount());dom.window.close();delete global.__feedbackTest;
    rmSync(temporary,{recursive:true,force:true});
  }
});
