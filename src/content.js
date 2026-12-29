/* The in-page "Add to OpenPrintHQ" button on model pages of the supported sites. It lives in a closed shadow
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

  // Stroke icons, built as DOM nodes (no markup strings).
  const ICONS = { plus: 'M12 5v14 M5 12h14', check: 'M5 12l5 5L20 7', close: 'M6 6l12 12 M18 6L6 18' };
  const icon = (name) => {
    const ns = 'http://www.w3.org/2000/svg';
    const s = document.createElementNS(ns, 'svg');
    for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2.2',
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v);
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', ICONS[name]);
    s.appendChild(p);
    return s;
  };
  const label = (b, name, text) => b.replaceChildren(icon(name), document.createTextNode(text));

  const ask = async (msg) => {
    try { return (await B.runtime.sendMessage(msg)) || { ok: false, error: 'no answer from the add-on' }; }
    catch (e) { return { ok: false, error: e.message }; }
  };

  function build() {
    host = document.createElement('div');
    host.setAttribute('data-openprinthq-clipper', '');
    host.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:2147483646;';
    const root = host.attachShadow({ mode: 'closed' });
    root.innerHTML = `<style>
      .box{font:500 14px/1.3 Manrope,system-ui,-apple-system,"Segoe UI",sans-serif;background:rgba(28,40,50,.92);color:#f1f6fa;
        border:1px solid rgba(255,255,255,.2);border-radius:28px;box-shadow:0 12px 30px rgba(0,0,0,.45);padding:6px;display:flex;gap:6px;
        align-items:center;max-width:380px;-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px)}
      button{font:inherit;font-weight:600;border:1px solid rgba(255,255,255,.2);border-radius:22px;height:42px;padding:0 18px;cursor:pointer;
        background:rgba(255,255,255,.08);color:#f1f6fa;white-space:nowrap;flex:none;display:inline-flex;align-items:center;gap:8px}
      button.main{background:#8fd3ff;border-color:#8fd3ff;color:#1d2a34}
      [hidden]{display:none !important}
      button:disabled{opacity:.6;cursor:default}
      button:focus-visible{outline:none;box-shadow:0 0 0 2px #172028,0 0 0 4px #8fd3ff}
      svg{width:18px;height:18px;flex:none}
      .msg{padding:0 6px;max-width:220px;font-size:13px}
      a{color:#bfe6ff}
      .x{background:transparent;border-color:transparent;padding:0 10px;color:rgba(236,243,248,.85)}
    </style>
    <div class="box"><button class="main" id="ahc-add" title="Add this model to your OpenPrintHQ"></button>
      <span class="msg" id="ahc-msg" hidden></span><button id="ahc-files" hidden>Send files</button><button class="x" id="ahc-x" title="Hide" aria-label="Hide"></button></div>`;
    ui = { add: root.getElementById('ahc-add'), msg: root.getElementById('ahc-msg'), files: root.getElementById('ahc-files'), x: root.getElementById('ahc-x') };
    label(ui.add, 'plus', 'Add to hub');
    ui.x.replaceChildren(icon('close'));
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
        say(`${res.created === false ? 'Updated' : 'Added'} ${res.code || ''}: ${res.files || 0} ${res.files === 1 ? 'file' : 'files'}.`, res.model_url);
        if (res.files_in_browser || job.files_in_browser) ui.files.hidden = false;
        state = 'done'; label(ui.add, 'check', 'In hub');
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
    say(`Sent ${s.added.length} ${s.added.length === 1 ? 'file' : 'files'}` + (s.notes && s.notes.length ? ` (${s.notes[0]})` : ''), s.model_url);
  }

  function check() {
    // Some pages replace the whole document (bot checks, framework re-renders): put the button back, state intact.
    if (host && !host.isConnected) document.documentElement.appendChild(host);
    if (location.href === lastUrl) return;
    lastUrl = location.href;
    const m = AHSites.modelFor(location.href);
    if (m && !host) build();
    if (!m && host) { host.remove(); host = null; }
    if (m && host && state !== 'busy') { state = 'idle'; ui.add.disabled = false; label(ui.add, 'plus', 'Add to hub'); ui.files.hidden = true; say(''); }
  }

  // The popup asks for the page capture; sites that refuse the hub are read from here.
  B.runtime.onMessage.addListener((msg, sender, reply) => {
    if (msg && msg.type === 'capture') { reply(AHCapture.capturePage(document, location.href)); return false; }
    return false;
  });

  check();
  setInterval(check, 1000);     // single-page sites change the address without reloading
})();
