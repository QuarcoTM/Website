"""Shared visual standards checks; browser regression tests, no real customer data."""
import os, threading, xml.etree.ElementTree as ET
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
urls=[x.text.split("/Website/",1)[1] for x in ET.parse(root/"sitemap.xml").findall("{*}url/{*}loc")]
urls+=["admin/","profil/","dostap/","status/","polucheno/"]
for u in urls:
 text=(root/u/"index.html").read_text()
 assert 'design-system.css?v=1' in text,u
 assert text.count('design-system.css?v=1')==1,u
class Quiet(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(root),**kw)
 def log_message(self,*a):pass
server=ThreadingHTTPServer(("127.0.0.1",0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}/"
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv("CHROME") or None,args=["--no-sandbox"])
  p=b.new_page(viewport={"width":390,"height":844},reduced_motion="reduce")
  p.route("**/*.supabase.co/**",lambda r:r.fulfill(json={"rows":[],"siteKey":""}))
  p.add_init_script("localStorage.setItem('sitelab:stats-v2',JSON.stringify({value:'no',time:Date.now()}))")
  colors={}
  for width in (390,1440):
   p.set_viewport_size({"width":width,"height":844})
   p.goto(base+"ceni/")
   for pack in ("start","business","catalog"):
    el=p.locator(".price.package-"+pack).first
    colors[pack]=el.evaluate("(e)=>getComputedStyle(e).backgroundColor")
   assert len(set(colors.values()))==3,colors
   p.goto(base+"konfigurator/")
   for pack,col in colors.items():
    el=p.locator(".config-package.package-"+pack)
    assert el.evaluate("(e)=>getComputedStyle(e).backgroundColor")==col,pack
    el.locator("input").check()
    assert el.evaluate("(e)=>getComputedStyle(e).backgroundColor")==col,pack
    assert el.evaluate("(e)=>getComputedStyle(e).borderRadius")=="8px",pack
   assert p.locator("#cfg-request").evaluate("(e)=>getComputedStyle(e).borderRadius")=="8px"
   assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
   for url in ("","portfolio/terasata/","zapitvane/","admin/","profil/","demo-panel/","dostap/"):
    p.goto(base+url)
    assert p.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--sl-deep').trim()")=="#143638",url
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth"),(url,width)
  b.close()
 print(f"Shared visual stylesheet: {len(urls)} pages; package colors, controls and responsive layout passed")
finally:
 server.shutdown()
