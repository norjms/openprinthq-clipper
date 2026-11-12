/* Settings: hub address and add-on key. The add-on asks for permission to reach exactly that hub (and nothing
   else) when you press Save and test. */
/* global AHSites, AHApi */
(async function () {
  'use strict';
  const B = globalThis.browser || globalThis.chrome;
  const $ = (id) => document.getElementById(id);
  const out = (t, cls) => { $('out').textContent = t; $('out').className = cls || ''; };
  const s = await B.storage.local.get(['hub', 'token']);
  $('hub').value = s.hub || '';
  $('token').value = s.token || '';
  for (const x of AHSites.SITES) {
    const row = document.createElement('div');
    const name = document.createElement('b');
    name.textContent = x.label;
    const chip = document.createElement('span');
    chip.className = 'ah-chip ' + (x.files === 'hub' ? 'ah-chip--ok' : 'ah-chip--live');
    chip.textContent = x.files === 'hub' ? 'The hub downloads the files' : 'Files come from your signed-in browser (Send files)';
    row.append(name, chip);
    $('sites').appendChild(row);
  }
  $('ver').textContent = 'Version ' + B.runtime.getManifest().version;

  $('save').onclick = async () => {
    let hub = $('hub').value.trim().replace(/\/+$/, '');
    const token = $('token').value.trim();
    if (!/^https?:\/\//i.test(hub)) hub = 'https://' + hub;
    let u;
    try { u = new URL(hub); } catch (e) { return out('That hub address is not a web address.', 'err'); }
    if (u.protocol === 'http:' && !/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(u.hostname)) {
      return out('Use https for a hub on the internet (the key would travel in the clear).', 'err');
    }
    if (!/^ahk_[0-9a-f]+_[\w-]+$/.test(token)) return out('The key looks like ahk_xxxxxxxx_… (make one on the hub\'s Browser add-on page).', 'err');
    const origin = AHApi.originPattern(u.origin);
    // Must run straight from the click: browsers only show the permission prompt for a user action.
    let granted = false;
    try { granted = await B.permissions.request({ origins: [origin] }); } catch (e) { out(e.message, 'err'); return; }
    if (!granted) return out('The add-on needs your permission to reach ' + u.origin + '.', 'err');
    await B.storage.local.set({ hub: u.origin + u.pathname.replace(/\/+$/, ''), token });
    out('Testing…');
    try {
      const h = await AHApi.hub.hello();
      out(`Connected to ${h.team} as ${h.who}. Open a model page and press Add to hub.`, '');
    } catch (e) { out(e.message, 'err'); }
  };
  $('forget').onclick = async () => {
    const s2 = await B.storage.local.get(['hub']);
    await B.storage.local.remove(['hub', 'token']);
    if (s2.hub) { try { await B.permissions.remove({ origins: [AHApi.originPattern(s2.hub)] }); } catch (e) { /* not granted */ } }
    $('hub').value = ''; $('token').value = '';
    out('Forgotten. The hub key still works until you revoke it on the hub.');
  };
})();
