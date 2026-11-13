"""从COS发现备份并恢复到独立PostgreSQL实例，支持显式切换线上。"""
import argparse
from datetime import datetime, timezone
import fcntl
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tarfile
import time

root = Path('/opt/onefolio/backups/postgres')
config = Path('/opt/onefolio/deploy/data-platform')
image = 'postgres:18-bookworm@sha256:f1ea2a1a4fb7b68d4836be1fdcb8a6466a89b072158bf9d97663600538c294c5'
compose = ['docker', 'compose', '-f', str(config / 'compose.yaml')]
base_files = ['base.tar.gz', 'pg_wal.tar.gz', 'backup_manifest']


def run(parameters):
    return subprocess.check_output(parameters, text=True).strip()


def cos(operation, *parameters):
    return json.loads(run(compose + ['run', '--rm', '--no-deps', 'backup-upload', operation, *parameters]))


def snapshots(objects):
    by_name = {item['name']: item for item in objects}
    names = sorted({match[1] for item in objects if (match := re.fullmatch(r'base/(\d{8}T\d{6}Z)/base\.tar\.gz\.gcm', item['name']))})
    result = []
    for name in names:
        keys = ['base/' + name + '/' + file + '.gcm' for file in base_files]
        if all(key in by_name and key + '.json' in by_name for key in keys):
            result.append({'snapshot': name, 'bytes': sum(by_name[key]['bytes'] for key in keys),
                           'uploadedAt': max(by_name[key]['modifiedAt'] for key in keys)})
    return result


def sql(container, query, database='folio'):
    return run(['docker', 'exec', container, 'psql', '-U', 'folio_admin', '-d', database, '-At', '-v', 'ON_ERROR_STOP=1', '-c', query])


