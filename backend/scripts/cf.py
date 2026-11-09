"""复用用户全局配置的 Cloudflare 凭据，不回显、不写入工程。"""
from pathlib import Path
import os,re,subprocess,sys
root=Path(__file__).resolve().parents[1]
env=os.environ.copy()
source=Path.home()/'.codex/AGENTS.md'
if not env.get('CLOUDFLARE_API_TOKEN') and source.exists():
 text=source.read_text()
 for name in ['CLOUDFLARE_API_TOKEN','CLOUDFLARE_ACCOUNT_ID']:
  found=re.search(r'\b'+name+r'[：:]\s*([^\s`]+)',text)
  if found:env[name]=found.group(1).strip('"\'')
if not env.get('CLOUDFLARE_API_TOKEN'):raise SystemExit('未找到 Cloudflare 凭据')
env['WRANGLER_SEND_METRICS']='false'
sys.exit(subprocess.run([str(root/'node_modules/.bin/wrangler'),*sys.argv[1:]],env=env,cwd=root).returncode)
