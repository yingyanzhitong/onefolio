"""从COS恢复到独立实例并核验全量备份之后的恢复点，结束后清理演练数据。"""
from datetime import datetime, timezone
import fcntl
import importlib.util
import json
from pathlib import Path
import shutil
import subprocess
import time

config = Path('/opt/onefolio/deploy/data-platform')
root = Path('/opt/onefolio/backups/postgres')
spec = importlib.util.spec_from_file_location('restore_from_cos', config / 'restore-from-cos.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
marker = 'onefolio_drill_' + datetime.now(timezone.utc).strftime('%Y%m%dt%H%M%Sz')
primary = 'onefolio-data-postgres-primary-1'
result = None
with (root / '.restore.lock').open('a') as lock:
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    existed = module.sql(primary, "SELECT to_regclass('public._onefolio_restore_probe')")
    try:
        module.sql(primary, 'CREATE TABLE IF NOT EXISTS public._onefolio_restore_probe(id TEXT PRIMARY KEY)')
        module.sql(primary, "INSERT INTO public._onefolio_restore_probe VALUES('" + marker + "')")
        target = module.sql(primary, "SELECT pg_walfile_name(pg_create_restore_point('" + marker + "'))")
        module.sql(primary, 'SELECT pg_switch_wal()')
        for attempt in range(120):
            archived = module.sql(primary, "SELECT COALESCE(last_archived_wal,'') FROM pg_stat_archiver")
            if archived >= target:
                break
            time.sleep(.5)
        else:
            raise RuntimeError('恢复点归档超时')
        subprocess.run(['python3', str(config / 'run-backups.py'), '--wait'], check=True)
        result = module.restore(target_name=marker)
        count = module.sql(result['container'], "SELECT COUNT(*) FROM public._onefolio_restore_probe WHERE id='" + marker + "'")
        if count != '1':
            raise RuntimeError('全量备份之后的恢复点数据未还原')
        result.update({'status': 'drill-verified', 'restorePointVerified': True, 'restorePoint': marker})
        destination = root / 'restore' / result['restoreId']
        (destination / 'result.json').write_text(json.dumps(result, ensure_ascii=False, indent=2))
        print(json.dumps(result, ensure_ascii=False))
    finally:
        if existed:
            module.sql(primary, "DELETE FROM public._onefolio_restore_probe WHERE id='" + marker + "'")
        else:
            module.sql(primary, 'DROP TABLE IF EXISTS public._onefolio_restore_probe')
        if result:
            subprocess.run(['docker', 'stop', result['container']], check=True, stdout=subprocess.DEVNULL)
            subprocess.run(['docker', 'rm', result['container']], check=True, stdout=subprocess.DEVNULL)
            if result.get('status') == 'drill-verified':
                shutil.rmtree(root / 'restore' / result['restoreId'] / 'data')
