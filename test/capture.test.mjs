import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { parseHTML } from 'linkedom';
const require = createRequire(import.meta.url);
const C = require('../src/capture.js');

test('capture reads JSON-LD, OpenGraph, license and file names', () => {
  const { document } = parseHTML(`<html><head><title>T</title>
    <meta property="og:title" content="OG title"><meta property="og:image" content="https://img.example.com/og.jpg">
    <script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":"Eero planter",
      "description":"Ribbed planter.","image":["https://images.cults3d.com/a.jpg","http://insecure/b.jpg"],
      "brand":{"@type":"Brand","name":"LoftedGoods","url":"https://cults3d.com/en/users/LoftedGoods"},
      "offers":{"@type":"Offer","price":"0"}}</script></head>
    <body><a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA</a>
      <a href="/files/eero%20planter.stl">STL</a><span data-filename="tray.3mf"></span></body></html>`);
  const c = C.capturePage(document, 'https://cults3d.com/en/3d-model/home/eero-planter');
  assert.equal(c.title, 'Eero planter');
  assert.deepEqual(c.images, ['https://images.cults3d.com/a.jpg', 'https://img.example.com/og.jpg']);
  assert.deepEqual(c.designer, { name: 'LoftedGoods', url: 'https://cults3d.com/en/users/LoftedGoods' });
  assert.equal(c.license, 'CC BY-NC-SA');
  assert.equal(c.license_url, 'https://creativecommons.org/licenses/by-nc-sa/4.0/');
  assert.deepEqual(c.files.map((f) => f.name), ['eero planter.stl', 'tray.3mf']);
  assert.equal(c.paid, false);
});

test('license from page text when there is no link', () => {
  const { document } = parseHTML('<html><body><div><span>License</span><span>Private use</span></div></body></html>');
  assert.equal(C.capturePage(document, 'https://cults3d.com/en/3d-model/a/b').license, 'Private use');
});

test('titles that carry the maker or the site', () => {
  assert.deepEqual(C.splitTitle('Desk by the sea by Jane | Download free STL model | Printables.com'), { title: 'Desk by the sea', by: 'Jane' });
  assert.deepEqual(C.splitTitle('Planter - small - Free 3D Print Model - MakerWorld'), { title: 'Planter - small', by: null });
  assert.deepEqual(C.splitTitle('Stand by me'), { title: 'Stand by me', by: null });
  const { document } = parseHTML(`<html><head><meta property="og:title" content="Benchy by Jane | Download free STL model | Printables.com"></head>
    <body><div>Standard Digital File License</div></body></html>`);
  const c = C.capturePage(document, 'https://www.printables.com/model/1-benchy');
  assert.equal(c.title, 'Benchy'); assert.equal(c.designer.name, 'Jane'); assert.equal(c.license, 'Standard Digital File License');
});

test('licenses by the names Printables and MakerWorld show', () => {
  for (const t of ['MakerWorld Exclusive License', 'Commercial Use', 'Comm. - No Derivative', 'CC BY-NC-SA 4.0']) {
    const { document } = parseHTML(`<html><body><p>${t}</p></body></html>`);
    assert.equal(C.capturePage(document, 'https://makerworld.com/en/models/1').license, t);
  }
});

test('cc urls', () => {
  assert.equal(C.ccFromUrl('https://creativecommons.org/publicdomain/zero/1.0/'), 'CC0');
  assert.equal(C.ccFromUrl('https://creativecommons.org/licenses/by/4.0/'), 'CC BY');
  assert.equal(C.ccFromUrl('https://example.com'), null);
});
