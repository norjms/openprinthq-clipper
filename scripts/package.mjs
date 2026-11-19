// Zip dist/chromium (Chrome Web Store, Edge Add-ons, Load unpacked) and dist/firefox (addons.mozilla.org or
// web-ext sign) into packages/. Uses web-ext's own zipper so both stores get the same layout.
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdirSync, renameSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const outDir = join(root, 'packages');
mkdirSync(outDir, { recursive: true });
const bin = join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'web-ext.cmd' : 'web-ext');
for (const target of ['chromium', 'firefox']) {
  const name = `openprinthq-clipper-${target}-${version}.zip`;
  const dest = join(outDir, name);
  if (existsSync(dest)) rmSync(dest);
  execFileSync(bin, ['build', '--source-dir', join(root, 'dist', target), '--artifacts-dir', outDir,
    '--filename', name, '--overwrite-dest'], { stdio: 'inherit', shell: process.platform === 'win32' });
  console.log(`packaged ${dest}`);
}
// Source archive for AMO review (it asks for one when code is processed; ours is not, but it is handy).
const src = join(outDir, `openprinthq-clipper-source-${version}.zip`);
execFileSync('git', ['archive', '--format=zip', '-o', src, 'HEAD'], { cwd: root, stdio: 'ignore' });
console.log(`packaged ${src}`);
