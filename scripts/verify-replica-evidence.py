"""核验配对截图与本地报告，不启动或操作图形应用。"""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlparse, unquote
import datetime
import hashlib
import json
import os
import zipfile

root = Path(__file__).resolve().parents[1]
report = root / 'reports/2026-11-03'
evidence = root / 'evidence/visual-reference'

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links, self.ids = [], set()

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if 'id' in values:
            self.ids.add(values['id'])
        self.links.extend(values[key] for key in ('href', 'src') if key in values)

images = []
for manifest, destination in [
    ('template-matrix-capture.json', 'template-matrix'),
    ('menu8-capture.json', 'template-matrix'),
    ('services-capture.json', 'services-comparison'),
]:
    data = json.loads((evidence / manifest).read_text())
    assert not data.get('errors'), manifest
    cases = data.get('cases', [data])
    for case in cases:
        assert {capture['kind'] for capture in case['captures']} == {'restored', 'migrated'}
        for capture in case['captures']:
            for filename, digest in capture['captureSHA256'].items():
                original = root / filename
                assert hashlib.sha256(original.read_bytes()).hexdigest() == digest, filename
                copied = report / 'assets' / destination / original.name
                assert copied.read_bytes() == original.read_bytes(), str(copied)
                images.append(filename)

source_only = []
admin = json.loads((evidence / 'admin-entry-capture.json').read_text())
for capture in admin['captures']:
    assert capture['kind'] == 'restored'
    for filename, digest in capture['captureSHA256'].items():
        original = root / filename
        assert hashlib.sha256(original.read_bytes()).hexdigest() == digest, filename
        assert (report / 'assets/admin-entry' / original.name).read_bytes() == original.read_bytes()
        source_only.append(filename)
for failure in admin['errors']:
    original = root / failure['screenshot']
    assert hashlib.sha256(original.read_bytes()).hexdigest() == failure['sha256']
    assert (report / 'assets/admin-entry' / original.name).read_bytes() == original.read_bytes()

links = 0
for name in [
    '10套首页模板_还原代码与新版对照.html', '套餐列表_还原代码与新版对照.html',
    '全功能对照执行清单.html', '一比一复刻进度与截图.html', '一比一复刻目标与验收标准.html',
    '管理入口与视频封面_本轮验证.html',
]:
    page = report / name
    parser = Links()
    parser.feed(page.read_text())
    for href in parser.links:
        target = urlparse(href)
        if target.scheme or target.netloc:
            continue
        if target.path:
            assert (page.parent / unquote(target.path)).exists(), (name, href)
        elif target.fragment:
            assert unquote(target.fragment) in parser.ids, (name, href)
        links += 1

compiled = json.loads((root / 'evidence/taro-migration/verification.json').read_text())
assert compiled['passed']
ledger = json.loads((root / 'docs/feature-parity-ledger.json').read_text())
isolated = json.loads((evidence / 'isolated-build-validation.json').read_text())
assert isolated['buildExitCode'] == isolated['compilerExitCode'] == 0
assert isolated['typecheckExitCode'] == 0
assert isolated['targetDistUnchanged'] and isolated['sourceInputsMatchIsolatedBuild']
assert not isolated['cssOrderWarnings']
phase = json.loads((evidence / 'code-phase-implementation.json').read_text())
assert phase['backendTests']['passed'] == 12 and phase['backendTests']['failed'] == 0
assert phase['clientTests']['passed'] == 8 and phase['clientTests']['failed'] == 0
for item in [phase['backendTests'], phase['clientTests']]:
    log = (root / item['log']).read_text()
    assert f"ℹ pass {item['passed']}" in log and 'ℹ fail 0' in log
    assert (report / 'assets/admin-entry' / Path(item['log']).name).read_bytes() == (root / item['log']).read_bytes()
assert (report / 'assets/admin-entry/code-phase-implementation.json').read_bytes() == (evidence / 'code-phase-implementation.json').read_bytes()
result = {
    'checkedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'projectRoot': str(root), 'screenshots': len(images),
    'additionalSourceOnlyScreenshots': len(source_only), 'failedSourceScreenshots': len(admin['errors']),
    'pngSHA256Verified': True, 'reportCopiesByteIdentical': True,
    'localLinksChecked': links, 'featureGroups': len(ledger['features']),
    'declaredRoutes': len(ledger['routes']), 'officialCompilerPassedForCurrentDist': True,
    'compiledBytes': compiled['totalBytes'], 'wholeAppAccepted': False,
    'isolatedNewSourceBuild': {'passed': True, 'compiledBytes': isolated['compiledBytes'], 'cssOrderWarnings': False, 'runtimeVerified': False},
    'codeOnlyPhase': {'backendTestsPassed': 12, 'clientTestsPassed': 8, 'nativeScreenshotsAdded': 0},
    'pendingTargetReload': ['侧栏、消息/访客/分类页、底栏、视频封面和共享播放器、会员图标及列表布局；原生选图结束后载入隔离验证过的源码产物'],
}
(evidence / 'feature-parity-verification.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
(report / 'assets/feature-parity/verification.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
archive = root / 'reports/图秀主页_代码产品后端与云方案报告_2026-11-03.zip'
temporary = archive.with_suffix('.zip.tmp')
with zipfile.ZipFile(temporary, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as output:
    for file in sorted(report.rglob('*')):
        if file.is_file() and '_support' not in file.relative_to(report).parts and file.name != '.DS_Store':
            output.write(file, file.relative_to(report.parent))
os.replace(temporary, archive)
with zipfile.ZipFile(archive) as output:
    assert output.testzip() is None
print(json.dumps({**result, 'archiveBytes': archive.stat().st_size}, ensure_ascii=False))
