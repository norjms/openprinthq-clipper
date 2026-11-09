import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

let store = {};
const calls = [];
globalThis.chrome = { storage: { local: { get: async (keys) => Object.fromEntries(keys.map((k) => [k, store[k]])) } } };
globalThis.fetch = async (url, opts) => {
  calls.push({ url, opts });
  if (url.endsWith('/hello')) return new Response(JSON.stringify({ ok: true, team: 'Artisan Prints', who: 'api:x' }), { status: 200 });
  if (url.endsWith('/import')) return new Response(JSON.stringify({ detail: 'invalid API key' }), { status: 401 });
  return new Response('nope', { status: 500 });
};
const A = require('../src/api.js');

beforeEach(() => { store = { hub: 'https://hub.example.com/', token: 'ahk_abcd1234_xyz' }; calls.length = 0; });

test('sends the key as a bearer header, never cookies', async () => {
  const h = await A.hub.hello();
  assert.equal(h.team, 'Artisan Prints');
  assert.equal(calls[0].url, 'https://hub.example.com/api/clip/v1/hello');
  assert.equal(calls[0].opts.headers.Authorization, 'Bearer ahk_abcd1234_xyz');
  assert.equal(calls[0].opts.credentials, 'omit');
});

test('a refused key says what to do', async () => {
  await assert.rejects(() => A.hub.importModel('https://thangs.com/m/1'), /refused the key/);
});

test('no settings: setup error', async () => {
  store = {};
  await assert.rejects(() => A.hub.hello(), (e) => e.setup === true);
});

test('origin pattern', () => {
  assert.equal(A.originPattern('https://hub.example.com'), 'https://hub.example.com/*');
  assert.equal(A.originPattern('http://192.168.1.20:8091'), 'http://192.168.1.20/*');
});
