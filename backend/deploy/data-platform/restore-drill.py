"""从COS下载并恢复到独立目录，校验物理备份和基础备份之后的WAL。"""
import argparse
import fcntl
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import subprocess
import tarfile
import time

parser = argparse.ArgumentParser()
parser.add_argument('--database', default='folio')
args = parser.parse_args()
if not re.fullmatch(r'[a-z_][a-z0-9_]*', args.database):
    raise ValueError('数据库名称无效')
root = Path('/opt/onefolio/backups/postgres')
config = Path('/opt/onefolio/deploy/data-platform')
lock = (root / '.restore.lock').open('a')
fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
compose = ['docker', 'compose', '-f', str(config / 'compose.yaml')]
image = 'postgres:18-bookworm@sha256:f1ea2a1a4fb7b68d4836be1fdcb8a6466a89b072158bf9d97663600538c294c5'
snapshot = sorted(path for path in (root / 'base').iterdir() if re.fullmatch(r'\d{8}T\d{6}Z', path.name))[-1]
name = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
destination = root / 'restore' / name
destination.mkdir(mode=0o700)
marker = 'onefolio_drill_' + name.lower()
container = 'onefolio-recovery-' + name.lower()

def run(parameters):
    return subprocess.check_output(parameters, text=True).strip()

def sql(container_name, query):
    return run(['docker', 'exec', container_name, 'psql', '-U', 'folio_admin', '-d', args.database, '-At', '-v', 'ON_ERROR_STOP=1', '-c', query])

def download(logical, target):
    receipt = root / 'spool' / (logical + '.gcm.json')
    run(compose + ['run', '--rm', '--no-deps', 'backup-upload', 'restore',
        str(receipt).replace(str(root), '/backups', 1), str(target).replace(str(root), '/backups', 1)])

