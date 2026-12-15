"""Browser regression test: all API calls mocked; no real messages or inquiries."""
import json, threading
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(root),**kw)
 def log_message(self,*a):pass
server=ThreadingHTTPServer(("127.0.0.1",0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
events=[];submissions=[]
def mock(route):
 p=route.request.post_data_json or {}
 if p.get("action")=="submit":
  submissions.append(p);return route.fulfill(json={"ok":True,"reference":"QA"})
 if p.get("action")=="content":return route.fulfill(json={"rows":[],"siteKey":""})
 if "event" in p:events.append(p)
 return route.fulfill(json={"ok":True})
try:
 with sync_playwright() as pw:
  import os
  browser=pw.chromium.launch(executable_path=os.getenv("CHROME") or None,args=["--no-sandbox"])
  context=browser.new_context(viewport={"width":390,"height":844},locale="bg-BG")
  context.route("**/*.supabase.co/**",mock)
  p=context.new_page()
  p.goto(url+"uslugi/")
  p.locator(".consent").wait_for()
  assert not events,"analytics before consent"
  assert p.locator(".consent").evaluate("(e)=>getComputedStyle(e).position")=="fixed"
  assert p.locator(".consent").evaluate("(e)=>getComputedStyle(e).backgroundColor")=="rgb(16, 28, 32)"
  assert p.locator(".consent span").evaluate("(e)=>getComputedStyle(e).color")=="rgb(255, 255, 255)"
  assert "Настройки на бисквитките" in p.locator(".consent").inner_text()
  assert p.locator('.consent [data-stats="no"]').inner_text()=="Само необходими"
  assert p.locator('.consent [data-stats="yes"]').inner_text()=="Приемам всички"
  assert p.evaluate("window.siteLabConsent.get()")=={"necessary":True,"preferences":False,"analytics":False,"marketing":False}
  assert p.locator(".consent").evaluate("(e)=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight}")

  p.locator('.consent [data-stats="no"]').click()
  p.goto(url+"ceni/")
  assert not p.locator(".consent").count() and not events
  p.goto(url+"poveritelnost/")
  assert p.locator('[data-cookie-category="marketing"]').is_disabled()
  assert p.locator('[data-cookie-category="preferences"]').is_disabled()
  p.locator('[data-cookie-category="analytics"]').check()
  p.locator('[data-stats="custom"]').click()
  p.wait_for_function("window.siteLab.attribution().source!==null")
  assert p.evaluate("window.siteLabConsent.get()")=={"necessary":True,"preferences":False,"analytics":True,"marketing":False}
  p.locator('[data-stats="yes"]').click()
  assert not p.evaluate("window.siteLabConsent.can('marketing')")
  p.goto(url+"konfigurator/")
  assert not p.locator(".consent").count()
  p.wait_for_function("window.siteLab.attribution().source!==null")
  other=context.new_page();other.goto(url+"poveritelnost/")
  other.locator('[data-stats="no"]').click()
  p.wait_for_function("window.siteLab.attribution().source===null")
  assert p.evaluate("sessionStorage.getItem('sitelab:source')===null")
  p.evaluate("localStorage.setItem('sitelab:stats-v2',JSON.stringify({value:'yes',time:Date.now()-181*86400000}))")
  p.reload();p.locator(".consent").wait_for()
  assert p.evaluate("window.siteLab.attribution().source===null")
  assert not p.evaluate("window.siteLabConsent.can('analytics')")
  p.locator('.consent [data-stats="no"]').click()
  p.goto(url+"zapitvane/?privacy=1")
  assert p.locator("h1").inner_text()=="Искане за лични данни"
  assert not p.locator("#request-package-fields").is_visible()
  p.fill("#name","QA");p.fill("#email","qa@example.invalid");p.fill("#message","Тестово искане");p.check("#confirm")
  p.click("#request button[type=submit]")
  p.wait_for_url("**/polucheno/**")
  assert submissions and submissions[-1]["message"].startswith("ИСКАНЕ ЗА ЛИЧНИ ДАННИ (GDPR)")
  assert submissions[-1]["source"] is None and submissions[-1]["variant"] is None
  assert submissions[-1]["package"]=="other"
  browser.close()
 print("Cookie categories, fixed banner, custom choices, rejection, withdrawal, expiry and privacy inquiry passed (mocked API)")
finally:
 server.shutdown()
