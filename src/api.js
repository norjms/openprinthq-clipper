/* Talking to your hub. The hub address and key live in extension storage (never in a web page). */
(function (g) {
  'use strict';
  const B = g.browser || g.chrome;

  async function settings() {
    const s = await B.storage.local.get(['hub', 'token']);
    return { hub: (s.hub || '').replace(/\/+$/, ''), token: s.token || '' };
  }
  function originPattern(hub) {
    const u = new URL(hub);
    return `${u.protocol}//${u.hostname}/*`;
  }
  async function call(path, { method = 'GET', json, form, cfg } = {}) {
    const { hub, token } = cfg || await settings();
    if (!hub || !token) throw Object.assign(new Error('Set the hub address and your add-on key in the add-on settings'), { setup: true });
    const headers = { Authorization: `Bearer ${token}`, Accept: 'application/json' };
    let body;
    if (json !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(json); }
    if (form) body = form;
    let r;
    try {
      r = await fetch(hub + path, { method, headers, body, credentials: 'omit', cache: 'no-store' });
    } catch (e) {
      throw new Error(`Could not reach the hub at ${hub} (${e.message}). Check the address, and that the add-on may reach it (Settings, Test).`);
    }
    const text = await r.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = { detail: text.slice(0, 200) }; }
    if (!r.ok) {
      const msg = (data && (typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail))) || r.statusText;
      throw Object.assign(new Error(r.status === 401 ? `The hub refused the key (${msg}). Make a new one on the hub's Browser add-on page.` : msg), { status: r.status });
    }
    return data;
  }
  const hub = {
    hello: (cfg) => call('/api/clip/v1/hello', { cfg }),
    preview: (url, capture) => call('/api/clip/v1/preview', { method: 'POST', json: { url, capture } }),
    importModel: (url, capture) => call('/api/clip/v1/import', { method: 'POST', json: { url, capture, download_files: true } }),
    job: (id) => call(`/api/clip/v1/jobs/${encodeURIComponent(id)}`),
    sendFiles: (sourceUrl, files) => {
      const f = new FormData();
      f.append('source_url', sourceUrl);
      for (const x of files) f.append('files', x.blob, x.name);
      return call('/api/clip/v1/files', { method: 'POST', form: f });
    },
  };
  g.AHApi = { settings, originPattern, call, hub };
})(typeof globalThis !== 'undefined' ? globalThis : this);
if (typeof module !== 'undefined') module.exports = globalThis.AHApi;
