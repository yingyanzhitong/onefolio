"""Read official public preview cases; never send original-service mutations."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import json, os, urllib.request

root = Path(__file__).resolve().parents[1]
catalog = json.loads((root/'evidence/visual-reference/original-templates.json').read_text())['data']['items']
def post(endpoint, body):
    request = urllib.request.Request('https://www.toshow.cc/vhome'+endpoint,
        data=json.dumps(body).encode(), headers={'Content-Type':'application/json'}, method='POST')
    result=json.load(urllib.request.urlopen(request,timeout=20))
    if result['code'] != 200: raise ValueError(f"API code {result['code']}")
    return result['data']

def fetch(item):
    uid=int(item['jumpUrl'].split('userId=')[1].split('&')[0]); responses={}; errors=[]
    profile=post('/user/showByUserId',{'userId':uid})
    responses['/user/showByUserId']=profile
    menus=profile.get('navigationMenuList') or []
    work=next((m for m in menus if m['menuType']==2 and m.get('isFixed')==0),None)
    work=work or next((m for m in menus if m['menuType']==2),{})
    cid=work.get('collectionId')
    queries=[('/opusClassify/list',{'userId':uid,'collectionId':cid}),
      ('/opusClassify/pageList',{'pageIndex':1,'pageSize':100,'param':{'userId':uid,'collectionId':cid}}),
      ('/opus/pageList',{'pageIndex':1,'pageSize':100,'param':{'userId':uid,'collectionId':cid,'isOpen':0}}),
      ('/servicePackage/pageList',{'pageIndex':1,'pageSize':100,'param':{'userId':uid,'isOpen':0}}),
      ('/config/queryUserOpusDisplayConfig',{'userId':uid,'collectionId':cid}),
      ('/member/getUserMember',{'userId':uid})]
    for endpoint,body in queries:
        try:
            data=post(endpoint,body)
            if endpoint=='/member/getUserMember':data={'memberStatus':data.get('memberStatus')}
            responses[endpoint]=data
        except Exception as error:errors.append({'endpoint':endpoint,'reason':str(error)})
    return str(uid),{'expectedTemplateId':item['id'],'templateName':item['name'],'userId':uid,
        'actualTemplateId':profile['useTemplateInfo']['templateId'],'collectionId':cid,'responses':responses,'errors':errors}

cases={}; failures=[]
with ThreadPoolExecutor(max_workers=2) as pool:
    futures=[(item,pool.submit(fetch,item)) for item in catalog]
    for item,future in futures:
        try:
            uid,case=future.result();cases[uid]=case
            print(json.dumps({'template':case['expectedTemplateId'],'actual':case['actualTemplateId'],'userId':case['userId'],'errors':case['errors']}),flush=True)
        except Exception as error:failures.append({'templateId':item['id'],'reason':str(error)})
dest=root/'backend/.tmp/template-cases.json';dest.parent.mkdir(exist_ok=True)
dest.write_text(json.dumps(cases,ensure_ascii=False));os.chmod(dest,0o600)
index={'source':'Official public template preview links','productionScreenshot':False,'cases':[], 'failures':failures}
for case in cases.values():
    r=case['responses'];p=r['/user/showByUserId']
    index['cases'].append({k:case[k] for k in ['expectedTemplateId','actualTemplateId','templateName','userId','errors']}|
        {'covers':len((p.get('homeCoverVideoVo') or {}).get('homeCoverInfos') or []),'categories':len(r.get('/opusClassify/list') or []),
         'works':len((r.get('/opus/pageList') or {}).get('items') or []),'services':len((r.get('/servicePackage/pageList') or {}).get('items') or [])})
(root/'evidence/visual-reference/template-cases-index.json').write_text(json.dumps(index,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'cases':len(cases),'failed':len(failures)}))