started = False
primary = 'onefolio-data-postgres-primary-1'
try:
    sql(primary, 'CREATE TABLE IF NOT EXISTS public._onefolio_restore_probe(id TEXT PRIMARY KEY)')
    sql(primary, "INSERT INTO public._onefolio_restore_probe VALUES('" + marker + "')")
    target_wal = sql(primary, "SELECT pg_walfile_name(pg_create_restore_point('" + marker + "'))")
    if not re.fullmatch(r'[0-9A-F]{24}', target_wal):
        raise RuntimeError('恢复点WAL文件名无效')
    sql(primary, 'SELECT pg_switch_wal()')
    for _ in range(120):
        archived = sql(primary, "SELECT COALESCE(last_archived_wal,'') FROM pg_stat_archiver")
        if archived >= target_wal and (root / 'wal' / target_wal).exists():
            break
        time.sleep(.5)
    else:
        raise RuntimeError('恢复点WAL尚未完成本机归档')
    subprocess.run(['python3', str(config / 'run-backups.py')], check=True)
    for file in ['base.tar.gz', 'pg_wal.tar.gz', 'backup_manifest']:
        download('base/' + snapshot.name + '/' + file, destination / file)
    data = destination / 'data/18/docker'
    data.mkdir(parents=True, mode=0o700)
    # Python's data filter rejects absolute paths, escaping symlinks and devices.
    with tarfile.open(destination / 'base.tar.gz') as archive:
        archive.extractall(data, filter='data')
    wal = data / 'pg_wal'
    wal.mkdir(exist_ok=True)
    with tarfile.open(destination / 'pg_wal.tar.gz') as archive:
        archive.extractall(wal, filter='data')
    verify = run(['docker', 'run', '--rm', '--network', 'none', '--entrypoint', 'pg_verifybackup',
        '-v', str(data) + ':/restore:ro', '-v', str(destination / 'backup_manifest') + ':/backup_manifest:ro', image,
        '--manifest-path=/backup_manifest', '/restore'])
    manifest = json.loads((destination / 'backup_manifest').read_text())
    start = manifest['WAL-Ranges'][0]
    high, low = [int(part, 16) for part in start['Start-LSN'].split('/')]
    segment = ((high << 32) + low) // (16 * 1024 * 1024)
    first = f"{start['Timeline']:08X}{segment // 256:08X}{segment % 256:08X}"
    archive_root = destination / 'wal'
    archive_root.mkdir(mode=0o700)
    downloaded = 0
    for receipt in sorted((root / 'spool/wal').glob('*.gcm.json')):
        filename = receipt.name.removesuffix('.gcm.json')
        if re.fullmatch(r'[0-9A-F]{24}', filename) and filename >= first:
            download('wal/' + filename, archive_root / filename)
            downloaded += 1
    if not (archive_root / target_wal).exists():
        raise RuntimeError('COS缺少恢复点WAL，保留归档并重试上传')
    with (data / 'postgresql.auto.conf').open('a') as output:
        output.write("\nrestore_command = 'cp /wal-restore/%f %p'\n")
        output.write("recovery_target_name = '" + marker + "'\nrecovery_target_action = 'promote'\n")
    (data / 'recovery.signal').touch()
    uid = int(run(['docker', 'run', '--rm', '--entrypoint', 'id', image, '-u', 'postgres']))
    gid = int(run(['docker', 'run', '--rm', '--entrypoint', 'id', image, '-g', 'postgres']))
    for path in [data, *data.rglob('*'), archive_root, *archive_root.iterdir()]:
        os.chown(path, uid, gid)
    data.chmod(0o700)
    run(['docker', 'run', '-d', '--name', container, '--network', 'none', '--memory', '384m', '--shm-size', '64m',
        '-e', 'PGDATA=/var/lib/postgresql/18/docker', '-v', str(destination / 'data') + ':/var/lib/postgresql',
        '-v', str(archive_root) + ':/wal-restore:ro', image, 'postgres', '-c', 'shared_buffers=64MB',
        '-c', 'max_connections=30', '-c', 'archive_mode=off'])
    started = True
    for attempt in range(90):
        result = subprocess.run(['docker', 'exec', container, 'pg_isready', '-U', 'folio_admin', '-d', args.database], capture_output=True)
        if result.returncode == 0 and sql(container, 'SELECT pg_is_in_recovery()') == 'f':
            break
        time.sleep(1)
    else:
        raise RuntimeError('恢复实例启动超时，请检查容器日志')
    if sql(container, "SELECT COUNT(*) FROM public._onefolio_restore_probe WHERE id='" + marker + "'") != '1':
        raise RuntimeError('基础备份之后的WAL标记未恢复')
    if sql(container, 'SELECT pg_is_in_recovery()') != 'f':
        raise RuntimeError('恢复目标未完成受控升主')
    counts = {}
    schemas = sql(primary, "SELECT table_schema FROM information_schema.tables WHERE table_name='tenants' AND (table_schema='public' OR table_schema~'^import_[0-9]+$')").splitlines()
    for schema in schemas:
        if not re.fullmatch(r'public|import_[0-9]+', schema):
            raise ValueError('验收schema名称无效')
        tables = sql(primary, "SELECT table_name FROM information_schema.tables WHERE table_schema='" + schema + "' AND table_name<>'_onefolio_restore_probe' ORDER BY table_name").splitlines()
        for table in tables:
            if not re.fullmatch(r'[a-z][a-z0-9_]+', table):
                raise ValueError('验收表名无效')
            query = 'SELECT COUNT(*) FROM ' + schema + '.' + table
            actual, expected = sql(container, query), sql(primary, query)
            if actual != expected:
                raise RuntimeError('恢复行数不一致 ' + table)
            counts[schema + '.' + table] = int(actual)
    result = {'status': 'verified', 'snapshot': snapshot.name, 'restorePoint': marker, 'targetWal': target_wal, 'walSegments': downloaded,
        'manifest': verify, 'rows': counts, 'destination': str(destination), 'database': args.database, 'at': datetime.now(timezone.utc).isoformat()}
    (destination / 'result.json').write_text(json.dumps(result, ensure_ascii=False, indent=2))
    print(json.dumps(result, ensure_ascii=False))
finally:
    if started:
        logs = subprocess.run(['docker', 'logs', container], capture_output=True, text=True)
        (destination / 'postgres.log').write_text(logs.stdout + logs.stderr)
        subprocess.run(['docker', 'stop', container], check=False, stdout=subprocess.DEVNULL)
        subprocess.run(['docker', 'rm', '-v', container], check=False, stdout=subprocess.DEVNULL)
    sql(primary, 'DROP TABLE IF EXISTS public._onefolio_restore_probe')