def restore(snapshot='latest', target_time=None, target_name=None):
    objects = cos('list')
    choices = snapshots(objects)
    if target_time:
        target = datetime.fromisoformat(target_time.replace('Z', '+00:00'))
        if target.tzinfo is None:
            raise ValueError('恢复时间需要包含时区，例如2026-11-13T11:50:00+08:00')
        target_time = target.astimezone(timezone.utc).isoformat()
        choices = [item for item in choices if datetime.fromisoformat(item['uploadedAt'].replace('Z', '+00:00')) <= target]
    if snapshot != 'latest':
        choices = [item for item in choices if item['snapshot'] == snapshot]
    if not choices:
        raise ValueError('COS中没有符合条件的完整备份')
    selected = choices[-1]
    print('从COS恢复备份 ' + selected['snapshot'], file=sys.stderr, flush=True)
    name = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    destination = root / 'restore' / name
    destination.mkdir(parents=True, mode=0o700, exist_ok=False)
    container = 'onefolio-recovery-' + name.lower()
    started = False
    try:
        for file in base_files:
            print('下载并校验 ' + file, file=sys.stderr, flush=True)
            cos('restore-cos', 'base/' + selected['snapshot'] + '/' + file, str(destination / file).replace(str(root), '/backups', 1))
        data = destination / 'data/18/docker'
        data.mkdir(parents=True, mode=0o700)
        with tarfile.open(destination / 'base.tar.gz') as archive:
            archive.extractall(data, filter='data')
        with tarfile.open(destination / 'pg_wal.tar.gz') as archive:
            archive.extractall(data / 'pg_wal', filter='data')
        manifest_check = run(['docker', 'run', '--rm', '--network', 'none', '--entrypoint', 'pg_verifybackup',
                              '-v', str(data) + ':/restore:ro', '-v', str(destination / 'backup_manifest') + ':/manifest:ro',
                              image, '--manifest-path=/manifest', '/restore'])
        manifest = json.loads((destination / 'backup_manifest').read_text())
        start = manifest['WAL-Ranges'][0]
        high, low = [int(part, 16) for part in start['Start-LSN'].split('/')]
        segment_size = 16 * 1024 * 1024
        first_index = ((high << 32) + low) // segment_size
        first = f"{start['Timeline']:08X}{first_index // 256:08X}{first_index % 256:08X}"
        archive_root = destination / 'wal'
        archive_root.mkdir(mode=0o700)
        available = {item['name'] for item in objects}
        segments = []
        for item in objects:
            match = re.fullmatch(r'wal/([0-9A-F]{24}|[0-9A-F]{8}\.history)\.gcm', item['name'])
            if not match:
                continue
            filename = match[1]
            if len(filename) == 24 and filename < first:
                continue
            if item['name'] + '.json' not in available:
                raise ValueError('WAL归档缺少校验清单 ' + filename)
            if len(filename) == 24:
                segments.append(filename)
            cos('restore-cos', 'wal/' + filename, str(archive_root / filename).replace(str(root), '/backups', 1))
            if len(segments) % 10 == 0:
                print('已下载WAL段 ' + str(len(segments)), file=sys.stderr, flush=True)
        # 同一时间线逐段检查，防止在归档缺口处提前结束恢复。
        by_timeline = {}
        for segment in segments:
            timeline = int(segment[:8], 16)
            index = int(segment[8:16], 16) * 256 + int(segment[16:24], 16)
            by_timeline.setdefault(timeline, []).append(index)
        for timeline, indexes in by_timeline.items():
            indexes.sort()
            expected = first_index if timeline == start['Timeline'] else indexes[0]
            if indexes != list(range(expected, indexes[-1] + 1)):
                raise ValueError('WAL归档存在缺口，保留恢复目录供检查')
        settings = ["restore_command = 'cp /wal-restore/%f %p'", "recovery_target_timeline = 'latest'", "recovery_target_action = 'promote'"]
        if target_time:
            settings.append("recovery_target_time = '" + target_time + "'")
        if target_name:
            if not re.fullmatch(r'[a-z0-9_]+', target_name):
                raise ValueError('恢复点名称无效')
            settings.append("recovery_target_name = '" + target_name + "'")
        auto = data / 'postgresql.auto.conf'
        original_auto = auto.read_text()
        (destination / 'postgresql.auto.conf.before-restore').write_text(original_auto)
        auto.write_text(original_auto + '\n' + '\n'.join(settings) + '\n')
        (data / 'standby.signal').unlink(missing_ok=True)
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
        print('启动独立数据库并回放WAL', file=sys.stderr, flush=True)
        for attempt in range(180):
            ready = subprocess.run(['docker', 'exec', container, 'pg_isready', '-U', 'folio_admin', '-d', 'folio'], capture_output=True)
            if ready.returncode == 0 and sql(container, 'SELECT pg_is_in_recovery()') == 'f':
                break
            if run(['docker', 'inspect', '--format', '{{.State.Running}}', container]) != 'true':
                raise RuntimeError('恢复实例退出，请检查恢复目录中的postgres.log')
            time.sleep(1)
        else:
            raise RuntimeError('恢复实例启动超时')
        replay_lsn = sql(container, 'SELECT pg_last_wal_replay_lsn()')
        if segments and not target_time and not target_name:
            last = max(segments)
            last_start = (int(last[8:16], 16) * 256 + int(last[16:24], 16)) * segment_size
            high, low = [int(part, 16) for part in replay_lsn.split('/')]
            if (high << 32) + low < last_start:
                raise RuntimeError('恢复尚未回放到最后一段归档，保留实例供检查')
        tables = sql(container, "SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('tenants','works','virtual_payment_orders')").splitlines()
        counts = {table: int(sql(container, 'SELECT COUNT(*) FROM ' + table)) for table in tables}
        result = {'status': 'verified', 'restoreId': name, 'snapshot': selected['snapshot'], 'targetTime': target_time,
                  'container': container, 'dataDirectory': str(data), 'walSegments': len(segments), 'replayLsn': replay_lsn, 'rows': counts,
                  'manifest': manifest_check, 'at': datetime.now(timezone.utc).isoformat()}
        (destination / 'result.json').write_text(json.dumps(result, ensure_ascii=False, indent=2))
        # 已验证的实例保留可运行数据，释放下载和解密用的重复文件。
        for file in base_files:
            (destination / file).unlink()
        for file in archive_root.iterdir():
            file.unlink()
        return result
    finally:
        if started:
            logs = subprocess.run(['docker', 'logs', container], capture_output=True, text=True)
            (destination / 'postgres.log').write_text(logs.stdout + logs.stderr)
            if not (destination / 'result.json').exists():
                subprocess.run(['docker', 'stop', container], stdout=subprocess.DEVNULL, check=False)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--list', action='store_true')
    parser.add_argument('--snapshot', default='latest')
    parser.add_argument('--target-time')
    parser.add_argument('--activate', metavar='RESTORE_ID')
    args = parser.parse_args()
    if args.snapshot != 'latest' and not re.fullmatch(r'\d{8}T\d{6}Z', args.snapshot):
        parser.error('备份编号格式无效')
    root.mkdir(parents=True, exist_ok=True)
    with (root / '.restore.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        if args.list:
            result = snapshots(cos('list'))
        elif args.activate:
            from importlib.util import spec_from_file_location, module_from_spec
            spec = spec_from_file_location('activate_restored', config / 'activate-restored.py')
            module = module_from_spec(spec)
            spec.loader.exec_module(module)
            result = module.activate(args.activate)
        else:
            result = restore(args.snapshot, args.target_time)
        print(json.dumps(result, ensure_ascii=False))


if __name__ == '__main__':
    main()
