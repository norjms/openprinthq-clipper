# Changelog

## 1.0.0 (2026-11-08)

First version.

- Add to hub on model pages of Printables, Thingiverse, MakerWorld, Creality Cloud, Thangs, MyMiniFactory and
  Cults3D, in the page and in the toolbar (with a preview: license, sellable, credit, already in the hub).
- Any other page or model file link from the toolbar.
- Send files for sites that only let a signed-in browser download: the site's download with your sign-in where it
  allows that (Thangs, MyMiniFactory), else a page to pick or drop the downloaded files.
- Page capture (title, designer, license, photos, tags, file names) for sites that refuse the hub's server
  (Cults3D).
- Settings: hub address and a per-person clip key; permission is asked for that hub's address only.
- One code base, builds for Chrome/Edge (service worker) and Firefox 128+ (event page), web-ext lint clean, unit
  tests with node:test.
- Load test (2026-11-08, `test/loadtest.py`, log `test/loadtest-2026-11-08.log`): unpacked in Chromium via
  Playwright against a throwaway non-production hub on a test machine. Settings connected with a clip key; the in-page
  button added Printables 3161 (3D Benchy: CC0, 2 photos, its STL) even though Printables showed the headless
  browser a Cloudflare check; Thangs 56337 added without files, then Send files fell back to the pick-the-files page
  (Thangs refused the session download) and the STL picked there reached the model; the toolbar popup previewed
  MyMiniFactory 17834 (CC BY-NC, credit required, files from the browser). Test models purged afterwards.
