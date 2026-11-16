import gzip
import hashlib
import importlib.util
import json
from pathlib import Path
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

sys.dont_write_bytecode = True


def load_script(name):
    path = Path('deploy/data-platform') / (name + '.py')
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


backup = load_script('run-backups')
restore = load_script('restore-from-cos')
activation = load_script('activate-restored')


class BackupTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        backup.root = self.root
        (self.root / 'spool/wal').mkdir(parents=True)
        (self.root / 'wal').mkdir()
        self.logical = 'wal/000000010000000000000001'
        self.source = self.root / self.logical
        self.plain = b'wal-data' * 1000
        self.source.write_bytes(self.plain)
        self.receipt = self.root / 'spool' / (self.logical + '.gcm.uploaded.json')
        self.cipher = self.root / 'spool' / (self.logical + '.gcm')

    def verified_receipt(self):
        self.receipt.write_text(json.dumps({
            'verifiedAt': '2026-11-13T00:00:00Z',
            'objectKey': 'yingji/backups/postgres/' + self.logical + '.gcm',
            'plainSha256': hashlib.sha256(self.plain).hexdigest(),
            'sha256': hashlib.sha256(b'encrypted').hexdigest(),
        }))
        self.cipher.write_bytes(b'encrypted')

    def test_verified_files_are_released_and_receipt_is_preserved(self):
        self.verified_receipt()
        backup.upload(self.source, self.logical)
        self.assertFalse(self.source.exists())
        self.assertFalse(self.cipher.exists())
        self.assertTrue(self.receipt.exists())

    def test_upload_failure_preserves_source(self):
        with patch.object(backup, 'run', side_effect=RuntimeError('upload failed')):
            with self.assertRaises(RuntimeError):
                backup.upload(self.source, self.logical)
        self.assertEqual(self.source.read_bytes(), self.plain)

    def test_changed_source_is_preserved(self):
        self.verified_receipt()
        self.source.write_bytes(b'changed')
        with self.assertRaises(ValueError):
            backup.upload(self.source, self.logical)
        self.assertTrue(self.source.exists())

    def test_changed_cipher_preserves_both_files(self):
        self.verified_receipt()
        self.cipher.write_bytes(b'changed')
        with self.assertRaises(ValueError):
            backup.upload(self.source, self.logical)
        self.assertTrue(self.source.exists())
        self.assertTrue(self.cipher.exists())

    def test_legacy_gzip_is_verified_before_cleanup(self):
        self.verified_receipt()
        compressed = self.source.with_suffix('.gz')
        compressed.write_bytes(gzip.compress(self.plain))
        self.source.unlink()
        backup.upload(compressed, self.logical, compressed=True)
        self.assertFalse(compressed.exists())

    def test_incomplete_cos_snapshot_is_excluded(self):
        objects = []
        for name in restore.base_files:
            for suffix in ['.gcm', '.gcm.json']:
                objects.append({'name': 'base/20261113T000000Z/' + name + suffix,
                                'bytes': 10, 'modifiedAt': '2026-11-13T00:00:01Z'})
        self.assertEqual(restore.snapshots(objects)[0]['bytes'], 30)
        self.assertEqual(restore.snapshots(objects[:-1]), [])


class ActivationTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        activation.root = self.root
        activation.config = self.root / 'deploy/data-platform'
        activation.backup = self.root / 'backups/postgres'
        (activation.config / 'secrets').mkdir(parents=True)
        for name in ['pg_admin', 'pg_app', 'pg_read', 'pg_replication']:
            (activation.config / 'secrets' / name).write_text('test-password')
        (self.root / 'deploy/.env.server').write_text('API_IMAGE=sha256:test\n')
        self.restore_id = '20261113T120000Z'
        self.destination = activation.backup / 'restore' / self.restore_id
        data = self.destination / 'data/18/docker'
        data.mkdir(parents=True)
        (data / 'PG_VERSION').write_text('18')
        (data / 'marker').write_text('restored')
        (data / 'postgresql.auto.conf').write_text('restore command')
        (self.destination / 'postgresql.auto.conf.before-restore').write_text('original config')
        self.result = self.destination / 'result.json'
        self.result.write_text(json.dumps({'status': 'verified', 'restoreId': self.restore_id}))
        for role in ['primary', 'replica']:
            path = self.root / 'data' / ('postgres-' + role)
            path.mkdir(parents=True)
            (path / 'marker').write_text('old-' + role)
        self.calls = []
        self.fail_migration = False

    def run_command(self, arguments, **kwargs):
        self.calls.append(arguments)
        if arguments[:2] == ['docker', 'inspect']:
            role = 'primary' if arguments[-1] == activation.primary else 'replica'
            return json.dumps([{'Destination': '/var/lib/postgresql',
                                'Source': str(self.root / 'data' / ('postgres-' + role))}])
        if self.fail_migration and 'scripts/migrate-postgres.mjs' in arguments:
            raise RuntimeError('migration failed')
        return ''

    def activate(self):
        with patch.object(activation, 'run', side_effect=self.run_command), \
                patch.object(activation, 'sql', return_value=''), \
                patch.object(activation, 'clear_cache'), \
                patch.object(activation.subprocess, 'run', return_value=SimpleNamespace(returncode=0)):
            return activation.activate(self.restore_id)

    def test_activation_preserves_original_data(self):
        self.assertEqual(self.activate()['status'], 'activated')
        current = self.root / 'data/postgres-primary/18/docker/marker'
        previous = self.root / 'data' / ('postgres-primary.before-' + self.restore_id) / 'marker'
        self.assertEqual(current.read_text(), 'restored')
        self.assertEqual(previous.read_text(), 'old-primary')
        self.assertFalse((self.root / 'deploy/control/maintenance').exists())

    def test_migration_failure_restores_original_directories(self):
        self.fail_migration = True
        with self.assertRaises(RuntimeError):
            self.activate()
        for role in ['primary', 'replica']:
            marker = self.root / 'data' / ('postgres-' + role) / 'marker'
            self.assertEqual(marker.read_text(), 'old-' + role)
        self.assertFalse((self.root / 'deploy/control/maintenance').exists())

    def test_unverified_instance_is_rejected_before_stopping_services(self):
        self.result.write_text(json.dumps({'status': 'failed', 'restoreId': self.restore_id}))
        with self.assertRaises(ValueError):
            self.activate()
        self.assertEqual(self.calls, [])


if __name__ == '__main__':
    unittest.main(verbosity=2)
