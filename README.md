# OpenPrintHQ Clipper

A browser add-on for Firefox, Chrome and Edge (one Manifest V3 code base) that adds 3D models to your
[OpenPrintHQ](https://github.com/norjms/openprinthq) from the page you are looking at, with the designer's license
and credit. It is the browser end of the hub's "add a model by URL" feature (`docs/add-by-url.md` in the hub repo).

- **Add to hub** button on model pages (in the page, bottom right) and in the toolbar (preview first: title,
  designer, license, whether you may sell prints, already in the hub or not).
- **Send files** for sites that only let a signed-in browser download (Thangs, MyMiniFactory, Cults3D, paid models
  anywhere): the add-on tries the site's download with your own sign-in and hands the files to the hub; when the site
  does not allow that, a page opens where you pick or drop the files you downloaded.
- Any other page or a direct STL/3MF/STEP/OBJ/ZIP link: the toolbar button sends the link and the hub reads it.

## What works where

| Site | Add to hub | Files |
|---|---|---|
| Printables | Hub reads the public API | Hub downloads free models |
| Thingiverse | Hub reads the official API (App Token in hub Settings) | Hub downloads |
| MakerWorld | Hub reads MakerWorld (profiles, filament, hardware) | Hub downloads (MakerWorld account in hub Settings) |
| Creality Cloud | Hub reads the page data | Hub downloads (Creality account in hub Settings) |
| Thangs | Hub reads Thangs' public JSON | Send files: tries Thangs' download link with your sign-in, else pick the files |
| MyMiniFactory | Hub reads the object page | Send files: tries `/download/<id>` with your sign-in, else pick the files |
| Cults3D | The add-on sends what the page shows (Cults3D blocks servers), or the hub uses its Cults3D API key | Send files: pick the files you downloaded |
| Anything else | Toolbar button: the hub reads the page or the file (public sites only) | Hub downloads direct links |

The automatic Send files for Thangs and MyMiniFactory could not be tried without accounts on those sites when this
was built; the pick-the-files page always works.

## Install

### 1. Get a key on your hub

On the hub open **Devices** in the menu (`https://<hub>/devices`; the old `/add-on` address redirects there). Under
**Browser add-on**, press **Make a key** and copy the key and the hub address. The key is yours: it can only add models by link and send their files, lasts a year, and stops
working when you leave the team or lose the right to add models. Disconnect it on the same page.

### 2. Install the add-on

Packages are built into `packages/` (and attached to each GitHub release):

- **Chrome / Edge** (until the store listings exist): unzip `openprinthq-clipper-chromium-<version>.zip`, open
  `chrome://extensions` (or `edge://extensions`), turn on **Developer mode**, **Load unpacked**, pick the folder.
- **Firefox**: a signed `.xpi` is needed for a normal install (see Store submission below: an unlisted signed build
  can be installed from a file). For testing: `about:debugging#/runtime/this-firefox` > **Load Temporary Add-on**
  > pick `manifest.json` in `dist/firefox` (removed when Firefox restarts).

### 3. Connect

The settings page opens on install (or right-click the toolbar button > Options). Paste the hub address and the key,
press **Save and test**. The browser asks once to let the add-on reach that hub address; that is the only site
outside the model sites it can reach. "Connected to <team> as api:<key name>" means it works.

## Permissions and privacy

- `host_permissions`: only the model sites above (`printables.com`, `thingiverse.com`, `makerworld.com`,
  `crealitycloud.com`, `thangs.com`, `myminifactory.com`, `cults3d.com` and their subdomains), for the in-page
  button and the page capture.
- `optional_host_permissions` `https://*/*`, `http://*/*`: declared so the add-on can ask for **your hub's address
  only**, when you press Save and test (and for Thangs' file host when Send files needs it). Nothing is granted until
  you approve it.
- `activeTab`: the toolbar button reads the current tab's address when you click it.
- `storage`: the hub address and key, in extension storage (never in a web page; the in-page button runs in an
  isolated content script and a closed shadow root and never sees the key).
- Data goes only to the hub you configure: the page address, what the page says about the model (title, designer,
  license, photos, tags, file names) and files you choose to send. No analytics, no third parties. Full text:
  `store/privacy-policy.md`.

## Develop

```sh
npm install
npm test            # node:test: site matching, page capture (linkedom), hub client
npm run lint        # builds, then web-ext lint on the Firefox build
npm run package     # dist/ -> packages/openprinthq-clipper-{chromium,firefox,source}-<version>.zip
node test/screenshots.mjs <out> [--store]   # every page with sample data (needs playwright); --store redoes store/screenshots
npm run sync-ui -- <openprinthq checkout>/ui     # copy the shared look (theme, base classes, fonts) into src/ui
node scripts/build.mjs --hub http://127.0.0.1:8091 --out dist-test   # test build that already has a hub's permission
```

Source in `src/` (`manifest.base.json` plus the scripts); `scripts/build.mjs` writes `dist/chromium` (background
service worker) and `dist/firefox` (background scripts, `browser_specific_settings.gecko`). Firefox 128+, Chrome
and Edge 116+.

`src/sites.js` lists the sites and must match the hub's `backend/app/routers/clipper.py` `SITES`.

### Load test

`test/loadtest.py` (Playwright, Chromium with the unpacked test build) was run on 2026-11-08 against a throwaway
non-production hub on a test machine (`127.0.0.1:8091`): connect in Settings, add a Printables model with the in-page
button, add a Thangs model and send a file through the pick-the-files page, preview a MyMiniFactory model in the
toolbar popup. The screenshots in `store/screenshots/` come from that run. Results are in the CHANGELOG.

## Store submission

Prepared, not submitted: the listings need James's developer accounts. Everything is in `store/` and
`docs/store-submission.md` (Chrome Web Store, Microsoft Edge Add-ons, addons.mozilla.org listed or unlisted).

## License

The add-on is licensed under the Elastic License 2.0 with the Commons Clause: see [LICENSE](LICENSE). You may use, change and
share it for free, at home or in your business. You may not sell it or offer it as a paid or hosted service; only James
Norman may. The bundled fonts and the shared look keep their own licenses: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
