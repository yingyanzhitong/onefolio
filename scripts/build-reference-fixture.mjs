import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const source=JSON.parse(await fs.readFile('evidence/visual-reference/template-3-reference.json','utf8')).data;
const profile=require('../.reference-weapp/fixtures/responses.js')['/user/showByUserId'];
const contact=profile.homeInfo;
const introduction=profile.imageTextInfo;
const kinds={1:'home',2:'works',3:'about',4:'services'};
const workSource=JSON.parse(await fs.readFile('.reference-weapp/fixtures/work-responses.json','utf8'));
const config=workSource['/config/queryUserOpusDisplayConfig'];
const home={
 id:'reference-3',name:source.homeInfo.name,synopsis:source.homeInfo.synopsis||'',logo:source.homeInfo.logoUrl||'',
 covers:source.homeCoverVideoVo.homeCoverInfos.map(i=>i.url),coverVideo:'',videoUrl:'',videoPoster:profile.homeVideoConfigVo?.videoCoverUrl||'',
 phone:contact.contactMobile||'',wechat:contact.wechatNumber||'',qrCode:contact.wechatQrCodeUrl||'',address:contact.address||'',
 latitude:contact.lat ? Number(contact.lat) : null,longitude:contact.lon ? Number(contact.lon) : null,templateId:3,
 district:contact.regionName||'',douyinQr:contact.dyUrl||'',redbookQr:contact.redBookPicUrl||'',finderUserName:contact.sphId||'',memberStatus:profile.memberStatus,
 brandIntroduction:{cover:(introduction?.coverImage||introduction?.coverUrl||'') ? `${introduction.coverImage||introduction.coverUrl}?imageView2/1/w/600/h/400/q/85` : '',title:introduction?.title||'',subtitle:introduction?.subtitle||'',synopsis:introduction?.synopsis||'',textAlign:introduction?.textAlign||'left',images:(introduction?.imageTextDetailsInfos||[]).map(item=>item.url)},
 categories:source.categories.filter(c=>c.picUrl&&c.isOpen!==1).map(c=>({id:String(c.id),name:c.name,cover:c.picUrl})),
 workDisplay:{classifyStyle:Number(config.classifyStyle),layoutType:Number(config.layoutType),opusShowPosition:Number(config.opusShowPosition),hideAll:config.opusClassifyShowAll==='1'},
 works:workSource['/opus/pageList'].items.map(w=>({id:String(w.id),name:w.name,cover:w.coverUrl,cutCover:w.cutUrl||'',coverAspectRatio:Number(w.coverAspectRatio)||1.5,picTotal:w.picTotal,onlyHaveVideo:Boolean(w.onlyHaveVideo),
  categoryId:String(w.opusClassifyInfo?.[0]?.classifyId||''),categoryIds:(w.opusClassifyInfo||[]).map(c=>String(c.classifyId)),categoryNames:(w.opusClassifyInfo||[]).map(c=>c.opusClassifyName),
  images:(w.opusDetailsInfos||[]).filter(d=>d.type===0).map(d=>d.url),videoUrl:(w.opusDetailsInfos||[]).find(d=>d.type===1)?.url||'',description:w.describe||''})),
 services:[],previewWorkLimit:require('../.reference-weapp/fixtures/responses.js')['/member/getUserMember']?.memberStatus===2?8:3,showWorkNames:true,workTitle:source.navigationNameInfo.page2Name||'作品',serviceTitle:source.navigationNameInfo.page4Name||'套餐',
 menus:source.navigationMenuList.filter(m=>m.isEnabled===0&&kinds[m.menuType]).map(m=>({kind:kinds[m.menuType],name:m.name,jump:Boolean(m.isJump)})),
};
await fs.mkdir('backend/.tmp',{recursive:true});
let homes={};try{homes=JSON.parse(await fs.readFile('backend/.tmp/reference-homes.json','utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
await fs.writeFile('backend/.tmp/reference-homes.json',JSON.stringify({...homes,'reference-3':home},null,2)+'\n');
console.log(JSON.stringify({id:home.id,name:home.name,covers:home.covers.length,categories:home.categories.length,menus:home.menus.map(m=>m.name)}));
