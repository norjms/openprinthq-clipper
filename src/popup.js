/* Toolbar popup: what the current tab is, what the hub would import, and the Add / Send files buttons. */
/* global AHSites */
(async function () {
  'use strict';
  const B = globalThis.browser || globalThis.chrome;
  const $ = (id) => document.getElementById(id);
  const ask = async (msg) => { try { return (await B.runtime.sendMessage(msg)) || { ok: false, error: 'no answer' }; } catch (e) { return { ok: false, error: e.message }; } };
  const status = (t, cls) => { $('status').textContent = t || ''; $('status').className = 'small ' + (cls || ''); };
  $('opts').onclick = $('go-setup').onclick = () => { B.runtime.openOptionsPage(); window.close(); };

  const st = await ask({ type: 'status' });
  if (!st.ok || !st.data.configured) { $('setup').hidden = false; return; }
  $('main').hidden = false;
  try { $('hubname').textContent = new URL(st.data.hub).host; } catch (e) { /* no address yet */ }
  // popup.html?url=<link> previews that link instead of the current tab (opened in a tab: tests, screenshots).
  const forced = new URLSearchParams(location.search).get('url');
  const [tab] = forced ? [null] : await B.tabs.query({ active: true, currentWindow: true });
  const url = forced || (tab && tab.url);
  if (!url || !AHSites.isHttp(url)) { $('where').textContent = 'Open a model page (or a link to a model file) to add it.'; return; }
  const m = AHSites.modelFor(url);
  $('where').textContent = m ? `${m.site.label} model ${m.id}` : (AHSites.siteFor(url) ? 'This page is not a model: open the model itself.' : 'Not a known model site: the hub will read the page or the file link.');
  let capture = null;
  if (m && tab) {
    try { capture = await B.tabs.sendMessage(tab.id, { type: 'capture' }); } catch (e) { capture = null; }
  }
  status('Asking the hub…');
  const pv = await ask({ type: 'preview', url, capture });
  if (!pv.ok) { status(pv.error, 'err'); return; }
  const d = pv.data;
  status('');
  $('pv').hidden = false;
  if (d.cover) $('cover').src = d.cover; else $('cover').hidden = true;
  $('plat').textContent = d.platform_label || '';
  $('title').textContent = d.title || url;
  $('by').textContent = d.creator ? `by ${d.creator}` : '';
  const chip = (t, c) => { const s = document.createElement('span'); s.className = 'ah-chip' + (c ? ' ah-chip--' + c : ''); s.textContent = t; $('chips').appendChild(s); };
  chip(d.license_label || d.license || 'License unknown', d.sellable ? 'ok' : 'bad');
  if (d.needs_credit) chip('Credit required');
  if (d.paid) chip('Paid', 'warn');
  if (d.existing_model_id) chip('Already in hub: adding updates it');
  if (d.files_in_browser) {
    $('filesnote').hidden = false;
    $('filesnote').textContent = d.by_hand ? `Add it, download the files on ${d.platform_label}, then press Send files.`
      : `${d.platform_label} only lets a signed-in browser download. Add it, then press Send files.`;
  }
  const allow = () => { $('add').disabled = !(d.sellable || $('anyway').checked); };
  if (!d.sellable) { $('nonsell').hidden = false; $('anyway').onchange = allow; }
  allow();

  $('add').onclick = async () => {
    $('add').disabled = true;
    status('Adding…');
    const r = await ask({ type: 'import', url, capture });
    if (!r.ok) { status(r.error, 'err'); $('add').disabled = false; return; }
    for (let i = 0; i < 300; i++) {
      await new Promise((res) => setTimeout(res, 2000));
      const j = await ask({ type: 'job', id: r.data.job_id });
      if (!j.ok) { status(j.error, 'err'); return; }
      if (j.data.status === 'done') {
        const res = j.data.result || {};
        status(`${res.created === false ? 'Updated' : 'Added'} ${res.code || ''}: ${res.images || 0} ${res.images === 1 ? 'photo' : 'photos'}${res.files ? `, ${res.files} ${res.files === 1 ? 'file' : 'files'}` : ''}.`, '');
        if (res.model_url) { $('open').href = res.model_url; $('open').hidden = false; }
        if (res.files_in_browser) $('files').hidden = false;
        return;
      }
      if (j.data.status === 'failed') { status('Import failed: ' + (j.data.error || '').split('\n')[0], 'err'); return; }
      status(j.data.error ? `Retrying (${j.data.attempts}/${j.data.max_attempts})…` : 'Importing photos, details and the license…');
    }
  };
  $('files').onclick = async () => {
    $('files').disabled = true;
    status('Getting the files with your sign-in…');
    const r = await ask({ type: 'sendFiles', url });
    $('files').disabled = false;
    if (!r.ok) return status(r.error, 'err');
    if (r.data.manual) return status('Pick the downloaded files in the tab that opened.');
    status(`Sent ${r.data.sent.added.length} ${r.data.sent.added.length === 1 ? 'file' : 'files'}.`);
  };
  if (d.files_in_browser && d.existing_model_id) $('files').hidden = false;
})();
