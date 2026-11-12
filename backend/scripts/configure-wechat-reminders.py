"""为当前小程序配置订阅模板，凭据仅从指定环境文件读取。"""
import argparse
import json
import re
from pathlib import Path
import urllib.request

parser = argparse.ArgumentParser()
parser.add_argument('--env-file', required=True)
parser.add_argument('--output', required=True)
args = parser.parse_args()
values = dict(line.split('=', 1) for line in Path(args.env_file).read_text().splitlines()
              if '=' in line and not line.startswith('#'))

def call(path, payload=None):
    address = 'https://api.weixin.qq.com/' + path
    request = urllib.request.Request(address, data=None if payload is None else json.dumps(payload).encode(),
                                     headers={'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            result = json.load(response)
    except Exception:
        raise RuntimeError('微信模板接口网络请求失败') from None
    if result.get('errcode', 0):
        raise RuntimeError('微信接口返回码 ' + str(result['errcode']))
    return result

credential = call('cgi-bin/stable_token', {'grant_type': 'client_credential',
                  'appid': values['WECHAT_APP_ID'], 'secret': values['WECHAT_APP_SECRET'], 'force_refresh': False})['access_token']

def api(action, payload=None):
    return call('wxaapi/newtmpl/' + action + '?access_token=' + credential, payload)

# 模板及关键词取自当前账号“办公”类目公共库，规则类型也在添加前重新校验。
specs = [
    (['schedule'], '9109', [1, 2, 3, 4], ['subject', 'time', 'place', 'detail'], '拍摄档期临近提醒'),
    (['booking'], '24223', [1, 2, 5, 3], ['actor', 'time', 'subject', 'detail'], '客户预约状态更新'),
    (['selection'], '28117', [1, 5, 2, 6], ['subject', 'time', 'detail', 'status'], '客户完成在线选片'),
    (['selection_status'], '1831', [7, 5, 6, 10], ['subject', 'status', 'detail', 'time'], '选片与精修交付进度'),
    (['visitor'], '801', [1, 2, 3, 4], ['actor', 'time', 'detail', 'subject'], '摄影主页访客访问'),
    (['like'], '10004', [2, 3, 5, 10], ['subject', 'detail', 'status', 'time'], '摄影作品套餐互动提醒'),
    (['membership_expiring', 'membership_expired'], '7237', [1, 2, 4], ['subject', 'time', 'detail'], '会员有效期到期提醒'),
    (['membership'], '28285', [4, 2, 3], ['subject', 'detail', 'status'], '会员权益生效更新'),
    (['reward'], '6913', [1, 3, 9], ['subject', 'quantity', 'detail'], '邀请会员天数奖励到账'),
    (['storage', 'storage_low'], '28581', [1, 3, 4, 7], ['subject', 'status', 'detail', 'time'], '存储服务开通容量提醒'),
]
titles = {'9109': '日程提醒', '24223': '预约通知', '28117': '任务完成通知',
          '1831': '服务进度提醒', '801': '名片被访通知', '10004': '业务处理提醒',
          '7237': '会员到期提醒', '28285': '会员权益提醒', '6913': '奖励到账通知',
          '28581': '服务状态提醒'}
existing = api('gettemplate').get('data', [])
output = {}
output_path = Path(args.output)
output_path.parent.mkdir(parents=True, exist_ok=True)
for kinds, tid, kids, sources, scene in specs:
    # 查询接口的tid为独立参数。
    result = call('wxaapi/newtmpl/getpubtemplatekeywords?access_token=' + credential + '&tid=' + tid)
    keywords = {item['kid']: item for item in result.get('data', [])}
    fields = {keywords[kid]['rule'] + str(kid): source for kid, source in zip(kids, sources)}
    matches = [item for item in existing if item.get('title') == titles[tid] and all('{{' + field + '.DATA}}' in item.get('content', '') for field in fields)
               and set(re.findall(r'\{\{(\w+)\.DATA\}\}', item.get('content', ''))) == set(fields)]
    template_id = matches[0]['priTmplId'] if matches else api('addtemplate', {'tid': tid, 'kidList': kids, 'sceneDesc': scene})['priTmplId']
    for kind in kinds:
        output[kind] = {'id': template_id, 'fields': fields}
    output_path.write_text(json.dumps(output, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'configuredKinds': list(output), 'templateCount': len(set(item['id'] for item in output.values()))}, ensure_ascii=False))
