"""单机备份入口，由systemd timer调用，进程锁覆盖基础备份和WAL上传。"""
import argparse
from datetime import datetime, timedelta, timezone
import fcntl
import json
from pathlib import Path
import re
import shutil
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument('--base', action='store_true')
args = parser.parse_args()
config = Path('/opt/onefolio/deploy/data-platform')
root = Path('/opt/onefolio/backups/postgres')
compose = ['docker', 'compose', '-f', str(config / 'compose.yaml')]

def run(service, *parameters):
    output = subprocess.check_output(compose + ['run', '--rm', '--no-deps', service, *parameters], text=True)
    return output.strip()

def upload(source, logical):
    receipt = root / 'spool' / (logical + '.gcm.uploaded.json')
    if receipt.exists():
        return
    run('backup-upload', 'upload', str(source).replace(str(root), '/backups', 1), logical)

with (root / '.backup.lock').open('a') as lock:
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        raise SystemExit(0)
    if args.base:
        name = run('postgres-backup')
        if not re.fullmatch(r'\d{8}T\d{6}Z', name):
            raise ValueError('基础备份输出名称无效')
    # Resume interrupted uploads of all completed backup sets before pruning.
    complete = sorted(path for path in (root / 'base').iterdir() if re.fullmatch(r'\d{8}T\d{6}Z', path.name))
    for directory in complete:
        for file in sorted(directory.iterdir()):
            if not file.is_file() or file.name not in ['base.tar.gz', 'pg_wal.tar.gz', 'backup_manifest']:
                raise ValueError('基础备份目录包含未识别文件')
            upload(file, 'base/' + directory.name + '/' + file.name)
    for file in sorted((root / 'wal').iterdir()):
        if re.fullmatch(r'[0-9A-F]{24}|[0-9A-F]{8}\.history|[0-9A-F]{24}\.[0-9A-F]{8}\.backup', file.name):
            upload(file, 'wal/' + file.name)
    now = datetime.now(timezone.utc)
    keep = complete[-2:]
    for directory in complete[:-2]:
        created = datetime.strptime(directory.name, '%Y%m%dT%H%M%SZ').replace(tzinfo=timezone.utc)
        if created >= now - timedelta(days=7):
            keep.append(directory)
        else:
            shutil.rmtree(directory)
            spool = root / 'spool/base' / directory.name
            if spool.exists():
                shutil.rmtree(spool)
    if keep:
        oldest = min(datetime.strptime(path.name, '%Y%m%dT%H%M%SZ').replace(tzinfo=timezone.utc) for path in keep)
        threshold = (oldest - timedelta(hours=1)).timestamp()
        for file in (root / 'wal').iterdir():
            receipt = root / 'spool/wal' / (file.name + '.gcm.uploaded.json')
            if file.is_file() and file.stat().st_mtime < threshold and receipt.exists():
                file.unlink()
                for suffix in ['.gcm', '.gcm.json', '.gcm.uploaded.json']:
                    (root / 'spool/wal' / (file.name + suffix)).unlink(missing_ok=True)
    print(json.dumps({'event': 'backup.completed', 'base': args.base, 'at': now.isoformat()}))
