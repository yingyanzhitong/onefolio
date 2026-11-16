#!/bin/sh
set -eu
umask 077
case "$REDIS_ROLE" in
  state) secret=/run/secrets/redis_state; limit=128mb; policy=noeviction; persistence=yes;;
  cache) secret=/run/secrets/redis_cache; limit=64mb; policy=allkeys-lru; persistence=no;;
  *) echo 'Redis实例用途无效' >&2; exit 1;;
esac
{
  printf 'bind 0.0.0.0\nprotected-mode yes\nport 6379\ndir /data\n'
  printf 'requirepass %s\n' "$(cat "$secret")"
  printf 'maxmemory %s\nmaxmemory-policy %s\n' "$limit" "$policy"
  printf 'appendonly %s\nappendfsync everysec\nsave ""\n' "$persistence"
} > /tmp/folio-redis.conf
chown redis:redis /tmp/folio-redis.conf
exec /usr/local/bin/docker-entrypoint.sh redis-server /tmp/folio-redis.conf
