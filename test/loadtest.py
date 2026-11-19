"""Load test of the OpenPrintHQ Clipper (Chromium, unpacked) against the NON-PRODUCTION hub on 127.0.0.1:8091."""
import json, sys, time, urllib.request
from playwright.sync_api import sync_playwright

HUB = "http://127.0.0.1:8091"
KEY = open("/data/clipkey.txt").read().strip()
EXT = "/ext/chromium"
SHOTS = "/shots"
log = lambda *a: print(*a, flush=True)


def hub(path, method="GET", body=None):
    req = urllib.request.Request(HUB + path, method=method, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"content-type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read() or b"null")


def find_ids(node, want, out):
    attrs = node.get("attributes") or []
    d = dict(zip(attrs[::2], attrs[1::2]))
    if d.get("id") in want:
        out[d["id"]] = node["backendNodeId"]
    for k in ("children", "shadowRoots"):
        for c in node.get(k) or []:
            find_ids(c, want, out)
    if node.get("contentDocument"):
        find_ids(node["contentDocument"], want, out)


def shadow_click(page, cdp, elid):
    """Click an element inside the add-on's CLOSED shadow root (CDP pierces it; page scripts cannot)."""
    doc = cdp.send("DOM.getDocument", {"depth": -1, "pierce": True})["root"]
    ids = {}
    find_ids(doc, {elid}, ids)
    if elid not in ids:
        raise RuntimeError(f"#{elid} not found in the add-on's shadow root")
    q = cdp.send("DOM.getBoxModel", {"backendNodeId": ids[elid]})["model"]["content"]
    x, y = (q[0] + q[4]) / 2, (q[1] + q[5]) / 2
    page.mouse.click(x, y)


def shadow_text(cdp):
    try:
        return _shadow_text(cdp)
    except Exception:       # the page swapped its document under us (Cloudflare check): try again
        return ""


def _shadow_text(cdp):
    doc = cdp.send("DOM.getDocument", {"depth": -1, "pierce": True})["root"]
    ids = {}
    find_ids(doc, {"ahc-msg"}, ids)
    if "ahc-msg" not in ids:
        return ""
    obj = cdp.send("DOM.resolveNode", {"backendNodeId": ids["ahc-msg"]})["object"]
    r = cdp.send("Runtime.callFunctionOn", {"objectId": obj["objectId"], "functionDeclaration": "function(){return this.textContent}", "returnByValue": True})
    return r["result"].get("value") or ""


def wait_msg(cdp, words, secs=240):
    end = time.time() + secs
    t = ""
    while time.time() < end:
        t = shadow_text(cdp)
        if any(w in t for w in words):
            return t
        time.sleep(2)
    raise RuntimeError(f"timed out; last message: {t!r}")


results = {}
with sync_playwright() as p:
    ctx = p.chromium.launch_persistent_context("/tmp/profile", channel="chromium", headless=True,
                                               viewport={"width": 1280, "height": 800},
                                               args=[f"--disable-extensions-except={EXT}", f"--load-extension={EXT}"])
    sw = ctx.service_workers[0] if ctx.service_workers else ctx.wait_for_event("serviceworker", timeout=30000)
    ext_id = sw.url.split("/")[2]
    log("extension loaded", ext_id)
    # options page opens itself on install; use our own tab
    opt = ctx.new_page()
    opt.goto(f"chrome-extension://{ext_id}/options.html")
    opt.fill("#hub", HUB)
    opt.fill("#token", KEY)
    opt.click("#save")
    opt.locator("#out", has_text="Connected").wait_for(timeout=30000)
    log("options:", opt.inner_text("#out"))
    opt.fill("#token", "ahk_xxxxxxxx_" + "x" * 20)        # never put the real key in a screenshot
    opt.screenshot(path=f"{SHOTS}/3-settings.png")
    opt.fill("#token", KEY)
    results["options"] = opt.inner_text("#out")

    # 1) Printables: the hub downloads everything
    page = ctx.new_page()
    cdp = ctx.new_cdp_session(page)
    page.goto("https://www.printables.com/model/3161-3d-benchy", wait_until="domcontentloaded", timeout=60000)
    page.wait_for_selector("[data-openprinthq-clipper]", state="attached", timeout=30000)
    page.wait_for_timeout(8000)          # Printables shows headless browsers a Cloudflare check first
    shadow_click(page, cdp, "ahc-add")
    try:
        t = wait_msg(cdp, ["Added", "Updated", "Failed", "refused"], secs=120)
    except RuntimeError as e:
        t = f"(button text not readable: {e})"
    found = []
    for _ in range(60):          # the hub is the judge: the model exists with its file
        found = [m for m in hub("/api/models?q=PR-3161")["items"] if m.get("code") == "PR-3161"]
        if found:
            break
        time.sleep(3)
    log("printables:", t, "| hub:", found[:1])
    results["printables"] = {"button": t, "hub": [{k: m.get(k) for k in ("id", "code", "name", "license_code")} for m in found]}
    if not found:
        raise RuntimeError("the Printables model never reached the hub")
    page.wait_for_timeout(1000)
    page.screenshot(path=f"{SHOTS}/debug-printables.png")

    # 2) Thangs: details import, then Send files (Thangs refuses the session download here -> pick the files)
    page2 = ctx.new_page()
    cdp2 = ctx.new_cdp_session(page2)
    page2.goto("https://thangs.com/m/56337", wait_until="domcontentloaded", timeout=60000)
    page2.wait_for_selector("[data-openprinthq-clipper]", state="attached", timeout=30000)
    page2.wait_for_timeout(5000)
    page2.screenshot(path=f"{SHOTS}/1-button-on-a-model-page.png")
    shadow_click(page2, cdp2, "ahc-add")
    t = wait_msg(cdp2, ["Added", "Updated", "Failed"])
    log("thangs:", t)
    results["thangs"] = t
    page2.wait_for_timeout(800)
    page2.screenshot(path=f"{SHOTS}/2-added-send-files.png")
    with ctx.expect_page(timeout=60000) as newp:
        shadow_click(page2, cdp2, "ahc-files")
    send = newp.value
    send.wait_for_load_state()
    log("send page:", send.url[:90])
    send.set_input_files("#pick", files=[{"name": "benchy-test.stl", "mimeType": "application/sla",
                                            "buffer": b"solid t\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\nendsolid t\n"}])
    send.click("#send")
    send.locator("#out", has_text="Added").wait_for(timeout=60000)
    log("send:", send.inner_text("#out"))
    results["send_files"] = send.inner_text("#out")
    send.screenshot(path=f"{SHOTS}/5-send-files.png")

    # 3) The toolbar popup's preview (opened as a page with ?url=)
    pop = ctx.new_page()
    pop.set_viewport_size({"width": 400, "height": 560})
    pop.goto(f"chrome-extension://{ext_id}/popup.html?url=https://www.myminifactory.com/object/3d-print-drone-joust-17834")
    pop.wait_for_selector("#pv:not([hidden])", timeout=60000)
    pop.wait_for_timeout(2500)
    pop.screenshot(path=f"{SHOTS}/4-popup-preview.png")
    results["popup"] = pop.inner_text("#title") + " | " + pop.inner_text("#chips")
    ctx.close()
print(json.dumps(results, indent=1))
