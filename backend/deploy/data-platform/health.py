"""输出主从、WAL、Redis与磁盘的结构化健康指标。"""
import json
import os
import subprocess
import time

def sql(container, query):
    return subprocess.check_output(['docker', 'exec', container, 'psql', '-U', 'folio_admin', '-d', 'folio', '-At', '-v', 'ON_ERROR_STOP=1', '-c', query], text=True).strip()

primary = json.loads(sql('onefolio-data-postgres-primary-1', """SELECT json_build_object(
  'recovery',pg_is_in_recovery(),'lsn',pg_current_wal_lsn()::text,
  'replicas',(SELECT COALESCE(json_agg(json_build_object('name',application_name,'state',state,'sync',sync_state,
    'lagBytes',pg_wal_lsn_diff(pg_current_wal_lsn(),replay_lsn),'replayLagSeconds',EXTRACT(EPOCH FROM replay_lag))),'[]') FROM pg_stat_replication),
  'slots',(SELECT COALESCE(json_agg(json_build_object('name',slot_name,'active',active,'walStatus',wal_status,
    'retainedBytes',pg_wal_lsn_diff(pg_current_wal_lsn(),restart_lsn))),'[]') FROM pg_replication_slots),
  'archiveFailures',(SELECT failed_count FROM pg_stat_archiver),'lastArchive',(SELECT last_archived_time FROM pg_stat_archiver))"""))
replica = json.loads(sql('onefolio-data-postgres-replica-1', "SELECT json_build_object('recovery',pg_is_in_recovery(),'replayLsn',pg_last_wal_replay_lsn()::text)"))
redis = {}
for role in ['state', 'cache']:
    output = subprocess.check_output(['docker', 'exec', 'onefolio-data-redis-' + role + '-1', 'sh', '-c',
        'REDISCLI_AUTH=$(cat /run/secrets/redis_' + role + ') redis-cli INFO'], text=True)
    values = dict(line.split(':', 1) for line in output.splitlines() if ':' in line)
    redis[role] = {key: values.get(key) for key in ['used_memory', 'maxmemory', 'maxmemory_policy',
        'evicted_keys', 'rejected_connections', 'aof_enabled', 'aof_last_write_status', 'aof_last_bgrewrite_status']}
disk = os.statvfs('/opt/onefolio/data')
free = disk.f_bavail * disk.f_frsize
total = disk.f_blocks * disk.f_frsize
ok = (not primary['recovery'] and replica['recovery'] and bool(primary['replicas'])
    and all(row['state'] == 'streaming' and row['lagBytes'] is not None and row['lagBytes'] < 16 * 1024 * 1024 for row in primary['replicas'])
    and all(row['walStatus'] not in ['lost', 'unreserved'] for row in primary['slots'])
    and redis['state']['aof_enabled'] == '1' and redis['state']['aof_last_write_status'] == 'ok'
    and int(redis['state']['used_memory']) < int(redis['state']['maxmemory']) * .9 and free > total * .15)
print(json.dumps({'event': 'data.health', 'at': int(time.time()), 'ok': ok, 'postgres': primary,
    'replica': replica, 'redis': redis, 'disk': {'freeBytes': free, 'totalBytes': total}}, ensure_ascii=False))
raise SystemExit(0 if ok else 1)
