/* Pick (or drop) files you downloaded and send them to the model the hub imported from that page. */
/* global AHApi */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const url = new URLSearchParams(location.search).get('url') || '';
  $('model').href = url; $('model').textContent = url || '(no page)';
  let files = [];
  const show = () => { $('list').textContent = files.map((f) => f.name).join(', '); $('send').disabled = !files.length || !url; };
  $('pick').onchange = (e) => { files = [...e.target.files]; show(); };
  const drop = $('drop');
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); files = [...e.dataTransfer.files]; show(); };
  $('send').onclick = async () => {
    $('send').disabled = true;
    $('out').className = ''; $('out').textContent = 'Sending…';
    try {
      const r = await AHApi.hub.sendFiles(url, files.map((f) => ({ name: f.name, blob: f })));
      $('out').innerHTML = '';
      const p = document.createElement('span');
      p.textContent = `Added ${r.added.length} ${r.added.length === 1 ? 'file' : 'files'} to ${r.code}. ` + (r.notes || []).join(' · ');
      const a = document.createElement('a'); a.href = r.model_url; a.target = '_blank'; a.textContent = ' Open in hub';
      $('out').append(p, a);
      files = []; show();
    } catch (e) { $('out').className = 'err'; $('out').textContent = e.message; $('send').disabled = false; }
  };
})();
