"""用本机微信官方编译器复核 Taro 产物，不启动/激活开发者工具。"""
from pathlib import Path
import json, re, subprocess, tempfile
root=Path(__file__).resolve().parents[1]
dist=root/'dist'
verification=root/'evidence/taro-migration/verification.json'
verification.unlink(missing_ok=True)
compiler=Path('/Applications/wechatwebdevtools.app/Contents/Resources/app.asar.unpacked/node_modules/wcc-exec')
result={'target':'weapp','runtimeVerified':False,'realDeviceVerified':False,'sourceComparison':'本脚本仅检查编译；同内容对照见evidence/visual-reference/template-matrix-comparison.json，整款未验收','checks':[]}
def check(name,command):
    completed=subprocess.run([str(x) for x in command],cwd=dist,capture_output=True,text=True)
    item={'name':name,'exitCode':completed.returncode}
    if completed.returncode:item['stderr']=completed.stderr[-4000:];item['stdout']=completed.stdout[-2000:]
    result['checks'].append(item)
    if completed.returncode:
        (root/'evidence/taro-migration/verification.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
        raise RuntimeError(f'{name} 失败: {completed.stderr[-1500:]}')
with tempfile.TemporaryDirectory(prefix='yingji-weapp-') as temp:
    wxml=sorted(str(p.relative_to(dist)) for p in dist.rglob('*.wxml'))
    wxss=sorted(str(p.relative_to(dist)) for p in dist.rglob('*.wxss'))
    check('official-wxml', [compiler/'wcc','-o',Path(temp)/'wxml.js',*wxml, *sorted(str(p.relative_to(dist)) for p in dist.rglob('*.wxs'))])
    check('official-wxss', [compiler/'wcsc','-o',Path(temp)/'wxss.js',*wxss])
    for path in sorted(dist.rglob('*.js')):check('js-syntax:'+str(path.relative_to(dist)),['node','--check',path])
size=sum(p.stat().st_size for p in dist.rglob('*') if p.is_file())
project_config=json.loads((root/'project.config.json').read_text())
assert project_config['miniprogramRoot']=='dist/'
# Taro已完成转译，IDE增强编译会使iOS真机启动递归溢出。
assert project_config.get('setting',{}).get('enhance') is False, 'Taro产物须关闭微信增强编译，避免iOS启动白屏'
config=json.loads((dist/'app.json').read_text())
assert not config.get('debug', False), '正式构建不能开启小程序debug配置'
debug_code_files=[]
for path in dist.rglob('*.js'):
    script=path.read_text()
    # Taro原生API名称表可能含setEnableDebug字符串，仅检查实际调用和调试参数。
    if re.search(r'vconsole|\.setEnableDebug\s*\(|[\"\']setEnableDebug[\"\']\s*\]\s*\(|\benableDebug\s*:', script, re.I):
        debug_code_files.append(str(path.relative_to(dist)))
assert not debug_code_files, f'正式产物含vConsole或调试开关调用: {debug_code_files}'
result['debugCodeFiles']=debug_code_files
packages=config.get('subPackages',config.get('subpackages',[]))
# 微信提醒保留源码，但当前小程序不注册、不打包该功能。
assert not any('reminders' in page for package in packages for page in package['pages']), '微信提醒页面不应注册'
assert not list((dist/'packages/tools').glob('reminders.*')), '微信提醒页面产物不应进入包内'
assert not (dist/'static/index/wx-admin.png').exists(), '微信提醒专用图标不应进入包内'
for path in dist.rglob('*.js'):
    assert '/v1/me/wechat-reminders' not in path.read_text(), f'微信提醒业务代码仍在产物内: {path}'
result['wechatRemindersExcluded']=True
package_roots=[package['root'].rstrip('/')+'/' for package in packages]
main_size=sum(p.stat().st_size for p in dist.rglob('*') if p.is_file() and not any(str(p.relative_to(dist)).startswith(prefix) for prefix in package_roots))
# 正式打包会追加运行文件，32KiB仅作估算，最终体积由官方CLI预览复核。
main_reserve=32*1024
assert main_size<2*1024*1024, f'主包超过2MiB: {main_size}'
result['mainPackageEstimatedReserveSatisfied']=main_size+main_reserve<2*1024*1024
package_sizes={prefix:sum(p.stat().st_size for p in (dist/prefix).rglob('*') if p.is_file()) for prefix in package_roots}
assert all(value<2*1024*1024 for value in package_sizes.values()), f'分包超过2MiB: {package_sizes}'
assert config['pages'][0]=='pages/home/index'
static_references=set()
for path in [*(root/'src').rglob('*.ts'),*(root/'src').rglob('*.tsx')]:
    text=path.read_text()
    static_references.update(re.findall(r'''["']((?:/static|/packages/(?:media|account|collaboration|works|services|visitor)/static)/[\w/.-]+\.(?:png|jpg|jpeg|svg|webp))["']''',text))
    for forbidden in ['api.toshow','image.toshow','myqcloud.com','ghp_','SecretId','SecretKey','AppSecret']:
        assert forbidden not in text, f'前端不应包含生产域名或服务端凭证: {path.name}: {forbidden}'
missing_assets=sorted(name for name in static_references if not (dist/name.lstrip('/')).is_file())
assert not missing_assets, f'编译产物缺少静态图片: {missing_assets}'
result.update({'passed':True,'wxmlFiles':len(wxml),'wxssFiles':len(wxss),'jsFiles':len(list(dist.rglob('*.js'))),'totalBytes':size,'mainPackageBytes':main_size,'mainPackageReserveBytes':main_reserve,'subPackageBytes':package_sizes,'pages':config['pages'],'subPackages':packages,'literalStaticAssetsVerified':len(static_references)})
(root/'evidence/taro-migration/verification.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in result.items() if k!='checks'},ensure_ascii=False,indent=2))
