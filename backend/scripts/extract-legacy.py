"""将受信任的旧版 SQL 快照转换为私有迁移输入，不输出业务数据。"""
import argparse
import collections
import hashlib
import json
import os
from pathlib import Path
import sqlite3

parser = argparse.ArgumentParser()
parser.add_argument('--source', required=True)
parser.add_argument('--output', required=True)
args = parser.parse_args()
source = Path(args.source).read_bytes()
db = sqlite3.connect(':memory:')
db.row_factory = sqlite3.Row
db.executescript(source.decode())
tables = {}
for row in db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"):
    name = row['name']
    if not name.replace('_', '').isalnum():
        raise ValueError('源快照包含无效表名')
    tables[name] = [dict(item) for item in db.execute('SELECT * FROM "' + name + '"')]
audit = {'sourceSha256': hashlib.sha256(source).hexdigest(), 'rows': {name: len(rows) for name, rows in tables.items()}}
fields = {key: collections.Counter() for key in ['home', 'works', 'detail', 'media', 'services', 'desktop']}
for tenant in tables['tenants']:
    home = json.loads(tenant['home_json'])
    fields['home'].update(home.keys())
    for work in home.get('works', []):
        fields['works'].update(work.keys())
        fields['detail'].update(work.get('detail', {}).keys())
        for media in work.get('detail', {}).get('media', []):
            fields['media'].update(media.keys())
    for service in home.get('services', []):
        fields['services'].update(service.keys())
for row in tables.get('desktop_records', []):
    fields['desktop'].update([row['collection'] + '.' + key for key in json.loads(row['data'])])
audit['fields'] = fields
output = Path(args.output)
output.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
temporary = output.with_suffix(output.suffix + '.tmp')
with os.fdopen(os.open(temporary, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), 'w') as stream:
    json.dump({'audit': audit, 'tables': tables}, stream, ensure_ascii=False)
temporary.chmod(0o600)
temporary.replace(output)
report = output.with_suffix('.audit.json')
report.write_text(json.dumps(audit, ensure_ascii=False, indent=2))
report.chmod(0o600)
print('迁移输入和无敏感内容的字段统计已生成，共 ' + str(len(tables)) + ' 张源表')
