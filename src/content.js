/* The in-page "Add to Artisan Hub" button on model pages of the supported sites. It lives in a closed shadow
   root, so the page's styles and scripts cannot reach into it, and it never sees the hub key. */
/* global AHSites, AHCapture */
(function () {
  'use strict';
  const B = globalThis.browser || globalThis.chrome;
  if (globalThis.__ahClipper) return;
  globalThis.__ahClipper = true;
  let host = null;
  let ui = null;
  let lastUrl = '';
  let state = 'idle';

  const ask = async (msg) => {
    try { return (await B.runtime.sendMessage(msg)) || { ok: false, error: 'no answer from the add-on' }; }
    catch (e) { return { ok: false, error: e.message }; }
  };

  function build() {
    host = document.createElement('div');
    host.setAttribute('data-artisan-hub-clipper', '');
    host.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:2147483646;';
    const root = host.attachShadow({ mode: 'closed' });
    root.innerHTML = `<style>
      .box{font:500 13px/1.3 system-ui,-apple-system,Segoe UI,sans-serif;background:#141821;color:#f3f4f6;border-radius:14px;
        box-shadow:0 8px 30px rgba(0,0,0,.35);padding:8px;display:flex;gap:6px;align-items:center;max-width:340px}
      button{font:inherit;border:0;border-radius:10px;padding:9px 12px;cursor:pointer;background:#2b3240;color:#f3f4f6;white-space:nowrap;flex:none}
      button.main{background:linear-gradient(135deg,#c97b2c,#e0a64f);color:#1b1206;font-weight:700}
      button:disabled{opacity:.6;cursor:default}
      .msg{padding:0 6px;max-width:220px}
      a{color:#f5c27a}
      .x{background:transparent;padding:4px 6px;color:#9aa3b2}
    </style>
    <div class="box"><button class="main" id="ahc-add" title="Add this model to your Artisan Hub">＋ Add to hub</button>
      <span class="msg" id="ahc-msg" hidden></span><button id="ahc-files" hidden>Send files</button><button class="x" id="ahc-x" title="Hide">✕</button></div>`;
    ui = { add: root.getElementById('ahc-add'), msg: root.getElementById('ahc-msg'), files: root.getElementById('ahc-files'), x: root.getElementById('ahc-x') };
    ui.add.addEventListener('click', add);
    ui.files.addEventListener('click', sendFiles);
    ui.x.addEventListener('click', () => { host.remove(); host = null; });
    document.documentElement.appendChild(host);
  }

  function say(text, link) {
    ui.msg.hidden = !text;
    ui.msg.textContent = text || '';
    if (link) {
      const a = document.createElement('a');
      a.href = link; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = ' Open in hub';
      ui.msg.appendChild(a);
    }
  }

  async function add() {
    if (state === 'busy') return;
    state = 'busy';
    ui.add.disabled = true;
    say('Adding…');
    const url = location.href;
    const capture = AHCapture.capturePage(document, url);
    const r = await ask({ type: 'import', url, capture });
    if (!r.ok) {
      state = 'idle'; ui.add.disabled = false;
      say(r.error || 'Failed');
      if (r.setup) ask({ type: 'openOptions' });
      return;
    }
    const job = r.data;
    for (let i = 0; i < 300; i++) {
      await new Promise((res) => setTimeout(res, 2000));
      const j = await ask({ type: 'job', id: job.job_id });
      if (!j.ok) { say(j.error); break; }
      const d = j.data;
      if (d.status === 'done') {
        const res = d.result || {};
        say(`${res.created === false ? 'Updated' : 'Added'} ${res.code || ''}: ${res.files || 0} file(s).`, res.model_url);
        if (res.files_in_browser || job.files_in_browser) ui.files.hidden = false;
        state = 'done'; ui.add.textContent = '✓ In hub';
        return;
      }
      if (d.status === 'failed') { say('Failed: ' + (d.error || '').split('\n')[0]); break; }
      say(d.error ? `Retrying (${d.attempts}/${d.max_attempts})…` : 'Importing photos, details and license…');
    }
    state = 'idle'; ui.add.disabled = false;
  }

  async function sendFiles() {
    ui.files.disabled = true;
    say('Getting the files with your sign-in…');
    const r = await ask({ type: 'sendFiles', url: location.href });
    ui.files.disabled = false;
    if (!r.ok) return say(r.error);
    if (r.data.manual) return say('Pick the files you downloaded in the tab that opened.');
    const s = r.data.sent;
    say(`Sent ${s.added.length} file(s)` + (s.notes && s.notes.length ? ` (${s.notes[0]})` : ''), s.model_url);
  }

  function check() {
    // Some pages replace the whole document (bot checks, framework re-renders): put the button back, state intact.
    if (host && !host.isConnected) document.documentElement.appendChild(host);
    if (location.href === lastUrl) return;
    lastUrl = location.href;
    const m = AHSites.modelFor(location.href);
    if (m && !host) build();
    if (!m && host) { host.remove(); host = null; }
    if (m && host && state !== 'busy') { state = 'idle'; ui.add.disabled = false; ui.add.textContent = '＋ Add to hub'; ui.files.hidden = true; say(''); }
  }

  // The popup asks for the page capture; sites that refuse the hub are read from here.
  B.runtime.onMessage.addListener((msg, sender, reply) => {
    if (msg && msg.type === 'capture') { reply(AHCapture.capturePage(document, location.href)); return false; }
    return false;
  });

  check();
  setInterval(check, 1000);     // single-page sites change the address without reloading
})();
