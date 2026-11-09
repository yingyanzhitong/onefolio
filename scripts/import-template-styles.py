"""从只读还原目录生成隔离样式和来源清单。不会执行原版 JS。"""
from pathlib import Path
import hashlib, json, re
src = Path('/Users/bigo/Desktop/workplace/wechat-replica/wxc53e069917cafc6a/restored')
root = Path(__file__).resolve().parents[1]
chunks = ['// 从还原 WXSS 迁移；来源哈希见 evidence/taro-migration/source-manifest.json。\n']
manifest = []
for number in (1,2,3,5,6,7,8,9,10):
    stem = f'pages/tab-page/index/module{number}'
    for ext in ('js','wxml','wxss'):
        f = src / f'{stem}.{ext}'
        manifest.append({'templateIds': [3,4] if number == 3 else [number], 'source': str(f), 'sha256': hashlib.sha256(f.read_bytes()).hexdigest(), 'bytes': f.stat().st_size})
    style = (src / f'{stem}.wxss').read_text()
    # 编译器附带的全局工具类不属于模板布局，避免冗余。
    style = style.split('.ellipsis--l2')[0]
    style = re.sub(r'\.data-v-[0-9a-f]+', '', style)
    style = re.sub(r'(?<![\w-])body\s+', '', style)
    style = re.sub(r'(?<![.\w-])wx-image\b', '.media-image', style).replace('wx-scroll-view', '.m-scroll').replace('::last-child', ':last-child')
    # 原 WXSS px 是物理 px；Taro 源码采用 750 设计稿 px。
    style = re.sub(r'(?<![\w.])(-?\d+(?:\.\d+)?)px', lambda m: f'{float(m[1])*2:g}px', style)
    style = style.replace('rpx', 'px')
    for key in set(re.findall(r'@(?:-webkit-)?keyframes\s+(\w+)',style)):
        style = re.sub(r'\b'+key+r'\b',f'template{number}_{key}',style)
    scope = '.theme-3, .theme-4' if number == 3 else f'.theme-{number}'
    chunks.append(f'{scope} {{\n{style}\n}}\n')
# 章节模板子组件样式。
style = (src / 'pages/tab-page/index/ui/module5-work.wxss').read_text().split('.ellipsis--l2')[0]
style = re.sub(r'\.data-v-[0-9a-f]+','', style).replace('wx-image','.media-image').replace('rpx','px')
chunks.append('.theme-5 .category-work-block {\n'+style+'\n}\n')
contact = (src/'components/contact/index.wxss').read_text().split('.code-title')[0]
contact = re.sub(r'\.data-v-[0-9a-f]+', '', contact)
contact = re.sub(r'(?<![.\w-])wx-image\b', '.media-image', contact).replace('rpx','px')
chunks.append('.source-contact {\n'+contact+'\n}\n')
(root/'src/templates/styles/original.scss').write_text('\n'.join(chunks))
for relative in ['pages/tab-page/index/ui/module5-work.wxml','pages/tab-page/index/ui/module5-work.wxss','pages/tab-page/index/ui/swiper-fade.wxml','pages/tab-page/index/ui/module8-left.wxml','components/contact/index.wxml','components/contact/index.wxss','components/tabbar/index.wxml','components/tabbar/index.wxss']:
    f=src/relative
    manifest.append({'source':str(f),'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'bytes':f.stat().st_size})
(root/'evidence/taro-migration/source-manifest.json').write_text(json.dumps({'templates':10,'reactComponents':9,'files':manifest},ensure_ascii=False,indent=2))
