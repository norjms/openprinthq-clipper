/* Background: the only part that talks to the hub and the only part that can read the key.
   Chrome and Edge run it as a service worker (classic, importScripts); Firefox as an event page with the
   scripts listed in its manifest. */
/* global importScripts, AHApi */
if (typeof importScripts === 'function' && typeof AHApi === 'undefined') importScripts('sites.js', 'api.js');
const B = globalThis.browser || globalThis.chrome;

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
  // The person downloads on the site; the add-on never does it for them. This opens the page that takes the files.
  async sendFiles({ url }) {
    await sendPage(url);
    return { manual: true, message: 'Download the files on the page, then pick them' };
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
