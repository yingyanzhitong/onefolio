#!/bin/sh
set -eu
if [ "$(id -u)" = 0 ]; then
  install -d -m 0700 -o postgres -g postgres "$(dirname "$PGDATA")"
  exec gosu postgres "$0"
fi
umask 077
password=$(cat /run/secrets/pg_replication)
printf '%s:%s:replication:folio_replicator:%s\n' "$PG_PRIMARY_HOST" "$PG_PRIMARY_PORT" "$password" > /tmp/folio-replication.pgpass
unset password
export PGPASSFILE=/tmp/folio-replication.pgpass
PG_REPLICATION_SLOT=${PG_REPLICATION_SLOT:-onefolio_replica}
case "$PG_REPLICATION_SLOT" in *[!a-z0-9_]*|'') echo "复制槽名无效" >&2; exit 1;; esac
export PGSSLMODE="$PG_REPLICATION_SSLMODE"
if [ -n "${PG_REPLICATION_SSLROOTCERT:-}" ]; then export PGSSLROOTCERT="$PG_REPLICATION_SSLROOTCERT"; fi
if [ ! -f "$PGDATA/PG_VERSION" ]; then
  if [ -e "$PGDATA" ]; then
    echo '从库数据目录已存在但缺少PG_VERSION，请人工核对目录。' >&2
    exit 1
  fi
  stage=$(mktemp -d "$(dirname "$PGDATA")/bootstrap.XXXXXXXX")
  pg_basebackup -h "$PG_PRIMARY_HOST" -p "$PG_PRIMARY_PORT" -U folio_replicator \
    -D "$stage" -X stream -S "$PG_REPLICATION_SLOT" -R --checkpoint=fast
  mv "$stage" "$PGDATA"
fi
[ "$(cat "$PGDATA/PG_VERSION")" = 18 ] || { echo '从库PostgreSQL大版本不匹配' >&2; exit 1; }
[ -f "$PGDATA/standby.signal" ] || { echo '从库缺少standby.signal，请先核对节点角色' >&2; exit 1; }
exec postgres -D "$PGDATA" -c shared_buffers=64MB -c work_mem=2MB -c max_connections=30 \
  -c hot_standby=on -c archive_mode=off \
  -c "primary_conninfo=host=$PG_PRIMARY_HOST port=$PG_PRIMARY_PORT user=folio_replicator application_name=onefolio-replica passfile=/tmp/folio-replication.pgpass sslmode=$PG_REPLICATION_SSLMODE${PG_REPLICATION_SSLROOTCERT:+ sslrootcert=$PG_REPLICATION_SSLROOTCERT}" \
  -c "primary_slot_name=$PG_REPLICATION_SLOT"
