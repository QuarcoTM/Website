"""Two-panel UI regression with isolated, simulated API data. No production credentials."""
import os, threading, uuid, datetime, json, base64
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(root),**kw)
 def log_message(self,*a):pass
server=ThreadingHTTPServer(("127.0.0.1",0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
def uid():return str(uuid.uuid4())
admin,alice,bob=uid(),uid(),uid()
def stamp():return datetime.datetime.now(datetime.timezone.utc).isoformat()
accounts=[{"id":alice,"role":"client","label":"QA A","client_number":"SL-QA1","active":True},{"id":bob,"role":"client","label":"QA B","client_number":"SL-QA2","active":True}]
users={"admin-test":{"id":admin,"role":"admin","label":"QA admin"},"a-test":accounts[0],"b-test":accounts[1]}
def row(kind,title,owner=alice,**kw):
 d=dict(id=uid(),owner=owner,author=admin,kind=kind,title=title,body="",meta={},state="new",due=None,amount=None,minutes=None,visible=True,archived=False,published=False,created_at=stamp(),updated_at=stamp());d.update(kw);return d
project=row("project","QA готов сайт",state="check",meta={"project":"QA сайт"})
offer=row("offer","QA оферта",amount=199,meta={"project":"QA сайт"})
task=row("task","QA материали",meta={"category":"materials","project":"QA сайт"})
items=[project,offer,task,row("project","QA чужд проект",owner=bob)]
reads={}
def incoming(u,x):return x["author"]==x["owner"] if u["role"]=="admin" else x["author"]!=u["id"]
def thread(owner):return sorted([x for x in items if x["kind"]=="message" and x["owner"]==owner],key=lambda x:(x["created_at"],x["id"]))
def api(route):
 p=route.request.post_data_json or {};u=users.get(p.get("token"));action=p.get("action")
 if not u:return route.fulfill(status=403,json={})
 a=u["role"]=="admin";owner=p.get("owner") if a else u["id"]
 def ok(data):return route.fulfill(json=data)
 if action=="list":
  result={"user":u,"rows":[x for x in items if a or (x["owner"]==u["id"] and x["visible"] and not x["archived"])]}
  if a:result.update(clients=accounts,inbox=[],history=[],files=[],daily=[],mailReady=False)
  return ok(result)
 if action=="signal":return ok({"available":False})
 if action=="overview":
  threads=[]
  for c in accounts if a else [u]:
   messages=thread(c["id"]);last=messages[-1] if messages else {}
   cursor=reads.get((u["id"],c["id"]),"")
   threads.append(dict(owner=c["id"],label=c["label"],client_number=c["client_number"],active=True,last_id=last.get("id"),last_body=last.get("body"),last_author=last.get("author"),last_at=last.get("created_at"),unread=sum(incoming(u,m) and m["created_at"]>cursor for m in messages)))
  return ok({"threads":threads})
 if action=="thread":return ok({"rows":thread(owner),"more":False,"active":True})
 if action=="read":
  m=next((x for x in thread(owner) if x["id"]==p["id"]),None)
  if m:reads[(u["id"],owner)]=m["created_at"]
  return ok({"ok":True})
 if action=="send":
  m=next((x for x in items if x["id"]==p["id"]),None)
  if not m:
   f=p.get("file");m=row("message","Съобщение",owner=owner,id=p["id"],author=u["id"],body=p.get("body",""),meta={"file":f["name"]} if f else {},attachment=f["content"] if f else None);items.append(m)
  return ok({"row":m})
 if action=="file":
  x=next((x for x in items if x["id"]==p["id"] and (a or x["owner"]==u["id"])),None)
  return ok({"content":x["attachment"],"label":x["meta"]["file"]}) if x else route.fulfill(status=403,json={})
 if action=="decide":
  x=next((x for x in items if x["id"]==p["id"] and x["owner"]==u["id"]),None)
  if not x or x["updated_at"]!=p["version"]:return route.fulfill(status=409,json={})
  x["state"]="done" if p["decision"]=="complete" else "approved"
  x["updated_at"]=stamp()
  items.append(row("approval","QA потвърждение",owner=x["owner"],author=u["id"],state=x["state"],meta={"ref":x["id"]}))
  return ok({"ok":True})
 if action=="feedback":
  x=next((x for x in items if x["id"]==p["id"] and x["owner"]==u["id"] and x["state"]=="approved"),None)
  if not x:return route.fulfill(status=403,json={})
  items.append(row("feedback","QA оценка",owner=x["owner"],author=u["id"],body=p["comment"],state="done",meta={"ref":x["id"],"rating":p["rating"]}))
  return ok({"ok":True})
 return route.fulfill(status=400,json={})
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv("CHROME") or None,args=["--no-sandbox"])
  errors=[]
  def login(path,token):
   c=b.new_context(viewport={"width":390,"height":844},locale="bg-BG")
   c.route("**/*.supabase.co/**",api)
   p=c.new_page();p.on("pageerror",lambda e:errors.append(str(e)))
   p.goto(url+path);p.fill("#code",token);p.click("#login button[type=submit]");p.wait_for_selector("#space:not([hidden])")
   return p
  A=login("admin/","admin-test");C=login("profil/","a-test");B=login("profil/","b-test")
  for p in (A,C,B):p.locator('#tabs [data-id="chat"]').click()
  A.locator('[data-thread="'+alice+'"]').click()
  C.locator("#sl-chat-text").fill("QA от клиент");C.locator("#sl-chat-send").click()
  A.locator("#sl-chat-log").get_by_text("QA от клиент",exact=True).wait_for(timeout=15000)
  A.locator("#sl-chat-text").fill("QA от администрация");A.locator("#sl-chat-send").click()
  C.locator("#sl-chat-log").get_by_text("QA от администрация",exact=True).wait_for(timeout=15000)
  C.locator("#sl-chat-file").set_input_files(str(root/"assets/favicon-32.png"))
  C.locator("#sl-chat-send").click()
  A.locator(".sl-message-file").first.wait_for(timeout=15000)
  with A.expect_download(timeout=10000) as downloaded:A.locator(".sl-message-file").first.click()
  assert Path(downloaded.value.path()).read_bytes()==(root/"assets/favicon-32.png").read_bytes()
  B.locator("#sl-chat-refresh").click()
  assert not B.locator("#sl-chat-log").get_by_text("QA от клиент",exact=True).count()
  assert not B.locator("#sl-chat-log").get_by_text("QA от администрация",exact=True).count()
  C.locator('#tabs [data-id="docs"]').click();C.locator('[data-do="acceptOffer"][data-id="'+offer["id"]+'"]').click()
  C.locator("#edit button:not([type])").click()
  C.locator('[data-do="acceptOffer"][data-id="'+offer["id"]+'"]').wait_for(state="detached")
  assert offer["state"]=="approved"
  C.locator('#tabs [data-id="projects"]').click();C.locator('[data-do="approveSite"][data-id="'+project["id"]+'"]').click()
  C.locator("#edit button:not([type])").click()
  C.locator('[data-do="feedback"][data-id="'+project["id"]+'"]').wait_for()
  C.locator('[data-do="feedback"][data-id="'+project["id"]+'"]').click()
  C.locator('[name=rating]').select_option("5");C.locator('[name=comment]').fill("QA оценка");C.locator("#edit button:not([type])").click()
  C.get_by_text("QA оценка",exact=True).first.wait_for()
  C.locator('[data-do="completeMaterials"][data-id="'+task["id"]+'"]').click();C.locator("#edit button:not([type])").click()
  C.locator('[data-do="completeMaterials"][data-id="'+task["id"]+'"]').wait_for(state="detached")
  assert task["state"]=="done"
  for p in (A,C,B):assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  assert not errors,errors
  b.close()
 print("Two-panel mocked chat, attachment, isolation, offer acceptance, project approval, feedback and material checks passed")
finally:
 server.shutdown()
