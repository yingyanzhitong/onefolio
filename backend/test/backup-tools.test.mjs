import test from 'node:test';
import {execFileSync, spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const backend = fileURLToPath(new URL('../', import.meta.url));
const pythonAvailable = spawnSync('python3', ['--version']).status === 0;
test('备份清理、COS目录发现和线上恢复失败回滚', {skip: !pythonAvailable}, () => {
  execFileSync('python3', ['test/backup-tools.py'], {cwd: backend, encoding: 'utf8', stdio: 'pipe'});
});
