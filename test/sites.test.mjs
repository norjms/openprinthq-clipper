import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const S = require('../src/sites.js');

const cases = [
  ['https://www.printables.com/model/3161-3d-benchy', 'printables', '3161'],
  ['https://www.printables.com/de/model/643364-planter/files', 'printables', '643364'],
  ['https://www.thingiverse.com/thing:763622', 'thingiverse', '763622'],
  ['https://makerworld.com/en/models/1190761-planter#profileId-1', 'makerworld', '1190761'],
  ['https://makerworld.com/zh-hans/models/1190761', 'makerworld', '1190761'],
  ['https://www.crealitycloud.com/model-detail/6a0714fce0b3fd73ac06ed93', 'creality', '6a0714fce0b3fd73ac06ed93'],
  ['https://thangs.com/designer/Mandalorian/3d-model/Benchy%20%23Benchy%27sLegacy-56337', 'thangs', '56337'],
  ['https://thangs.com/m/1058038', 'thangs', '1058038'],
  ['https://www.myminifactory.com/object/3d-print-drone-joust-17834', 'myminifactory', '17834'],
  ['https://cults3d.com/en/3d-model/home/eero-planter', 'cults3d', 'eero-planter'],
];
for (const [url, site, id] of cases) {
  test(`model page ${site} ${id}`, () => {
    const m = S.modelFor(url);
    assert.ok(m, url);
    assert.equal(m.site.id, site);
    assert.equal(m.id, id);
  });
}

test('not model pages', () => {
  assert.equal(S.modelFor('https://www.printables.com/'), null);
  assert.equal(S.modelFor('https://www.myminifactory.com/users/RicSal'), null);
  assert.equal(S.modelFor('https://evilprintables.com/model/1'), null);          // look-alike host
  assert.equal(S.modelFor('https://printables.com.evil.example/model/1'), null);
  assert.equal(S.modelFor('not a url'), null);
});

test('host permissions cover exactly the sites', () => {
  assert.ok(S.HOST_PATTERNS.includes('https://*.printables.com/*'));
  assert.ok(S.HOST_PATTERNS.every((p) => /^https:\/\/(\*\.)?[a-z0-9.]+\/\*$/.test(p)));
  assert.equal(S.HOST_PATTERNS.length, S.SITES.length * 2);
});

test('download recipes', async () => {
  const mmf = await S.DOWNLOADS.myminifactory({ id: '17834' });
  assert.deepEqual(mmf, [{ url: 'https://www.myminifactory.com/download/17834' }]);
  const th = await S.DOWNLOADS.thangs({ id: '56337' }, async (u) => {
    assert.equal(u, 'https://thangs.com/api/v2/models/56337/download-url');
    return { signedUrl: 'https://storage.googleapis.com/x/benchy.stl?sig=1' };
  });
  assert.equal(th[0].url, 'https://storage.googleapis.com/x/benchy.stl?sig=1');
});
