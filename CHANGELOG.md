# Changelog

## 1.2.1 (2027-01-01)

- Thangs and MyMiniFactory: as with Printables and MakerWorld, only a person reads these sites now. The hub doesn't read them
  anymore, the add-on sends what the open page shows, and Send files takes the files you downloaded.
- Send files no longer tries a site's download with your sign-in. It opens the page where you pick or drop the files.

## 1.2.0 (2026-12-31)

- The first version for the browser stores. The description in the add-on itself is 128 characters: Chrome takes 132 at most, and it had 141.
- The settings, the popup and the messages name the hub's Devices page, where the key is made now. Send files no longer speaks of a
  folder that the hub doesn't use anymore.
- Messages count in words: "1 file", "4 photos". New pictures for the stores.
- Printables and MakerWorld: the hub doesn't read these sites anymore, because their terms ask that only people do. The add-on
  sends the title, designer, license and tags of the page you have open, and Send files takes the files you downloaded.
  Needs a hub with the same change; an older hub works as before.
- The page's title without the site's own words, and the designer from it when the page says it nowhere else.
- License: the AGPL-3.0 or later (`LICENSE`). The license and the third-party notices are in both built add-ons.
- The shared look is openprinthq-ui 0.3.0, from `ui/` in `norjms/openprinthq`, where it now lives. Its colours,
  classes and fonts are those of 0.2.0; only the version in the copied files' first lines changes.

## 1.1.0 (2026-11-12)

- The ArtisanHub look: the popup, the settings page and the send-files page use artisanhub-ui's glass-dark theme
  (0.1.0), with Manrope and Sora bundled in the add-on (`src/ui/`, copied by `scripts/sync-ui.mjs`), so nothing is
  fetched. Solid panels where the browser cannot blur.
- Popup: the hub's address under the name, a larger model photo, the license and other facts as chips on the dark
  underlay. Settings: the connection beside the list of sites, each with how its files arrive. Send files: a drop
  zone with an upload icon.
- The in-page button is a glass pill with the accent Add to hub and stroke icons instead of text symbols.
- "Artisan Hub" is now "ArtisanHub" in the add-on and the store text.
- `test/screenshots.mjs` renders every page with a stand-in for the extension APIs, in a landscape browser frame,
  and fails on page scroll, clipped boxes, script errors, missing fonts, off-palette text or em dashes; `--store`
  rewrites `store/screenshots/` at 1280 x 800.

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
