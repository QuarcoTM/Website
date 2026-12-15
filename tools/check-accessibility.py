"""Report WCAG 2.2 A/AA automated findings. Manual accessibility verification remains necessary."""
import os, threading, json, xml.etree.ElementTree as ET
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
base="https://quarcotm.github.io/Website/"
pages=[x.text[len(base):] for x in ET.parse(root/"sitemap.xml").findall("{*}url/{*}loc")]
pages+=["admin/","profil/"]
results=[]
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv("CHROME") or None,args=["--no-sandbox"])
  p=b.new_page(viewport={"width":390,"height":844},reduced_motion="reduce",bypass_csp=True)
  p.route("**/*.supabase.co/**",lambda r:r.fulfill(json={"rows":[],"siteKey":""}))
  for path in pages:
   p.goto(url+path);p.add_script_tag(path=os.environ["AXE_PATH"])
   res=p.evaluate("""async()=>await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})""")
   violations=[{"id":v["id"],"impact":v["impact"],"nodes":[{"target":n["target"],"summary":n.get("failureSummary","")} for n in v["nodes"]]} for v in res["violations"]]
   results.append({"path":path or "/","violations":violations})
   print((path or "/"),[(v["id"],v["impact"],len(v["nodes"])) for v in violations],flush=True)
  b.close()
finally:
 server.shutdown()
out=Path(os.environ["AUDIT_DIR"]);out.mkdir(exist_ok=True,parents=True)
(out/"axe.json").write_text(json.dumps(results,ensure_ascii=False,indent=2))
print(f"Automated axe audit: {len(results)} pages; {sum(bool(r['violations']) for r in results)} with findings")
