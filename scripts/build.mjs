// Build the add-on for Chromium (Chrome, Edge) and Firefox from one source tree.
//   node scripts/build.mjs                    -> dist/chromium, dist/firefox
//   node scripts/build.mjs --hub http://x:8091  -> also grants that hub at install (test builds only)
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const sites = require(join(root, 'src', 'sites.js'));
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const args = process.argv.slice(2);
const hubArg = args.includes('--hub') ? args[args.indexOf('--hub') + 1] : null;
const out = args.includes('--out') ? args[args.indexOf('--out') + 1] : join(root, 'dist');

const base = JSON.parse(readFileSync(join(root, 'src', 'manifest.base.json'), 'utf8'));
base.version = pkg.version;
// Chrome's store and Chrome itself refuse a longer one: developer.chrome.com, manifest "description".
if (base.description.length > 132) throw new Error(`manifest description: ${base.description.length} of 132 characters`);
base.host_permissions = [...sites.HOST_PATTERNS];
if (hubArg) {
  const u = new URL(hubArg);
  base.host_permissions.push(`${u.protocol}//${u.hostname}/*`);
}
base.content_scripts[0].matches = [...sites.HOST_PATTERNS];

const FILES = ['sites.js', 'capture.js', 'api.js', 'background.js', 'content.js', 'popup.html', 'popup.js',
  'options.html', 'options.js', 'send.html', 'send.js', 'ui.css', 'ui', 'icons'];

function make(target, manifest) {
  const dir = join(out, target);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const f of FILES) cpSync(join(root, 'src', f), join(dir, f), { recursive: true });
  for (const f of ['LICENSE', 'THIRD_PARTY_NOTICES.md']) cpSync(join(root, f), join(dir, f));
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`built ${dir}`);
}

make('chromium', { ...base, background: { service_worker: 'background.js' }, minimum_chrome_version: '116' });
make('firefox', {
  ...base,
  background: { scripts: ['sites.js', 'api.js', 'background.js'] },
  browser_specific_settings: {
    gecko: {
      id: 'clipper@artisanprints.us',
      strict_min_version: '128.0',
      data_collection_permissions: { required: ['websiteContent'] },
    },
  },
});
