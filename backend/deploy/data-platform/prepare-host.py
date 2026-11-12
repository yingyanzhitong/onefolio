"""初始化数据平台宿主机目录和独立凭据，重复执行保留已有凭据。"""
from pathlib import Path
import os
import secrets
import subprocess

root = Path('/opt/onefolio')
config = root / 'deploy/data-platform'
secret_root = config / 'secrets'
secret_root.mkdir(parents=True, exist_ok=True, mode=0o700)
secret_root.chmod(0o700)
for name in ['pg_admin', 'pg_app', 'pg_read', 'pg_replication', 'redis_state', 'redis_cache', 'backup_key']:
    path = secret_root / name
    if not path.exists():
        with path.open('x') as output:
            output.write(secrets.token_hex(32) + '\n')
    path.chmod(0o444)
images = {
    'postgres': 'postgres:18-bookworm@sha256:f1ea2a1a4fb7b68d4836be1fdcb8a6466a89b072158bf9d97663600538c294c5',
    'redis': 'redis:8-bookworm@sha256:b0b01167ff47bc3868e56a967895a26be4230891a1f42a78ab61cdd227accc8d',
}
for service, user in [('postgres-primary', 'postgres'), ('postgres-replica', 'postgres'), ('redis-state', 'redis'), ('redis-cache', 'redis')]:
    image = images['postgres' if user == 'postgres' else 'redis']
    uid = int(subprocess.check_output(['docker','run','--rm','--entrypoint','id',image,'-u',user],text=True))
    gid = int(subprocess.check_output(['docker','run','--rm','--entrypoint','id',image,'-g',user],text=True))
    path = root / 'data' / service
    if not path.exists():
        path.mkdir(parents=True, mode=0o700)
    os.chown(path, uid, gid)
    path.chmod(0o700)
    if user == 'postgres' and service == 'postgres-primary':
        for name in ['wal', 'base', 'spool', 'restore']:
            archive = root / 'backups/postgres' / name
            archive.mkdir(parents=True, exist_ok=True, mode=0o700)
            os.chown(archive, uid, gid)
            archive.chmod(0o700)
print('数据目录、复制账号凭据与Redis凭据已准备')
source = config.parent / '.env.server'
if source.exists():
    names = ['COS_BUCKET', 'COS_REGION', 'COS_SECRET_ID', 'COS_SECRET_KEY']
    lines = [line for line in source.read_text().splitlines() if line.split('=', 1)[0] in names]
    if len(lines) != len(names):
        raise ValueError('原服务COS配置不完整')
    target = config / '.env.backup'
    if not target.exists():
        target.write_text('\n'.join(lines) + '\n')
    target.chmod(0o600)
