from pathlib import Path
import re, shutil
root=Path(__file__).resolve().parents[1]
original=Path('/Users/bigo/Desktop/workplace/wechat-replica/wxc53e069917cafc6a/restored/static')
target=root/'src/assets/original'
refs=set()
for path in (root/'src').rglob('*'):
 if path.suffix in ('.tsx','.ts','.scss'):
  refs.update(re.findall(r'/static/([\w/.-]+\.(?:png|jpg|svg))', path.read_text()))
for path in target.rglob('*'):
 if path.is_file() and str(path.relative_to(target)) not in refs:path.unlink()
for name in refs:
 source=original/name
 if not source.exists():raise RuntimeError(f'图片不存在: {name}')
 (target/name).parent.mkdir(parents=True,exist_ok=True)
 shutil.copyfile(source,target/name)
print(f'已核对 {len(refs)} 个模板静态资源')
