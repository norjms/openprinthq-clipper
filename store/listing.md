# Store listing text (all three stores)

**Name:** OpenPrintHQ Clipper

**Summary (132 characters max):**
Add 3D models from Printables, Thingiverse, MakerWorld, Thangs, MyMiniFactory and Cults3D to your OpenPrintHQ, license included.

**Category:** Productivity (Chrome, Edge); Other / Productivity (Firefox: "Other")

**Description:**

OpenPrintHQ Clipper sends the 3D model you are looking at to your own OpenPrintHQ, the self-hosted catalogue
that runs a 3D print shop: models, photos, print settings, licenses, store listings and the print farm.

On a model page at Printables, Thingiverse, MakerWorld, Creality Cloud, Thangs, MyMiniFactory or Cults3D, press
Add to hub (on the page or in the toolbar). Your hub gets the title, designer and tags, and from
sites that allow it also the description, photos, print settings and model files, and keeps the designer's license and credit with the model, with a dated record of
the license as the site showed it.

Some sites only let a signed-in person download files. For those, Send files hands the files from your own browser
to your hub, or lets you pick the files you downloaded.

- Preview first: license, whether you may sell prints, credit required, already in your hub
- Works with any public model file link too (STL, 3MF, STEP, OBJ, ZIP)
- Talks only to the hub address you enter, with a key you make on your hub that can only add models
- No analytics, no tracking, no third-party servers

Requires an OpenPrintHQ (self-hosted) and an add-on key from its Devices page. Free and open source under the AGPL-3.0 or
later.

**Single purpose (Chrome):** Add the 3D model on the current page to the user's own OpenPrintHQ.

**Permission justifications (Chrome / Edge):**
- storage: keeps the hub address and the user's add-on key.
- activeTab: reads the address of the current tab when the user clicks the toolbar button.
- Host permissions (printables.com, thingiverse.com, makerworld.com, crealitycloud.com, thangs.com,
  myminifactory.com, cults3d.com): shows the Add to hub button on model pages and reads the model's title, designer,
  license and photos from the page for sites that only people may read (Printables, MakerWorld) or that block the hub's
  server; Send files downloads the model with the
  user's own sign-in on those sites.
- Optional host permissions (https://*/*, http://*/*): requested at run time for exactly one origin, the hub address
  the user types in, so the add-on can send the model to it. Never requested for any other site except Thangs' file
  host during Send files.
- Remote code: none. All code is in the package.

**Data use disclosure (Chrome):** Collects "Website content" (title, description, photos, license and file names of
the model page the user chooses to add) and sends it only to the user's own hub. Not sold, not used for anything
else, not transferred to third parties.

**Firefox data collection:** `websiteContent` (required): the model page's details go to the user's own hub.

**Homepage and support:** https://openprinthq.com/support

**Privacy policy:** https://openprinthq.com/privacy (it has a part for the browser add-ons)

**Source:** https://github.com/norjms/openprinthq-clipper (private today: the AGPL notice needs it public, or a source
package with each version)

**Screenshots** (1280x800): store/screenshots/1-button-on-a-model-page.png, 2-added-send-files.png,
3-settings.png, 4-popup-preview.png, 5-send-files.png. **Icon** store/icon-512.png (128 for Chrome: src/icons/icon-128.png),
**small promo tile** store/promo-440x280.png.
