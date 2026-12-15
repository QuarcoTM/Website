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
old_offer=row("offer","QA стара оферта",owner=alice,amount=199,created_at="2026-01-01T10:00:00Z")
renewal=row("subscription","QA подновяване",owner=alice,state="paid",meta={"expires":"2026-01-02"})
items=[project,offer,task,row("project","QA чужд проект",owner=bob),old_offer,renewal]
reads={}
inquiries=[]
workflow_owner=None
workflow_access='c'*64
def incoming(u,x):return x["author"]==x["owner"] if u["role"]=="admin" else x["author"]!=u["id"]
def thread(owner):return sorted([x for x in items if x["kind"]=="message" and x["owner"]==owner],key=lambda x:(x["created_at"],x["id"]))
def api(route):
 global workflow_owner
 p=route.request.post_data_json or {};u=users.get(p.get("token"));action=p.get("action")
 if action=="content":return route.fulfill(json={"rows":[],"siteKey":""})
 if action=="submit" and not u:
  assert p["email"]=="lifecycle@example.invalid" and p["package"]=="business"
  lead=dict(id=p["id"],name=p["name"],email=p["email"],phone=p.get("phone"),kind=p["kind"],service=p["service"],package=p["package"],support=p["support"],message=p["message"],extras=p.get("extras",[]),status="new",created_at=stamp(),account=None,advance_eur=None,revenue_eur=None)
  if not any(x["id"]==lead["id"] for x in inquiries):inquiries.append(lead)
  return route.fulfill(json={"ok":True,"reference":"QA-LIFECYCLE"})
 if not u:return route.fulfill(status=403,json={})
 a=u["role"]=="admin";owner=p.get("owner") if a else u["id"]
 def ok(data):return route.fulfill(json=data)
 if action=="list":
  result={"user":u,"rows":[x for x in items if a or (x["owner"]==u["id"] and x["visible"] and not x["archived"])]}
  if a:result.update(clients=accounts,inbox=inquiries,history=[],files=[],daily=[],mailReady=False)
  return ok(result)
 if action=="advance" and a:
  lead=next(x for x in inquiries if x["id"]==p["id"])
  if lead["advance_eur"] is None:
   workflow_owner=uid()
   customer={"id":workflow_owner,"role":"client","label":lead["name"],"client_number":"SL-QA3","active":True}
   accounts.append(customer);users[workflow_access]=customer
   lead.update(account=workflow_owner,status="won",advance_eur=p["paid"],revenue_eur=p["total"],welcome_state="unconfigured")
   new_project=row("project","QA жизнен цикъл",owner=workflow_owner,state="active",meta={"project":"QA жизнен цикъл","ref":lead["id"]})
   info={"project":new_project["title"],"ref":lead["id"]}
   items.extend([new_project,row("contract","Договорена цена",owner=workflow_owner,state="active",amount=p["total"],meta=info),row("payment","Получен аванс",owner=workflow_owner,state="advance",amount=p["paid"],meta=info)])
   for title in ("Лого","Текстове","Снимки","Домейн"):
    items.append(row("task",title,owner=workflow_owner,meta={"ref":new_project["id"],"project":new_project["title"],"category":"materials"}))
  elif (p["paid"],p["total"])!=(lead["advance_eur"],lead["revenue_eur"]):return route.fulfill(status=409,json={})
  return ok({"number":"SL-QA3","state":"unconfigured","message":"QA link #access="+workflow_access})
 if action=="save":
  t=p["item"];existing=next((x for x in items if x["id"]==t.get("id")),None)
  if existing and not a:return route.fulfill(status=403,json={})
  if not a and t["kind"] not in ("ticket","document","order","message","note"):return route.fulfill(status=403,json={})
  patch={k:v for k,v in t.items() if k not in ("id","owner","author")}
  patch.update(owner=t.get("owner") if a else u["id"],author=u["id"],updated_at=stamp())
  if not a:patch.update(visible=True,state="new")
  if existing:existing.update(patch);saved=existing
  else:
   saved=row(t["kind"],t["title"]);saved.update(patch);items.append(saved)
  return ok({"ok":True,"id":saved["id"]})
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
   c=b.new_context(viewport={"width":390,"height":844},locale="bg-BG",reduced_motion="reduce")
   c.route("**/*.supabase.co/**",api)
   p=c.new_page();p.on("pageerror",lambda e:errors.append(str(e)))
   p.goto(url+path);p.fill("#code",token);p.click("#login button[type=submit]");p.wait_for_selector("#space:not([hidden])")
   return p
  A=login("admin/","admin-test");C=login("profil/","a-test");B=login("profil/","b-test")
  # Admin dashboard: due offers and renewals, persisted private follow-up.
  board=A.locator(".desk-action-board")
  board.get_by_text("Проследи офертата",exact=False).first.click()
  board.locator('[data-do="followup"][data-id="'+old_offer["id"]+'"]').click()
  A.locator('[name=kind]').select_option("snooze")
  A.locator("#edit button:not([type])").click()
  A.locator("#notice").get_by_text("Напомнянето е записано.",exact=True).wait_for()
  assert not board.locator('[data-id="'+old_offer["id"]+'"]').count()
  assert any(x["kind"]=="note" and x["meta"].get("ref")==old_offer["id"] and not x["visible"] for x in items)
  assert board.get_by_text("Подновявания до 30 дни",exact=False).count()
  for p in (A,C,B):p.locator('#tabs [data-id="chat"]').click()
  A.locator('[data-thread="'+alice+'"]').click()
  assert not C.locator("#sl-chat-template").count()
  A.locator("#sl-chat-template").select_option("materials")
  assert "Получихме материалите" in A.locator("#sl-chat-text").input_value()
  assert not any("Получихме материалите" in x["body"] for x in items if x["kind"]=="message")
  A.locator("#sl-chat-text").fill("")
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
  # Fresh customer: public configurator -> inquiry -> admin advance -> access -> review -> handover.
  visitor=b.new_context(viewport={"width":390,"height":844},locale="bg-BG",reduced_motion="reduce")
  visitor.route("**/*.supabase.co/**",api)
  visitor.add_init_script("localStorage.setItem('sitelab:stats-v2',JSON.stringify({value:'no',time:Date.now()}))")
  V=visitor.new_page();V.on("pageerror",lambda e:errors.append(str(e)))
  V.goto(url+"konfigurator/?paket=business")
  V.check('[name=extra][value=lang]')
  V.check('#cfg-pages')
  V.fill('#cfg-page-count','2')
  V.select_option('#config-support','9.9')
  V.locator("#cfg-request").click();V.wait_for_selector('#request[data-ready="true"]')
  V.fill("#name","QA жизнен цикъл");V.fill("#email","lifecycle@example.invalid");V.fill("#message","QA сайт")
  V.check("#confirm");V.locator("#request button[type=submit]").click()
  V.wait_for_url("**/polucheno/**")
  assert len(inquiries)==1
  lead=inquiries[0]
  A.locator('#tabs [data-id="leads"]').click()
  A.locator('[data-do="sync"]').click()
  A.locator('[data-do="fromlead"][data-id="'+lead["id"]+'"]').click()
  assert A.locator('[name=amount]').input_value()=="224"
  assert "Допълнителна страница × 2" in A.locator('[name=items]').input_value()
  assert "/месец (отделно от изработката)" in A.locator('[name=items]').input_value()
  assert "112,00" in A.locator("#quote-split").inner_text()
  A.locator("#close").click()
  A.locator('[data-do="advance"][data-id="'+lead["id"]+'"]').click()
  A.locator('[name=paid]').fill("99.50")
  assert A.locator('[name=total]').input_value()=="199.00"
  A.locator("#edit button:not([type])").click()
  A.locator("#new-code").wait_for()
  assert workflow_access in A.locator("#new-code").input_value() and lead["status"]=="won"
  assert lead["advance_eur"]==99.5 and lead["revenue_eur"]==199
  A.locator("#close").click()
  assert len([x for x in items if x["owner"]==workflow_owner])==7
  fresh=b.new_context(viewport={"width":390,"height":844},locale="bg-BG",reduced_motion="reduce")
  fresh.route("**/*.supabase.co/**",api)
  F=fresh.new_page();F.on("pageerror",lambda e:errors.append(str(e)))
  F.goto(url+"profil/#access="+workflow_access);F.wait_for_selector("#space:not([hidden])")
  assert not F.evaluate("location.hash") and "0 от 4 предадени" in F.locator("#view").inner_text()
  assert "99,50" in F.locator("#view").inner_text()
  for task_id in [x["id"] for x in items if x["owner"]==workflow_owner and x["kind"]=="task"]:
   F.locator('[data-do="completeMaterials"][data-id="'+task_id+'"]').click()
   F.locator("#edit button:not([type])").click()
   F.locator('[data-do="completeMaterials"][data-id="'+task_id+'"]').wait_for(state="detached")
  assert "4 от 4 предадени" in F.locator("#view").inner_text()
  A.locator('[data-do="clientProjects"][data-id="'+workflow_owner+'"]').click()
  fresh_project=next(x for x in items if x["owner"]==workflow_owner and x["kind"]=="project")
  A.locator('[data-do="reviewSite"][data-id="'+fresh_project["id"]+'"]').click()
  assert A.locator('[name=state]').input_value()=="check"
  A.locator('[name=link]').fill("https://example.invalid/qa")
  A.locator("#edit button:not([type])").click()
  A.locator("#modal").wait_for(state="hidden")
  assert fresh_project["state"]=="check"
  F.locator('[data-do="sync"]').click()
  F.locator('[data-do="requestSiteChange"][data-id="'+fresh_project["id"]+'"]').click()
  F.locator('[name=body]').fill("QA корекция на готовия сайт")
  F.locator("#edit button:not([type])").click();F.locator("#notice").get_by_text("Записано.",exact=True).wait_for()
  assert any(x["owner"]==workflow_owner and x["kind"]=="ticket" and x["meta"]["ref"]==fresh_project["id"] for x in items)
  F.locator('[data-do="approveSite"][data-id="'+fresh_project["id"]+'"]').click()
  F.locator("#edit button:not([type])").click()
  F.locator('[data-do="approveSite"][data-id="'+fresh_project["id"]+'"]').wait_for(state="detached")
  A.locator('[data-do="sync"]').click()
  A.locator('[data-do="finishSite"][data-id="'+fresh_project["id"]+'"]').click()
  assert A.locator('[name=state]').input_value()=="done"
  A.locator("#edit button:not([type])").click();A.locator("#notice").get_by_text("Записано.",exact=True).wait_for()
  assert fresh_project["state"]=="done"
  # An outstanding payment is not money received. Record the final payment separately.
  items.append(row("payment","QA предстоящо плащане",owner=workflow_owner,state="due",amount=99.5,meta={"project":fresh_project["title"]}))
  A.locator('#tabs [data-id="finance"]').click()
  A.locator("#owner").select_option(workflow_owner)
  A.locator('[data-do="sync"]').click()
  A.get_by_role("heading",name="QA предстоящо плащане").wait_for()
  def amount(page,label):return page.locator(".tile").filter(has_text=label).locator("b").inner_text()
  assert "99,50" in amount(A,"Получено общо") and "99,50" in amount(A,"Остатък")
  A.locator('[data-do="add"][data-id="payment"]').click()
  assert A.locator('[name=owner]').input_value()==workflow_owner
  assert A.locator('[name=visible]').is_checked()
  A.locator('[name=title]').fill("QA окончателно плащане")
  A.locator('[name=project]').fill(fresh_project["title"])
  A.locator('[name=state]').select_option("paid")
  A.locator('[name=amount]').fill("99.50")
  A.locator("#edit button:not([type])").click();A.locator("#notice").get_by_text("Записано.",exact=True).wait_for()
  assert "199,00" in amount(A,"Получено общо") and "0,00" in amount(A,"Остатък")
  F.locator('#tabs [data-id="finance"]').click()
  F.locator('[data-do="sync"]').click()
  F.get_by_role("heading",name="QA окончателно плащане").wait_for()
  assert "199,00" in amount(F,"Получено общо") and "0,00" in amount(F,"Остатък")
  for p in (A,C,B,F,V):assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  assert not errors,errors
  b.close()
 print("Two-panel mocked chat, isolation, public inquiry to advance and access, materials, correction, approval, final payment and handover checks passed")
finally:
 server.shutdown()
