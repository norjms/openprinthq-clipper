/* What the model page you are looking at says about itself: title, designer, license, photos, tags, file names.
   The hub uses it when it cannot read the site itself (Cults3D blocks servers) or never does, because the site asks
   that only people read it (Printables, MakerWorld). Nothing leaves the browser except to your own hub. */
(function (g) {
  'use strict';
  const MAX_DESC = 20000;

  function meta(doc, ...names) {
    for (const n of names) {
      const el = doc.querySelector(`meta[property="${n}"]`) || doc.querySelector(`meta[name="${n}"]`);
      const v = el && el.getAttribute('content');
      if (v && v.trim()) return v.trim();
    }
    return null;
  }
  function ldItems(doc) {
    const out = [];
    for (const s of doc.querySelectorAll('script[type="application/ld+json"]')) {
      let d;
      try { d = JSON.parse(s.textContent || ''); } catch (e) { continue; }
      const stack = Array.isArray(d) ? [...d] : [d];
      while (stack.length) {
        const x = stack.shift();
        if (Array.isArray(x)) stack.push(...x);
        else if (x && typeof x === 'object') {
          if (Array.isArray(x['@graph'])) stack.push(...x['@graph']);
          out.push(x);
        }
      }
    }
    return out;
  }
  const first = (v) => (Array.isArray(v) ? first(v[0]) : v);
  const nameOf = (v) => { v = first(v); return v && typeof v === 'object' ? (v.name || null) : (typeof v === 'string' ? v : null); };
  function abs(u, base) {
    if (typeof u !== 'string' || !u.trim()) return null;
    try { return new URL(u, base).href; } catch (e) { return null; }
  }

  /** creativecommons.org/licenses/by-nc-sa/4.0 -> "CC BY-NC-SA"; publicdomain/zero -> "CC0" */
  function ccFromUrl(u) {
    const m = /creativecommons\.org\/(?:licenses|publicdomain)\/([a-z-]+)/i.exec(u || '');
    if (!m) return null;
    return m[1].toLowerCase() === 'zero' ? 'CC0' : 'CC ' + m[1].toUpperCase();
  }
  const LICENSE_TEXT = /^(CC0|CC[ -]BY[A-Z -]*(?:\d\.\d)?|Creative Commons[^\n]{0,80}|(?:Cults3D?\s*-\s*)?Private use|Standard Digital File[^\n]{0,40}|MyMiniFactory - [^\n]{0,60}|MakerWorld Exclusive License|(?:Comm\.|Commercial)(?: Use)?(?: ?- ?No[ -]Derivatives?)?|GNU[^\n]{0,30}|Public Domain)$/i;

  function license(doc, main) {
    const lic = main && main.license;
    if (lic) {
      const u = typeof lic === 'string' ? lic : (lic.url || lic.name);
      return { license: ccFromUrl(u) || (typeof lic === 'string' ? lic : (lic.name || u)), license_url: /^https?:/.test(u || '') ? u : null };
    }
    const a = doc.querySelector('a[href*="creativecommons.org/licenses"], a[href*="creativecommons.org/publicdomain"], a[rel~="license"]');
    if (a) return { license: ccFromUrl(a.href) || a.textContent.trim().slice(0, 200), license_url: a.href };
    for (const el of doc.querySelectorAll('a, span, div, p, td, li')) {
      if (el.children.length > 2) continue;
      const t = (el.textContent || '').trim();
      if (t.length < 80 && LICENSE_TEXT.test(t)) return { license: t, license_url: el.href || null };
    }
    return { license: null, license_url: null };
  }

  /** Page titles that carry more than the model's name: "Name by Maker | Download free STL model | Printables.com" and
      "Name - Free 3D Print Model - MakerWorld". Answers {title, by}. */
  function splitTitle(t) {
    let title = String(t || '').trim();
    let by = null;
    if (/\|\s*Printables(\.com)?$/i.test(title)) {
      title = title.split('|')[0].trim();
      const m = /^(.+) by (.+)$/.exec(title);
      if (m) { title = m[1].trim(); by = m[2].trim(); }
    } else if (/\s-\s*MakerWorld$/i.test(title)) {
      title = title.replace(/(\s-\s*Free 3D Print(?:ing)? Model)?\s-\s*MakerWorld$/i, '').trim();
    }
    return { title: title || String(t || ''), by };
  }

  function capturePage(doc, url) {
    const base = url || (doc.location && doc.location.href) || '';
    const ld = ldItems(doc);
    const main = ld.find((x) => /^(3dmodel|product|creativework)$/i.test(String(x['@type'] || ''))) || ld[0] || {};
    const named = splitTitle((typeof main.name === 'string' && main.name) || meta(doc, 'og:title', 'twitter:title') || (doc.title || '').trim());
    const title = named.title;
    let description = (typeof main.description === 'string' && main.description) || meta(doc, 'og:description', 'description') || '';
    const images = [];
    const imgs = Array.isArray(main.image) ? main.image : (main.image ? [main.image] : []);
    for (const i of [...imgs, meta(doc, 'og:image:secure_url', 'og:image'), meta(doc, 'twitter:image')]) {
      const u = abs(typeof i === 'object' && i ? (i.url || i.contentUrl) : i, base);
      if (u && u.startsWith('https://') && !images.includes(u)) images.push(u);
    }
    const au = main.author || main.creator || main.brand;
    let designer = nameOf(au) ? { name: nameOf(au), url: (first(au) && first(au).url) || null } : null;
    if (!designer && meta(doc, 'author')) designer = { name: meta(doc, 'author'), url: null };
    if (!designer && named.by) designer = { name: named.by, url: null };
    const kw = main.keywords || meta(doc, 'keywords');
    const tags = (Array.isArray(kw) ? kw : String(kw || '').split(',')).map((t) => String(t).trim()).filter(Boolean).slice(0, 20);
    const files = [];
    for (const a of doc.querySelectorAll('a[href], [data-filename]')) {
      const n = a.getAttribute('data-filename') || ((a.getAttribute('href') || '').split(/[?#]/)[0].split('/').pop() || '');
      let name;
      try { name = decodeURIComponent(n); } catch (e) { name = n; }
      if (/\.(stl|3mf|step|stp|obj|zip|f3d|scad)$/i.test(name) && !files.some((f) => f.name === name)) files.push({ name });
    }
    const price = (main.offers && (first(main.offers).price)) || null;
    return {
      title: (title || '').slice(0, 300), description: description.slice(0, MAX_DESC), images: images.slice(0, 12),
      designer, ...license(doc, main), tags, category: nameOf(main.category) || null, files: files.slice(0, 60),
      paid: !!(price && Number(price) > 0), page_url: base,
    };
  }

  g.AHCapture = { capturePage, ccFromUrl, splitTitle };
})(typeof globalThis !== 'undefined' ? globalThis : this);
if (typeof module !== 'undefined') module.exports = globalThis.AHCapture;
