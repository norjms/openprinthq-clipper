/* Background: the only part that talks to the hub and the only part that can read the key.
   Chrome and Edge run it as a service worker (classic, importScripts); Firefox as an event page with the
   scripts listed in its manifest. */
/* global importScripts, AHApi, AHSites */
if (typeof importScripts === 'function' && typeof AHApi === 'undefined') importScripts('sites.js', 'api.js');
const B = globalThis.browser || globalThis.chrome;
const MAX_FILE = 500 * 1024 * 1024;

async function fetchJson(url) {
  const r = await fetch(url, { credentials: 'include', headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`${new URL(url).hostname} answered ${r.status}`);
  return r.json();
}

function nameFrom(resp, url) {
  const cd = resp.headers.get('content-disposition') || '';
  const m = /filename\*=(?:UTF-8'')?([^;]+)|filename="?([^";]+)"?/i.exec(cd);
  let n = m ? (m[1] || m[2]) : decodeURIComponent(new URL(resp.url || url).pathname.split('/').pop() || '');
  try { n = decodeURIComponent(n); } catch (e) { /* keep */ }
  return (n || 'model.zip').replace(/[\\/]/g, '_').slice(-150);
}

/** Download a model's files with the browser's own sign-in, where the site allows it. Answers [{name, blob}]
    or throws with manual=true: then the person picks the files they downloaded (send.html). */
async function downloadWithSession(url) {
  const m = AHSites.modelFor(url);
  const recipe = m && AHSites.DOWNLOADS[m.site.id];
  if (!recipe) throw Object.assign(new Error('Download the files on the page, then pick them'), { manual: true });
  let list;
  try {
    list = await recipe(m, fetchJson);
  } catch (e) {
    throw Object.assign(new Error(`${m.site.label} did not offer the files to the add-on (${e.message}). Download them on the page, then pick them`), { manual: true });
  }
  const out = [];
  for (const f of list) {
    let r;
    try { r = await fetch(f.url, { credentials: 'include' }); } catch (e) {
      throw Object.assign(new Error(`Could not fetch the file (${e.message}). Download it on the page, then pick it`), { manual: true });
    }
    const type = (r.headers.get('content-type') || '').split(';')[0];
    if (!r.ok || type === 'text/html') {
      throw Object.assign(new Error(`${m.site.label} did not hand over the file (${r.ok ? 'a sign-in or a page instead' : r.status}). Download it on the page, then pick it`), { manual: true });
    }
    const blob = await r.blob();
    if (blob.size > MAX_FILE) throw Object.assign(new Error('The file is over 500 MB; the hub limit'), { manual: false });
    out.push({ name: nameFrom(r, f.url), blob });
  }
  if (!out.length) throw Object.assign(new Error('No files offered; download them on the page, then pick them'), { manual: true });
  return out;
}

function sendPage(url) {
  return B.tabs.create({ url: B.runtime.getURL('send.html') + '?url=' + encodeURIComponent(url) });
}

const handlers = {
  async status() {
    const s = await AHApi.settings();
    return { configured: !!(s.hub && s.token), hub: s.hub };
  },
  async preview({ url, capture }) { return AHApi.hub.preview(url, capture); },
  async import({ url, capture }) { return AHApi.hub.importModel(url, capture); },
  async job({ id }) { return AHApi.hub.job(id); },
  async sendFiles({ url }) {
    try {
      const files = await downloadWithSession(url);
      return { sent: await AHApi.hub.sendFiles(url, files) };
    } catch (e) {
      if (e.manual) { await sendPage(url); return { manual: true, message: e.message }; }
      throw e;
    }
  },
  async openSendPage({ url }) { await sendPage(url); return { ok: true }; },
  async openOptions() { await B.runtime.openOptionsPage(); return { ok: true }; },
};

B.runtime.onMessage.addListener((msg, sender, reply) => {
  const h = msg && handlers[msg.type];
  if (!h) return false;
  // Only our own pages and our content scripts on the supported sites may ask.
  if (sender.id && sender.id !== B.runtime.id) return false;
  Promise.resolve(h(msg)).then((data) => reply({ ok: true, data }), (e) => reply({ ok: false, error: e.message, setup: !!e.setup, status: e.status }));
  return true;   // answer asynchronously
});

B.runtime.onInstalled.addListener(async (d) => {
  if (d.reason === 'install') {
    const s = await AHApi.settings();
    if (!s.hub) B.runtime.openOptionsPage();
  }
});
