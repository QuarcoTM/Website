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
  p.locator('.consent [data-stats="no"]').click()
  p.goto(url+"ceni/")
  assert not p.locator(".consent").count() and not events
  p.goto(url+"poveritelnost/")
  p.locator('[data-stats="yes"]').click()
  p.wait_for_function("window.siteLab.attribution().source!==null")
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
 print("Consent, rejection, cross-tab withdrawal, expiry and privacy inquiry passed (mocked API)")
finally:
 server.shutdown()
