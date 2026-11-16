"""显式将已验证的恢复实例切换为线上主库，失败时恢复原数据目录。"""
import fcntl
import json
from pathlib import Path
import re
import signal
import subprocess

root = Path('/opt/onefolio')
config = root / 'deploy/data-platform'
backup = root / 'backups/postgres'
primary = 'onefolio-data-postgres-primary-1'
replica = 'onefolio-data-postgres-replica-1'
apps = ['onefolio-api-1-1', 'onefolio-api-2-1', 'onefolio-worker-1']
data_compose = ['docker', 'compose', '-f', str(config / 'compose.yaml')]
app_compose = ['docker', 'compose', '--env-file', str(root / 'deploy/.env.server'), '-f', str(root / 'deploy/compose.yaml')]


def run(parameters, **kwargs):
    return subprocess.check_output(parameters, text=True, **kwargs).strip()


def sql(query):
    return run(['docker', 'exec', primary, 'psql', '-U', 'folio_admin', '-d', 'folio', '-At', '-v', 'ON_ERROR_STOP=1', '-c', query])


def clear_cache(role):
    command = 'REDISCLI_AUTH=$(cat /run/secrets/redis_' + role + ') redis-cli "$@"'
    base = ['docker', 'exec', 'onefolio-data-redis-' + role + '-1', 'sh', '-c', command, 'redis-cli']
    keys = run(base + ['--scan', '--pattern', 'folio:v1:*']).splitlines()
    for offset in range(0, len(keys), 250):
        run(base + ['UNLINK', *keys[offset:offset + 250]])


def interrupted(signum, _frame):
    raise InterruptedError('恢复切换收到中断信号 ' + str(signum))


