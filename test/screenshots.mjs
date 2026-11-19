// Screenshots of the add-on's pages, with sample data, for review and for the store listings.
//
//   npm run build && node test/screenshots.mjs <out dir> [--store]
//
// Needs the playwright package with Chromium. The built pages (dist/chromium) are served with a stand-in for the
// extension APIs (no hub is contacted) and shown the way a person sees them: the toolbar popup over a neutral model
// page inside a landscape browser frame, and the settings and send-files pages in a browser tab. Each check fails
// when a page scrolls, a box clips its content, a script throws, Manrope did not load, text uses a colour outside
// openprinthq-ui's text set, or the copy holds an em dash. --store also writes store/screenshots/ at 1280 x 800.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(process.argv[2] || join(root, 'shots'));
const store = process.argv.includes('--store');
const stage = join(root, '.shots-stage');
const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
const MODEL = 'https://www.printables.com/model/3161-3d-benchy';

// ---- stage: the built add-on plus a stand-in for the browser's extension APIs
rmSync(stage, { recursive: true, force: true });
cpSync(join(root, 'dist', 'chromium'), join(stage, 'ext'), { recursive: true });
const COVER = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 150">'
  + '<defs><radialGradient id="g" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#5b7d93"/><stop offset="1" stop-color="#1c2a34"/></radialGradient></defs>'
  + '<rect width="400" height="150" fill="url(#g)"/><path d="M130 110h150l-20 18H150z M170 110V70h50l12 40 M190 70V50h22v20" fill="none" stroke="#d4efff" stroke-width="3" stroke-linejoin="round"/></svg>');
const PREVIEWS = {
  sell: { platform_label: 'Printables', title: '#3DBenchy - The jolly 3D printing torture-test', creator: 'CreativeTools', cover: COVER,
    license: 'CC0', license_label: 'Public domain (CC0)', sellable: true, needs_credit: false, paid: false, existing_model_id: null, files_in_browser: false },
  nc: { platform_label: 'MyMiniFactory', title: 'Articulated dragon', creator: 'McGybeer', cover: COVER, license: 'CC BY-NC',
    license_label: 'Creative Commons BY-NC', sellable: false, needs_credit: true, paid: false, existing_model_id: null, files_in_browser: true },
  files: { platform_label: 'Thangs', title: 'Gridfinity baseplate 6x4', creator: 'Zack Freedman fan remix', cover: COVER, license: 'CC BY',
    license_label: 'Creative Commons BY', sellable: true, needs_credit: true, paid: false, existing_model_id: null, files_in_browser: true },
};
writeFileSync(join(stage, 'ext', 'stub.js'), `(function(){
  const q = new URLSearchParams(location.search);
  const state = q.get('state') || 'sell';
  const sites = { label: 'Printables' };
  let polls = 0;
  const reply = (data) => Promise.resolve({ ok: true, data });
  globalThis.chrome = {
    runtime: {
      sendMessage: (m) => {
        if (m.type === 'status') return reply({ configured: state !== 'setup', hub: 'https://hub.example.com' });
        if (m.type === 'preview') return reply(${JSON.stringify(PREVIEWS)}[state in ${JSON.stringify(PREVIEWS)} ? state : 'sell']);
        if (m.type === 'import') return reply({ job_id: 'j1', files_in_browser: false });
        if (m.type === 'job') return reply(++polls > 0 ? { status: 'done', result: { created: true, code: 'M-0142', images: 4, files: state === 'files' ? 0 : 1, files_in_browser: state === 'files',
          model_url: 'https://hub.example.com/models/142' } } : { status: 'running' });
        return reply({});
      },
      openOptionsPage: () => {}, getManifest: () => ({ version: '${version}' }),
      onMessage: { addListener: () => {} },
    },
    storage: { local: { get: async () => (state === 'blank' ? {} : { hub: 'https://hub.example.com', token: 'ahk_5c1e09d2_xxxxxxxxxxxxxxxxxxxxxxxx' }),
      set: async () => {}, remove: async () => {} } },
    permissions: { request: async () => true, remove: async () => true },
    tabs: { query: async () => [], sendMessage: async () => null },
  };
})();`);
for (const page of ['popup.html', 'options.html', 'send.html']) {
  const f = join(stage, 'ext', page);
  writeFileSync(f, readFileSync(f, 'utf8').replace('<script src="sites.js"></script>', '<script src="stub.js"></script><script src="sites.js"></script>'));
}
// A neutral model page, with the in-page button from content.js.
writeFileSync(join(stage, 'model.html'), `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;font:15px system-ui,sans-serif;background:#eceef0;color:#2a3138}
.w{display:grid;grid-template-columns:1.4fr 1fr;gap:28px;padding:28px 40px}
.b{background:#dfe2e6;border-radius:12px}.t{height:30px;width:70%;background:#c9ced4;border-radius:8px;margin-bottom:14px}
</style></head><body><div class="w"><div><div class="b" style="height:420px"></div><div style="display:flex;gap:10px;margin-top:12px">
<div class="b" style="flex:1;height:86px"></div><div class="b" style="flex:1;height:86px"></div><div class="b" style="flex:1;height:86px"></div></div></div>
<div><div class="t"></div><div class="t" style="width:40%"></div><div class="b" style="height:44px;margin:18px 0 12px"></div><div class="b" style="height:160px"></div></div></div>
<script>window.AHSites={modelFor:()=>({site:{label:'Printables'},id:'3161'})};window.AHCapture={capturePage:()=>null};
window.chrome={runtime:{sendMessage:async()=>({ok:true,data:{}}),onMessage:{addListener(){}}}};</script>
<script src="ext/content.js"></script></body></html>`);

