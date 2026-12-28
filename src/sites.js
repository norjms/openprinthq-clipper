/* OpenPrintHQ Clipper: the model sites it knows. Loaded by the background, the content script and the pages.
   Keep this list in step with the hub's backend/app/routers/clipper.py SITES. */
(function (g) {
  'use strict';
  const SITES = [
    { id: 'printables', label: 'Printables', hosts: ['printables.com'], files: 'browser',
      model: /printables\.com\/(?:[a-z]{2}\/)?model\/(\d+)/i },
    { id: 'thingiverse', label: 'Thingiverse', hosts: ['thingiverse.com'], files: 'hub',
      model: /thingiverse\.com\/thing:(\d+)/i },
    { id: 'makerworld', label: 'MakerWorld', hosts: ['makerworld.com'], files: 'browser',
      model: /makerworld\.com\/(?:[a-z]{2}(?:-[a-z]{2,4})?\/)?models\/(\d+)/i },
    { id: 'creality', label: 'Creality Cloud', hosts: ['crealitycloud.com'], files: 'hub',
      model: /crealitycloud\.com\/model-detail\/([0-9a-z-]+)/i },
    { id: 'thangs', label: 'Thangs', hosts: ['thangs.com'], files: 'browser',
      model: /thangs\.com\/(?:m\/(\d+)|.*?\/3d-model\/[^?#]*?-(\d+)(?:[/?#]|$))/i },
    { id: 'myminifactory', label: 'MyMiniFactory', hosts: ['myminifactory.com'], files: 'browser',
      model: /myminifactory\.com\/(?:[a-z]{2}\/)?object\/[^?#]*?-(\d+)(?:[/?#]|$)/i },
    { id: 'cults3d', label: 'Cults3D', hosts: ['cults3d.com'], files: 'browser',
      model: /cults3d\.com\/(?:[a-z]{2}\/)?(?:3d-model|modele-3d|modelo-3d|3d-modell)\/[^/?#]+\/([^/?#]+)/i },
  ];
  const MODEL_EXT = /\.(stl|3mf|step|stp|obj|zip|f3d|scad|gcode|bgcode)$/i;

  function hostOf(url) {
    try { return new URL(url).hostname.toLowerCase(); } catch (e) { return ''; }
  }
  function siteFor(url) {
    const h = hostOf(url);
    return SITES.find((s) => s.hosts.some((d) => h === d || h.endsWith('.' + d))) || null;
  }
  /** {site, id} when the link is a model page on a known site, else null. */
  function modelFor(url) {
    const s = siteFor(url);
    if (!s) return null;
    const m = String(url).match(s.model);
    if (!m) return null;
    const id = m.slice(1).find(Boolean);
    return id ? { site: s, id } : null;
  }
  function isHttp(url) {
    try { const u = new URL(url); return u.protocol === 'https:' || u.protocol === 'http:'; } catch (e) { return false; }
  }
  const HOST_PATTERNS = SITES.flatMap((s) => s.hosts.flatMap((h) => [`https://${h}/*`, `https://*.${h}/*`]));

  /* Where a signed-in browser can fetch a model's files (best effort; anything else: pick the downloaded files).
     Each answers a list of {url} or throws. fetchJson(url) fetches with the browser's cookies. */
  const DOWNLOADS = {
    myminifactory: async (m) => [{ url: `https://www.myminifactory.com/download/${m.id}` }],
    thangs: async (m, fetchJson) => {
      const j = await fetchJson(`https://thangs.com/api/v2/models/${m.id}/download-url`);
      const u = j && (j.signedUrl || j.url || j.downloadUrl || j.download_url);
      return u ? [{ url: u }] : [];
    },
  };

  g.AHSites = { SITES, MODEL_EXT, siteFor, modelFor, hostOf, isHttp, HOST_PATTERNS, DOWNLOADS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
if (typeof module !== 'undefined') module.exports = globalThis.AHSites;
