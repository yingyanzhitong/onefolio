#!/bin/sh
set -eu
umask 077
name=$(date -u +%Y%m%dT%H%M%SZ)
stage=$(mktemp -d /backups/base/.partial.XXXXXXXX)
password=$(cat /run/secrets/pg_replication)
printf 'postgres-primary:5432:replication:folio_replicator:%s\n' "$password" > /tmp/folio-backup.pgpass
unset password
export PGPASSFILE=/tmp/folio-backup.pgpass
pg_basebackup -h postgres-primary -U folio_replicator -D "$stage" -Ft -z -X stream --checkpoint=spread
# pg_verifybackup verifies uncompressed backups. The restore drill also checks
# the archive checksums and starts a separate recovered PostgreSQL instance.
test -s "$stage/base.tar.gz"
test -s "$stage/pg_wal.tar.gz"
mv "$stage" "/backups/base/$name"
printf '%s\n' "$name"
