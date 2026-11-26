import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const run = (args, cwd) => spawn('npm', args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' });
const backend = run(['run', 'start:dev'], root);
const frontend = run(['run', 'dev'], resolve(root, 'frontend'));
let closing = false;
const shutdown = () => {
  if (closing) return;
  closing = true;
  for (const child of [backend, frontend]) if (child.pid) child.kill();
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
for (const child of [backend, frontend]) {
  child.on('error', (error) => { console.error('Could not start a dev server:', error.message); shutdown(); process.exitCode = 1; });
  child.on('exit', (code) => { if (!closing && code !== null) { process.exitCode = code || 0; shutdown(); } });
}
