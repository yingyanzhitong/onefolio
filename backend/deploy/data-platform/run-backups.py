"""生成并上传数据库备份，校验完成后清理服务器副本，保留恢复清单。"""
import argparse
from datetime import datetime, timedelta, timezone
import fcntl
import gzip
import hashlib
import json
from pathlib import Path
import re
import subprocess

config = Path('/opt/onefolio/deploy/data-platform')
root = Path('/opt/onefolio/backups/postgres')
compose = ['docker', 'compose', '-f', str(config / 'compose.yaml')]


def run(service, *parameters):
    output = subprocess.check_output(compose + ['run', '--rm', '--no-deps', service, *parameters], text=True)
    return output.strip()


def digest(contents):
    value = hashlib.sha256()
    for chunk in iter(lambda: contents.read(1024 * 1024), b''):
        value.update(chunk)
    return value.hexdigest()


def upload(source, logical, compressed=False):
    receipt = root / 'spool' / (logical + '.gcm.uploaded.json')
    if not receipt.exists():
        if compressed:
            raise ValueError('压缩归档缺少上传回执，保留文件 ' + source.name)
        run('backup-upload', 'upload', str(source).replace(str(root), '/backups', 1), logical)
    record = json.loads(receipt.read_text())
    if not record.get('verifiedAt') or not record.get('objectKey', '').endswith('/' + logical + '.gcm'):
        raise ValueError('备份上传回执无效，保留文件 ' + source.name)
    opener = gzip.open if compressed else open
    with opener(source, 'rb') as contents:
        actual = digest(contents)
    if actual != record.get('plainSha256'):
        raise ValueError('备份原文件与回执不一致，保留文件 ' + source.name)
    encrypted = root / 'spool' / (logical + '.gcm')
    if encrypted.exists():
        with encrypted.open('rb') as contents:
            encrypted_digest = digest(contents)
        if encrypted_digest != record.get('sha256'):
            raise ValueError('加密文件与上传回执不一致，保留文件 ' + source.name)
        encrypted.unlink()
    size = source.stat().st_size
    source.unlink()
    return size


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', action='store_true')
    parser.add_argument('--wait', action='store_true')
    args = parser.parse_args()
    with (root / '.backup.lock').open('a') as lock:
        # 全量备份等待正在进行的上传结束，避免错过每天的全量任务。
        flags = fcntl.LOCK_EX if args.base or args.wait else fcntl.LOCK_EX | fcntl.LOCK_NB
        try:
            fcntl.flock(lock, flags)
        except BlockingIOError:
            return
        if args.base:
            name = run('postgres-backup')
            if not re.fullmatch(r'\d{8}T\d{6}Z', name):
                raise ValueError('基础备份输出名称无效')
        reclaimed = 0
        complete = sorted(path for path in (root / 'base').iterdir() if re.fullmatch(r'\d{8}T\d{6}Z', path.name))
        for directory in complete:
            for file in sorted(directory.iterdir()):
                if not file.is_file() or file.name not in ['base.tar.gz', 'pg_wal.tar.gz', 'backup_manifest']:
                    raise ValueError('基础备份目录包含未识别文件')
                reclaimed += upload(file, 'base/' + directory.name + '/' + file.name)
            directory.rmdir()
        for file in sorted((root / 'wal').iterdir()):
            segment = file.name.removesuffix('.gz')
            if re.fullmatch(r'[0-9A-F]{24}|[0-9A-F]{8}\.history|[0-9A-F]{24}\.[0-9A-F]{8}\.backup', segment):
                reclaimed += upload(file, 'wal/' + segment, compressed=file.name.endswith('.gz'))
        # COS保留30天，服务器的小型恢复清单多保留5天，覆盖异步过期时间。
        threshold = (datetime.now(timezone.utc) - timedelta(days=35)).timestamp()
        for file in (root / 'spool').rglob('*.json'):
            if file.stat().st_mtime < threshold:
                file.unlink()
        print(json.dumps({'event': 'backup.completed', 'base': args.base, 'releasedBytes': reclaimed,
                          'at': datetime.now(timezone.utc).isoformat()}))


if __name__ == '__main__':
    main()
