"""Capture the actual public design, or the pinned Agency source if deployment is unavailable.
Never alter Agency; only produce SiteLab's existing image variants.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright
import os, shutil, hashlib, json
root = Path.cwd()
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(root/"agency-source")))
Thread(target=server.serve_forever, daemon=True).start()
local = f"http://127.0.0.1:{server.server_port}/"
live = "https://deninosht.bg/"
paths = {"home":"", "detail":"kalkulator-pomeni/"}
devices = {"wide":(1360,900), "tablet":(768,1024), "phone":(390,844)}
for folder in ("screens","optimized","views"):
    (root/"assets"/folder).mkdir(exist_ok=True,parents=True)
def ready(page, base, key):
    response = page.goto(base+paths[key], wait_until="domcontentloaded", timeout=25000)
    assert response and response.ok, f"HTTP error: {response.status if response else 'none'}"
    page.locator("h1").first.wait_for(state="visible", timeout=12000)
    if key=="home":
        page.locator(".night-hero").wait_for(state="visible",timeout=12000)
        assert "При загуба на близък" in page.locator(".night-hero h1").inner_text()
    else:
        assert "Калкулатор" in page.locator("h1").first.inner_text()
        assert page.evaluate("Array.from(document.styleSheets).some(s=>s.href&&s.href.includes('night.css'))")
    page.evaluate("document.fonts.ready")
    page.evaluate("""async()=>{await Promise.all([...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0}).map(i=>i.decode().catch(()=>{}))); const e=document.querySelector('.night-hero');if(e){const u=getComputedStyle(e).backgroundImage.match(/url\\(["']?([^"')]+)["']?\\)/);if(u){const i=new Image();i.src=u[1];await i.decode()}}}""")
    page.wait_for_timeout(300)
def capture(page, device, key):
    # Fixed dimensions for the existing cover images and a full page for the scrollable device preview.
    if (device,key) in (("wide","home"),("phone","home"),("wide","detail")):
        name="wide" if (device,key)==("wide","home") else "phone" if device=="phone" else "detail"
        page.screenshot(path=str(root/f"assets/screens/den-i-nosht-{name}.jpg"),type="jpeg",quality=88,animations="disabled")
    # Ensure lazy public illustrations are loaded before a full page capture.
    page.evaluate("""async()=>{for(const i of document.images)i.loading='eager';await Promise.race([Promise.all([...document.images].map(i=>i.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,4500))]);window.scrollTo(0,0)}""")
    raw=page.screenshot(type="png", full_page=True, animations="disabled")
    im=Image.open(BytesIO(raw)).convert("RGB")
    if im.width>1200:
        im.resize((1200,round(im.height*1200/im.width)),Image.Resampling.LANCZOS).save(root/f"assets/views/den-i-nosht-{device}{'-detail' if key=='detail' else ''}.webp",quality=80,method=4)
    else:
        im.save(root/f"assets/views/den-i-nosht-{device}{'-detail' if key=='detail' else ''}.webp",quality=80,method=4)
    print("CAPTURE", device,key,im.size, page.url,flush=True)
def optimize():
    for name in ("wide","phone","detail"):
        with Image.open(root/f"assets/screens/den-i-nosht-{name}.jpg") as im:
            for width in ((240,390) if name=="phone" else (640,1200)):
                scaled=im.resize((width,round(im.height*width/im.width)),Image.Resampling.LANCZOS)
                scaled.save(root/f"assets/optimized/den-i-nosht-{name}-{width}.webp",quality=84,method=4)
                scaled.save(root/f"assets/optimized/den-i-nosht-{name}-{width}.avif",quality=60)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("google-chrome"),args=["--no-sandbox"])
    def context(w,h,phone=False):
        ctx=browser.new_context(viewport={"width":w,"height":h},device_scale_factor=1,is_mobile=phone,has_touch=phone,reduced_motion="reduce",locale="bg-BG")
        # No analytics traffic or third-party content while capturing.
        ctx.route("**/*supabase.co/**",lambda r:r.abort())
        return ctx
    def run(base):
        for device,(w,h) in devices.items():
            ctx=context(w,h,device=="phone")
            try:
                page=ctx.new_page()
                for key in paths:
                    ready(page,base,key)
                    capture(page,device,key)
            finally:
                ctx.close()
    try:
        run(live)
        print("SOURCE live",live,flush=True)
    except Exception as exc:
        print("LIVE NOT CONFIRMED:",str(exc)[:500],flush=True)
        run(local)
        print("SOURCE pinned Agency commit adf263ab95be89951123d9b19d60c565b153ad8c",flush=True)
    browser.close()
optimize()
files=sorted(p for folder in ("screens","optimized","views") for p in (root/"assets"/folder).glob("den-i-nosht-*"))
assert len(files)==21, [str(p) for p in files]
for p in files:
    with Image.open(p) as im:
        im.verify()
    print("IMAGE",p.relative_to(root),p.stat().st_size,hashlib.sha256(p.read_bytes()).hexdigest(),flush=True)
server.shutdown()
