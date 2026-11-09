"""Prepare an isolated restored-code baseline; original extraction stays unchanged."""
from pathlib import Path
import hashlib, json, os, shutil, urllib.request

root = Path(__file__).resolve().parents[1]
source = root.parent / 'wechat-replica/wxc53e069917cafc6a/restored'
target = root / '.reference-weapp'
shutil.copytree(source, target, dirs_exist_ok=True)
config = json.loads((root / 'project.config.json').read_text())
config.update(projectname='Original UI reference', miniprogramRoot='./', libVersion='3.17.5')
(target / 'project.config.json').write_text(json.dumps(config, indent=2))
(target / 'project.private.config.json').write_text(json.dumps({'setting': {'urlCheck': False}, 'libVersion': '3.17.5'}))
app = json.loads((target / 'app.json').read_text())
app['pages'] = [p for p in app['pages'] if not p.startswith('plugin_')]
app['entryPagePath'] = 'pages/tab-page/pageIndex'
(target / 'app.json').write_text(json.dumps(app, indent=2))
for p in target.rglob('*.json'):
    if 'plugin_' in p.parts: continue
    data = json.loads(p.read_text())
    components = data.get('usingComponents', {})
    if 'sg-image' in components:
        image = target / 'components/sg-image/index'
        if p == image.with_suffix('.json'): del components['sg-image']
        else:
            relative = os.path.relpath(image, p.parent)
            components['sg-image'] = relative if relative.startswith('.') else './' + relative
        p.write_text(json.dumps(data, ensure_ascii=False, indent=2))

def post(endpoint, body):
    request = urllib.request.Request('https://www.toshow.cc/vhome' + endpoint,
        data=json.dumps(body).encode(), headers={'Content-Type':'application/json'}, method='POST')
    result = json.load(urllib.request.urlopen(request, timeout=15))
    assert result['code'] == 200, endpoint
    return result['data']

profile = post('/user/showByUserId', {'userId':20})
menu = next(m for m in profile['navigationMenuList'] if m['menuType']==2)
categories = post('/opusClassify/list', {'userId':20, 'collectionId':menu['collectionId']})
fixtures = {'/user/showByUserId':profile, '/opusClassify/list':categories}
fixture_dir = target / 'fixtures'
fixture_dir.mkdir(exist_ok=True)
work_file = fixture_dir / 'work-responses.json'
if work_file.exists(): fixtures.update(json.loads(work_file.read_text()))
# Only the isolated baseline receives this synthetic visitor, never a production token.
fixtures['/visitorWechat/login'] = {'token':'reference-local-viewer-only','visitorWechatInfo':{'id':9000001,'nickName':'对照访客','avatarUrl':'','phone':''}}
fixtures['/visitorWechat/getCurrentLogin'] = {'id':9000001,'nickName':'对照访客','avatarUrl':'','phone':''}
(fixture_dir/'responses.js').write_text('module.exports='+json.dumps(fixtures,ensure_ascii=False)+';\n')
# No original business endpoint is contacted while running the baseline.
(target/'service/request.js').write_text('''const fixtures=require('../fixtures/responses.js');
const cases=require('../fixtures/template-cases.js');
let activeId='20';
function request(options){
 const url=options.url.split('?')[0], key=url.slice(url.indexOf('/vhome')+6);
 const body=options.data||options.params||{},param=body.param||{};
 const uid=body.userId||param.userId;
 if(key==='/user/showByUserId'&&uid)activeId=String(uid);
 const snapshot=cases[String(uid||activeId)]||fixtures;
 let data=snapshot[key]===undefined?fixtures[key]:snapshot[key];
 if(['/opus/pageList','/servicePackage/pageList','/opusClassify/pageList'].includes(key) && data){
  const id=param.opusClassifyId;
  const items=data.items.filter(item=>(!id||(item.opusClassifyInfo||[]).some(c=>String(c.classifyId)===String(id)||(c.childList||[]).some(child=>String(child.classifyId)===String(id))))&&(!param.name||String(item.name||'').toLocaleLowerCase().includes(String(param.name).toLocaleLowerCase())));
  const size=body.pageSize||15,start=((body.pageIndex||1)-1)*size;
  data={...data,items:items.slice(start,start+size),total:items.length};
 }
 if(data===undefined){
  console.info('[REFERENCE MISSING]',key);
  data=key.includes('navigationMenu')?snapshot['/user/showByUserId'].navigationMenuList.filter(m=>key.includes('getEnabled')?m.isEnabled===0:true):
   key.endsWith('/list')?[]:{items:[]};
 }
 if(options.format)data=options.format(data);
 return Promise.resolve({code:200,data});
}
request.get=(url,options={})=>request({...options,url});
request.post=(url,data={},options={})=>request({...options,url,data,method:'POST'});
request.cancel=()=>{};
exports.request=request;
''')
instrumented = 'pages/tab-page/index/module6.wxml'
video_markup = (target/instrumented).read_text()
assert '<video autoplay loop' in video_markup
(target/instrumented).write_text(video_markup.replace('<video autoplay loop', '<video autoplay muted loop', 1))
config['condition']={'miniprogram':{'list':[{'name':'Template 3 reference','pathName':'pages/tab-page/pageIndex','query':'userId=20&isShare=1','scene':1001}],'current':0}}
(target/'project.config.json').write_text(json.dumps(config,indent=2))
unchanged=[]
for p in source.rglob('*'):
    if p.suffix in ['.wxml','.wxss'] and p.is_file():
        relative=p.relative_to(source)
        if str(relative)==instrumented:
            assert (target/relative).read_text().replace('<video autoplay muted loop','<video autoplay loop',1)==p.read_text()
        else:
            assert (target/relative).read_bytes()==p.read_bytes(),str(relative)
            unchanged.append(str(relative))
manifest={'source':str(source),'target':str(target),'referenceType':'restored-code-local-fixture',
 'productionScreenshot':False,'unchangedLayoutFiles':len(unchanged),
 'businessNetwork':'service/request.js replaced with local snapshots; no production business writes',
 'caseUserId':20,'templateId':profile['useTemplateInfo']['templateId'],
 'viewerState':'Synthetic local visitor fixture, not original production authentication',
 'captureInstrumentation':{'file':instrumented,'change':'muted flag on cover video only; all visual markup and styles unchanged'},
 'sourceAppHash':hashlib.sha256((source/'app.js').read_bytes()).hexdigest()}
(root/'evidence/visual-reference/restored-baseline.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps(manifest))