def activate(restore_id):
    if not re.fullmatch(r'\d{8}T\d{6}Z', restore_id):
        raise ValueError('恢复编号无效')
    destination = backup / 'restore' / restore_id
    result_path = destination / 'result.json'
    result = json.loads(result_path.read_text())
    if result.get('status') != 'verified' or result.get('restoreId') != restore_id:
        raise ValueError('恢复实例尚未验证或已经切换')
    restored = destination / 'data'
    if not (restored / '18/docker/PG_VERSION').is_file() or restored.is_symlink():
        raise ValueError('恢复数据目录无效')
    container = 'onefolio-recovery-' + restore_id.lower()
    with (root / 'deploy/.rollout.lock').open('a') as deploy_lock, (backup / '.backup.lock').open('a') as backup_lock:
        fcntl.flock(deploy_lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        fcntl.flock(backup_lock, fcntl.LOCK_EX)
        maintenance = root / 'deploy/control/maintenance'
        if maintenance.exists():
            raise ValueError('当前已处于维护状态，请先核对现有维护任务')
        locations = []
        for service in [primary, replica]:
            mounts = json.loads(run(['docker', 'inspect', '--format', '{{json .Mounts}}', service]))
            location = Path(next(item['Source'] for item in mounts if item['Destination'] == '/var/lib/postgresql'))
            expected = root / 'data' / ('postgres-primary' if service == primary else 'postgres-replica')
            if location != expected or location.is_symlink():
                raise ValueError('数据库数据目录与恢复配置不一致')
            saved = location.with_name(location.name + '.before-' + restore_id)
            if saved.exists():
                raise ValueError('原数据库归档目录已存在')
            locations.append((location, saved))
        timers = ['onefolio-data-base.timer', 'onefolio-data-wal.timer', 'onefolio-data-health.timer']
        active_timers = [timer for timer in timers if subprocess.run(['systemctl', 'is-active', '--quiet', timer]).returncode == 0]
        services_stopped = False
        recovered = False
        activated = False
        previous_handlers = {}
        maintenance.parent.mkdir(parents=True, exist_ok=True)
        maintenance.touch()
        try:
            for signum in [signal.SIGTERM, signal.SIGINT, signal.SIGHUP]:
                previous_handlers[signum] = signal.signal(signum, interrupted)
            for timer in active_timers:
                run(['systemctl', 'stop', timer])
            services_stopped = True
            run(['docker', 'stop', '-t', '90', *apps])
            run(['docker', 'stop', '-t', '60', primary, replica, container])
            auto = restored / '18/docker/postgresql.auto.conf'
            auto.write_text((destination / 'postgresql.auto.conf.before-restore').read_text())
            for location, saved in locations:
                location.rename(saved)
            restored.rename(locations[0][0])
            locations[1][0].mkdir(mode=0o700)
            run(data_compose + ['up', '-d', '--no-deps', '--wait', '--wait-timeout', '120', 'postgres-primary'])
            # 采用当前服务器凭据，兼容备份完成后发生的密钥轮换。
            statements = []
            for role, key in [('folio_admin', 'pg_admin'), ('folio_app', 'pg_app'), ('folio_read', 'pg_read'), ('folio_replicator', 'pg_replication')]:
                password = (config / 'secrets' / key).read_text().strip().replace("'", "''")
                statements.append("ALTER ROLE " + role + " PASSWORD '" + password + "';")
            run(['docker', 'exec', '-i', primary, 'psql', '-U', 'folio_admin', '-d', 'folio', '-v', 'ON_ERROR_STOP=1'], input='\n'.join(statements))
            variables = dict(line.split('=', 1) for line in (root / 'deploy/.env.server').read_text().splitlines() if '=' in line and not line.startswith('#'))
            run(['docker', 'run', '--rm', '--network', 'onefolio-data', '--env-file', str(root / 'deploy/.env.server'),
                 '-e', 'PGHOST=postgres-primary', '-e', 'PGUSER=folio_admin', '-e', 'PGDATABASE=folio',
                 '-e', 'PGPASSWORD_FILE=/run/secrets/pg_admin', '-v', str(config / 'secrets/pg_admin') + ':/run/secrets/pg_admin:ro',
                 variables['API_IMAGE'], 'node', 'scripts/migrate-postgres.mjs'])
            # 还原旧备份也会还原旧登录状态，切换时撤销恢复出来的会话。
            sql("UPDATE tenants SET auth_version=auth_version+1; UPDATE sessions SET revoked_at=EXTRACT(EPOCH FROM CURRENT_TIMESTAMP)::bigint WHERE revoked_at=0")
            sql("SELECT pg_create_physical_replication_slot('onefolio_replica') WHERE NOT EXISTS (SELECT 1 FROM pg_replication_slots WHERE slot_name='onefolio_replica')")
            clear_cache('state')
            clear_cache('cache')
            run(data_compose + ['up', '-d', '--no-deps', '--wait', '--wait-timeout', '180', 'postgres-replica'])
            run(app_compose + ['up', '-d', '--no-deps', '--wait', '--wait-timeout', '180', 'api-1', 'api-2', 'worker'])
            for app in apps[:2]:
                run(['docker', 'exec', app, 'node', '--input-type=module', '-e',
                     "import {createRuntime} from './.tmp/node/runtime.mjs'; const r=await createRuntime(); try {await r.env.DB.query('SELECT 1')} finally {await r.close()}"])
            result.update({'status': 'activated', 'previousDataDirectories': [str(saved) for _, saved in locations]})
            result_path.write_text(json.dumps(result, ensure_ascii=False, indent=2))
            subprocess.run(['docker', 'rm', container], capture_output=True, check=False)
            activated = True
            recovered = True
            return result
        except BaseException:
            if services_stopped:
                subprocess.run(['docker', 'stop', '-t', '30', *apps, primary, replica], capture_output=True)
                for location, saved in locations:
                    if saved.exists():
                        if location.exists():
                            failed = location.with_name(location.name + '.failed-' + restore_id)
                            location.rename(failed)
                        saved.rename(location)
                run(data_compose + ['up', '-d', '--no-deps', '--wait', '--wait-timeout', '120', 'postgres-primary', 'postgres-replica'])
                run(app_compose + ['up', '-d', '--no-deps', '--wait', '--wait-timeout', '180', 'api-1', 'api-2', 'worker'])
                recovered = True
            else:
                recovered = True
            raise
        finally:
            for signum, handler in previous_handlers.items():
                signal.signal(signum, handler)
            if recovered:
                maintenance.unlink(missing_ok=True)
                for timer in active_timers:
                    run(['systemctl', 'start', timer])
                if activated:
                    run(['systemctl', 'start', '--no-block', 'onefolio-data-base.service'])
