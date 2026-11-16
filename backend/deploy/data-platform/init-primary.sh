#!/bin/sh
set -eu
psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" --set=ON_ERROR_STOP=1 \
  --set=app_password="$(cat /run/secrets/pg_app)" \
  --set=read_password="$(cat /run/secrets/pg_read)" \
  --set=replication_password="$(cat /run/secrets/pg_replication)" <<'SQL'
CREATE ROLE folio_app LOGIN PASSWORD :'app_password' CONNECTION LIMIT 12;
CREATE ROLE folio_read LOGIN PASSWORD :'read_password' CONNECTION LIMIT 8;
CREATE ROLE folio_replicator LOGIN REPLICATION PASSWORD :'replication_password' CONNECTION LIMIT 4;
ALTER ROLE folio_read SET default_transaction_read_only = on;
GRANT CONNECT ON DATABASE folio TO folio_app, folio_read;
GRANT USAGE ON SCHEMA public TO folio_app, folio_read;
ALTER DEFAULT PRIVILEGES FOR ROLE folio_admin IN SCHEMA public GRANT SELECT,INSERT,UPDATE,DELETE ON TABLES TO folio_app;
ALTER DEFAULT PRIVILEGES FOR ROLE folio_admin IN SCHEMA public GRANT SELECT ON TABLES TO folio_read;
ALTER DEFAULT PRIVILEGES FOR ROLE folio_admin IN SCHEMA public GRANT USAGE,SELECT ON SEQUENCES TO folio_app;
SELECT pg_create_physical_replication_slot('onefolio_replica');
SQL
printf '\nhost replication folio_replicator all scram-sha-256\n' >> "$PGDATA/pg_hba.conf"
