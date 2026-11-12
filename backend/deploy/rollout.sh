#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

mode=${1:?缺少模式}
root=${2:?缺少服务目录}
[[ "$root" = /* && -d "$root/deploy" ]] || { echo '服务目录无效' >&2; exit 1; }
cd "$root/deploy"
compose() { docker compose --env-file .env.server -f compose.yaml "$@"; }
health_url=${ONEFOLIO_DEPLOY_HEALTH_URL:-http://127.0.0.1:8080/health}
files=(Dockerfile .dockerignore package.json package-lock.json .tmp/node migrations-postgres scripts)

current_version() {
  python3 - <<'PY'
import re
from pathlib import Path
versions = re.findall(r'^API_VERSION=(\d+\.\d+\.\d+)$', Path('.env.server').read_text(), re.M)
assert len(versions) == 1, '服务器API_VERSION配置无效'
print(versions[0])
PY
}

check_instance() {
  local container
  container=$(compose ps -q "$1")
  [[ -n "$container" ]] || return 1
  docker exec "$container" node -e '
    const [version, instance] = process.argv.slice(1);
    fetch("http://127.0.0.1:3000/health", {signal: AbortSignal.timeout(15000)})
      .then(async response => {
        const data = await response.json();
        if (!response.ok || data.version !== version || data.instanceId !== instance) throw Error("实例健康或版本检查失败");
      }).catch(error => {console.error(error.message); process.exit(1);});
  ' "$2" "$1"
}

check_ingress() {
  python3 - "$health_url" "$@" <<'PY'
import json, sys, time, urllib.request
url, version, *instances = sys.argv[1:]
deadline = time.monotonic() + 60
seen = set()
while time.monotonic() < deadline:
    try:
        with urllib.request.urlopen(url, timeout=10) as response:
            data = json.load(response)
            if response.status == 200 and data.get('version') == version:
                seen.add(data.get('instanceId'))
        if set(instances) <= seen:
            break
    except (OSError, ValueError):
        pass
    time.sleep(0.5)
else:
    raise SystemExit('Nginx入口未能确认目标版本和实例健康')
PY
}

preflight() {
  command -v flock >/dev/null
  compose config --quiet
  grep -qx DATA_BACKEND=postgresql .env.server || { echo "数据后端切换必须使用冻结迁移流程" >&2; return 1; }
  current=$(current_version)
  docker image inspect "onefolio-api:$current" >/dev/null
  check_instance api-1 "$current"
  check_instance api-2 "$current"
  check_ingress "$current" api-1 api-2
}

if [[ "$mode" = --check ]]; then
  preflight
  printf '{"version":"%s"}\n' "$current"
  exit 0
fi
[[ "$mode" = --apply && $# = 6 ]] || { echo '部署参数无效' >&2; exit 1; }
staging=$3
target=$4
expected=$5
checksum=$6
[[ "$target" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ && "$expected" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ && "$checksum" =~ ^[a-f0-9]{64}$ ]] || exit 1
[[ "$staging" = /tmp/onefolio-deploy.* && -d "$staging" && "$target" != "$expected" ]] || exit 1
exec 9>.rollout.lock
flock -n 9 || { echo '已有部署运行中，请等待其完成' >&2; exit 1; }
preflight
[[ "$current" = "$expected" ]] || { echo '线上版本已变化，请重新执行部署' >&2; exit 1; }
[[ "$(sha256sum "$staging/.tmp/node/server.mjs" | cut -d ' ' -f 1)" = "$checksum" ]] || exit 1
python3 - "$staging/package.json" "$target" <<'PY'
import json, sys
from pathlib import Path
assert json.loads(Path(sys.argv[1]).read_text())['version'] == sys.argv[2], '部署包版本不符'
PY

backup="$root/.tmp/deploy-backups/$(date -u +%Y%m%dT%H%M%SZ)-$target-$$"
mkdir -p "$backup"
cp -p .env.server "$backup/env.server"
for file in "${files[@]}"; do
  mkdir -p "$backup/$(dirname "$file")"
  cp -a "$root/$file" "$backup/$file"
done
echo "构建镜像onefolio-api:${target}，备份目录${backup}"
docker build -t "onefolio-api:$target" "$staging"
image_id=$(docker image inspect "onefolio-api:$target" --format '{{.Id}}')
[[ "$image_id" =~ ^sha256:[a-f0-9]{64}$ ]] || exit 1
# Validate additive schema changes before rolling either API. Data backend rollback is a separate operation.
docker run --rm --network onefolio-data --env-file .env.server \
  -e PGHOST=postgres-primary -e PGUSER=folio_admin -e PGDATABASE=folio -e PGPASSWORD_FILE=/run/secrets/pg_admin \
  -v "$root/deploy/data-platform/secrets/pg_admin:/run/secrets/pg_admin:ro" "$image_id" node scripts/migrate-postgres.mjs

rollback_first=api-1
rollback() {
  cp -p "$backup/env.server" .env.server || return 1
  compose stop worker || return 1
  local service other=api-2
  [[ "$rollback_first" = api-2 ]] && other=api-1
  for service in "$rollback_first" "$other"; do
    compose up -d --no-deps --wait --wait-timeout 60 "$service" || return 1
    check_instance "$service" "$current" || return 1
    check_ingress "$current" "$service" || return 1
  done
  compose up -d --no-deps --wait --wait-timeout 120 worker || return 1
  for file in "${files[@]}"; do cp -a "$backup/$file/." "$root/$file/" 2>/dev/null || cp -p "$backup/$file" "$root/$file" || return 1; done
}
failed() {
  local status=$1
  (( BASH_SUBSHELL == 0 )) || exit "$status"
  trap - ERR INT TERM HUP
  echo "部署失败，开始逐实例回滚至$current" >&2
  if rollback; then echo "已回滚至$current" >&2
  else echo "回滚失败，需要人工检查，备份目录$backup" >&2; fi
  exit "$status"
}
trap 'failed $?' ERR
trap 'failed 130' INT
trap 'failed 143' TERM
trap 'failed 129' HUP

for file in "${files[@]}"; do
  if [[ -d "$staging/$file" ]]; then mkdir -p "$root/$file"; cp -a "$staging/$file/." "$root/$file/";
  else cp "$staging/$file" "$root/$file"; fi
done
python3 - "$target" "$image_id" <<'PY'
import os, re, sys, tempfile
from pathlib import Path
p = Path('.env.server')
info = p.stat()
updated = re.sub(r'^API_VERSION=.*$', 'API_VERSION=' + sys.argv[1], p.read_text(), flags=re.M)
updated = re.sub(r'^API_IMAGE=.*$', 'API_IMAGE=' + sys.argv[2], updated, flags=re.M)
with tempfile.NamedTemporaryFile(mode='w', dir='.', prefix='.env.server.', delete=False) as tmp:
    tmp.write(updated)
    os.fchmod(tmp.fileno(), 0o600)
    os.fchown(tmp.fileno(), info.st_uid, info.st_gid)
os.replace(tmp.name, p)
PY
for service in api-1 api-2; do
  rollback_first=$service
  echo "更新${service}并验证数据库与Nginx入口"
  compose up -d --no-deps --wait --wait-timeout 60 "$service"
  check_instance "$service" "$target"
  container=$(compose ps -q "$service")
  [[ "$(docker exec "$container" sha256sum /app/.tmp/node/server.mjs | cut -d ' ' -f 1)" = "$checksum" ]]
  check_ingress "$target" "$service"
done
check_ingress "$target" api-1 api-2
compose up -d --no-deps --wait --wait-timeout 120 worker
trap - ERR INT TERM HUP
echo "部署完成，两个实例及Nginx入口已确认版本$target"