// The browser frame: tab strip, address bar with the add-on's toolbar button, and the page.
const frame = (title, address, inner, popup) => `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;height:100%;overflow:hidden;background:#d7dade;font:13px system-ui,sans-serif;color:#2a3138}
.win{position:absolute;inset:0;display:flex;flex-direction:column}
.tabs{height:38px;display:flex;align-items:flex-end;padding:0 10px;gap:6px;background:#cfd3d8}
.tab{height:30px;padding:0 14px;display:flex;align-items:center;gap:8px;border-radius:8px 8px 0 0;background:#f4f5f7;max-width:260px;white-space:nowrap;overflow:hidden}
.bar{height:44px;display:flex;align-items:center;gap:10px;padding:0 12px;background:#f4f5f7;border-bottom:1px solid #c9ced4}
.addr{flex:1;height:30px;border-radius:15px;background:#e4e7ea;display:flex;align-items:center;padding:0 14px;color:#3b444c}
.ext{width:30px;height:30px;border-radius:8px;display:grid;place-items:center;background:${popup ? '#d4dde4' : 'transparent'}}
.ext img{width:18px;height:18px}
iframe{border:0;display:block}
.page{flex:1;min-height:0;position:relative}.page iframe{width:100%;height:100%}
.pop{position:absolute;right:12px;top:80px;width:420px;border-radius:12px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.35)}
</style></head><body><div class="win"><div class="tabs"><div class="tab">${title}</div></div>
<div class="bar"><span>&#8592;</span><span>&#8594;</span><div class="addr">${address}</div><span class="ext"><img src="ext/icons/icon-32.png" alt=""></span></div>
<div class="page"><iframe id="page" src="${inner}"></iframe></div>${popup ? `<iframe class="pop" id="pop" src="${popup}"></iframe>` : ''}</div></body></html>`;
const VIEWS = [
  { name: 'popup-add', title: '3DBenchy by CreativeTools', addr: MODEL, inner: 'model.html', popup: `ext/popup.html?url=${encodeURIComponent(MODEL)}`, store: '4-popup-preview' },
  { name: 'popup-added-send-files', title: 'Gridfinity baseplate 6x4', addr: 'https://thangs.com/m/1058038', inner: 'model.html',
    popup: `ext/popup.html?state=files&url=${encodeURIComponent('https://thangs.com/m/1058038')}`, click: '#add', wait: 2600, store: '2-added-send-files' },
  { name: 'popup-not-sellable', title: 'Articulated dragon', addr: 'https://www.myminifactory.com/object/3d-print-articulated-dragon-12345', inner: 'model.html',
    popup: `ext/popup.html?state=nc&url=${encodeURIComponent('https://www.myminifactory.com/object/3d-print-articulated-dragon-12345')}` },
  { name: 'popup-not-set-up', title: '3DBenchy by CreativeTools', addr: MODEL, inner: 'model.html', popup: 'ext/popup.html?state=setup' },
  { name: 'button-on-a-model-page', title: '3DBenchy by CreativeTools', addr: MODEL, inner: 'model.html', store: '1-button-on-a-model-page' },
  { name: 'settings', title: 'OpenPrintHQ Clipper settings', addr: 'OpenPrintHQ Clipper', inner: 'ext/options.html', store: '3-settings' },
  { name: 'send-files', title: 'Send files to OpenPrintHQ', addr: 'OpenPrintHQ Clipper', inner: `ext/send.html?url=${encodeURIComponent('https://thangs.com/m/1058038')}`, store: '5-send-files' },
];
for (const v of VIEWS) writeFileSync(join(stage, `${v.name}.html`), frame(v.title, v.addr, v.inner, v.popup));

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = createServer((req, res) => {
  const f = join(stage, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!f.startsWith(stage) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

const TEXT = ['rgb(241, 246, 250)', 'rgba(236, 243, 248, 0.85)', 'rgba(236, 243, 248, 0.75)', 'rgb(191, 230, 255)', 'rgb(143, 211, 255)',
  'rgb(29, 42, 52)', 'rgb(255, 179, 138)', 'rgb(155, 226, 143)', 'rgb(168, 230, 176)', 'rgb(211, 245, 204)', 'rgb(255, 217, 196)',
  'rgb(255, 208, 208)', 'rgb(212, 239, 255)'];
const audit = (TEXTS) => {
  const bad = [];
  const se = document.scrollingElement;
  if (se.scrollHeight > innerHeight + 1 || se.scrollWidth > innerWidth + 1) bad.push(`scrolls ${se.scrollWidth - innerWidth} x ${se.scrollHeight - innerHeight}`);
  for (const e of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || e.closest('[hidden]')) continue;
    if ((cs.overflowX === 'hidden' || cs.overflowY === 'hidden') && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1)) bad.push('clipped ' + e.tagName + '.' + e.className);
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (own && !TEXTS.includes(cs.color)) bad.push(`colour ${cs.color} on "${e.textContent.trim().slice(0, 30)}"`);
  }
  if (document.body.innerText.includes('—')) bad.push('em dash');
  if (![...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Manrope' && f.status === 'loaded')) bad.push('Manrope not loaded');
  return bad;
};

mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
let failures = 0;
const sizes = [[1280, 860], ...(store ? [[1280, 800]] : [])];
for (const v of VIEWS) {
  for (const [w, h] of sizes) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(base + `${v.name}.html`);
    await page.waitForTimeout(600);
    const pop = v.popup ? page.frameLocator('#pop') : null;
    if (v.click) { await pop.locator(v.click).click(); await page.waitForTimeout(v.wait); }
    if (v.popup) {   // the popup is as tall as its content, like a real toolbar popup
      const ph = await page.frame({ url: /popup\.html/ }).evaluate(async () => { await document.fonts.ready; return document.documentElement.scrollHeight; });
      await page.evaluate((hh) => { document.getElementById('pop').style.height = hh + 'px'; }, ph);
      await page.waitForTimeout(200);
    }
    const problems = [...errors];
    for (const fr of page.frames().filter((f) => /ext\/(popup|options|send)\.html/.test(f.url()))) {
      await fr.evaluate(() => document.fonts.ready);
      problems.push(...(await fr.evaluate(audit, TEXT)).map((p) => fr.url().split('/').pop().split('?')[0] + ': ' + p));
    }
    const file = `${v.name}-${w}x${h}.png`;
    await page.screenshot({ path: join(out, file) });
    if (store && v.store && h === 800) await page.screenshot({ path: join(root, 'store', 'screenshots', `${v.store}.png`) });
    console.log((problems.length ? 'FAIL ' : 'ok   ') + file + (problems.length ? '\n     ' + problems.slice(0, 8).join('\n     ') : ''));
    failures += problems.length ? 1 : 0;
    await page.close();
  }
}
await browser.close();
server.close();
rmSync(stage, { recursive: true, force: true });
console.log(failures ? `${failures} view(s) failed` : 'all views pass');
process.exit(failures ? 1 : 0);
