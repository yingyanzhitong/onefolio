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
packages=config.get('subPackages',config.get('subpackages',[]))
package_roots=[package['root'].rstrip('/')+'/' for package in packages]
main_size=sum(p.stat().st_size for p in dist.rglob('*') if p.is_file() and not any(str(p.relative_to(dist)).startswith(prefix) for prefix in package_roots))
# 微信正式打包还会追加运行文件，预留32KiB并继续用CLI预览复核实际包体积。
main_reserve=32*1024
assert main_size+main_reserve<2*1024*1024, f'主包需要保留32KiB打包余量: {main_size}'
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
