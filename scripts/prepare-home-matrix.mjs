import {readFile,writeFile} from 'node:fs/promises';
import {randomBytes,createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {localContext,seedNewHome} from '../backend/scripts/local-context.mjs';
import {referenceHome} from './reference-home.mjs';
const dir='evidence/home-matrix/2026-11-06',tmp='backend/.tmp/home-matrix',base='http://127.0.0.1:8767/src/assets/demo/';
const raw=JSON.parse(await readFile('backend/.tmp/template-cases.json')),catalog=JSON.parse(await readFile('evidence/visual-reference/template-cases-index.json'));
const cases={},seed=structuredClone(raw['20'].responses),p=seed['/user/showByUserId'];
Object.assign(p.homeInfo,{id:861000,userId:861000,name:'片刻留光摄影',synopsis:'用影像收藏片刻，记录旅途与生活的光。',logoUrl:base+'avatar.png',contactMobile:'18800001105',wechatNumber:'onefolio_qa',wechatQrCodeUrl:'',redBookPicUrl:'',dyUrl:'',sphId:'',address:'摄影工作室',lat:null,lon:null,regionName:'上海市'});
p.homeCoverVideoVo={homeCoverInfos:[{id:1,type:0,url:base+'scene-1.png',orderNumber:0}],homeVideoV2:null,homeVideoInfo:null};
p.homeCoverShowType={...p.homeCoverShowType,configValue:'1'};p.homeVideoConfigVo={isPublic:false,videoUrl:null,videoCoverUrl:null};p.onlineBooking=0;p.memberStatus=2;p.haveOpenServicePackages=true;p.shareLinkCover=null;p.shareLinkTitle=null;
p.navigationMenuList=[{id:1,menuType:1,name:'首页',isEnabled:0,isFixed:0,orderNumber:1},{id:2,menuType:2,name:'作品',collectionId:77,isEnabled:0,isFixed:0,orderNumber:2},{id:3,menuType:4,name:'套餐',isEnabled:0,isFixed:1,orderNumber:3},{id:4,menuType:3,name:'关于',isEnabled:0,isFixed:1,orderNumber:4}];
p.navigationNameInfo={page1Name:'首页',page2Name:'作品',page3Name:'关于',page4Name:'套餐'};
p.imageTextInfo={id:1,title:'关于片刻留光',subtitle:'用影像记录生活',synopsis:'我们用照片记录旅途和生活。',textAlign:'left',coverImage:base+'scene-2.png',imageTextDetailsInfos:[{id:1,type:0,url:base+'scene-3.png',orderNumber:1}]};
const categories=['人像写真','旅途风光','婚礼记录'].map((name,index)=>({id:101+index,userId:861000,collectionId:77,name,isOpen:0,parentId:null,childList:[],picUrl:base+`scene-${index+2}.png`,needCoverUrl:true,opusTotal:index===2?2:3,orderNumber:index}));
seed['/opusClassify/list']=categories;seed['/opusClassify/pageList']={items:categories,total:3,pageIndex:1,pageSize:100};
seed['/opus/pageList']={pageIndex:1,pageSize:100,total:8,items:Array.from({length:8},(_,index)=>({id:1001+index,userId:861000,collectionId:77,name:`光影片段${index+1}`,describe:'旅行与生活中的一束光。',coverUrl:base+`scene-${index%6+1}.png`,cutUrl:'',coverAspectRatio:'0.75',isOpen:0,isTop:1,isAllowSave:0,isShowCreateTime:0,showCreateTime:'2026-11-06',updateTime:'2026-11-06 00:00:00',visitorsNumber:index,picTotal:2,onlyHaveVideo:false,opusClassifyInfo:[{id:index+1,classifyId:101+index%3,opusClassifyName:categories[index%3].name}],opusDetailsInfos:[{id:(index+1)*10,type:0,url:base+`scene-${index%6+1}.png`,isCover:1,orderNumber:0,aspectRatio:'0.75'},{id:(index+1)*10+1,type:0,url:base+`scene-${(index+1)%6+1}.png`,isCover:0,orderNumber:1,aspectRatio:'0.75'}]}))};
seed['/servicePackageClassify/list']=[];seed['/servicePackage/pageList']={pageIndex:1,pageSize:100,total:5,items:Array.from({length:5},(_,index)=>({id:2001+index,userId:861000,name:`留光摄影套餐${index+1}`,amount:299+index*100,deposit:null,isOpen:0,isAllowSave:0,serviceDetails:'一组造型，记录生活的片刻。',tips:'请提前沟通时间',classifyRels:[],type:0,serviceParam:null,servicePackagePics:[{id:index+1,url:base+`scene-${index%6+1}.png`,isCover:1,orderNumber:0}]}))};
seed['/member/getUserMember']={memberStatus:2};
for(let id=1;id<=10;id++){const copy=structuredClone(seed),uid=861000+id,original=catalog.cases.find(x=>x.expectedTemplateId===id);copy['/user/showByUserId'].useTemplateInfo=structuredClone(raw[String(original.userId)].responses['/user/showByUserId'].useTemplateInfo);copy['/user/showByUserId'].homeInfo.userId=uid;cases[uid]=copy;}
await writeFile(tmp+'/cases.json',JSON.stringify(cases));
const homeId='qa-home-matrix-'+Date.now(),home=referenceHome({responses:seed,actualTemplateId:3},homeId);Object.assign(home,{visitorAnalyticsEnabled:false,workListMemberActive:true,servicePackagesEnabled:true});Object.assign(home.brandIntroduction,{synopsis:p.imageTextInfo.synopsis,textAlign:'left',images:[base+'scene-3.png']});for(const work of home.works){const original=seed['/opus/pageList'].items.find(x=>String(x.id)===work.id);Object.assign(work,{date:original.showCreateTime,published:true,detail:{layout:0,showHeader:true,imageSavingAllowed:true,showCreatedAt:true,showViewCount:true,viewCount:original.visitorsNumber,shareHomeVisible:true,media:original.opusDetailsInfos.map(x=>({id:String(x.id),type:x.type,url:x.url,aspectRatio:x.aspectRatio,isCover:x.isCover===1}))}});}
const context=await localContext(),{db,state}=context,code=randomBytes(32).toString('hex');
try {
await seedNewHome(db,homeId,home);
const account=await db.prepare('SELECT auth_version FROM tenants WHERE id=?').bind(homeId).first();
await state.put('access-code',createHash('sha256').update(code).digest('hex'),{tenant_id:homeId,auth_version:account.auth_version,expires_at:Math.floor(Date.now()/1000)+3600},3600);
const response=await context.dispatchFetch('https://api.example.com/v1/auth/access-code',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code})});assert(response.ok);await writeFile(tmp+'/session.json',JSON.stringify(await response.json()),{mode:0o600});await writeFile(tmp+'/home.json',JSON.stringify(home),{mode:0o600});
await writeFile(dir+'/fixture.json',JSON.stringify({homeId,templates:10,categories:3,works:8,services:5,coverCount:1,fixtureType:'synthetic-reproducible-HTTP-assets',assetBase:base,sourceInterfaceShape:'captured-public-contract',actualSourceOnlineData:false,actualCosUpload:false,actualWechatShareSent:false},null,2)+'\n');console.log('十模板独立QA及原版响应形状已准备');

} finally { await context.dispose(); }
