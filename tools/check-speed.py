"""Read-only, cold-cache browser sweep of published SiteLab. No login, no form submissions.
LCP/CLS are lab samples through first load + 700ms; not field CWV or Lighthouse scores."""
import argparse, json, os, statistics, time, xml.etree.ElementTree as ET
from pathlib import Path
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser()
ap.add_argument("--device",choices=["mobile","desktop"],required=True)
args=ap.parse_args()
root=Path(__file__).resolve().parents[1]
base="https://quarcotm.github.io/Website/"
paths=[x.text.split("/Website/",1)[1] for x in ET.parse(root/"sitemap.xml").findall("{*}url/{*}loc")]
paths=list(dict.fromkeys(paths+["profil/","admin/","dostap/","status/","polucheno/"]))
mobile=args.device=="mobile"
viewport={"width":390,"height":844} if mobile else {"width":1440,"height":900}
init="""(()=>{
 try{localStorage.setItem('sitelab:stats-v2',JSON.stringify({value:'no',time:Date.now()}))}catch{}
 window.__perf={lcp:0,cls:0,long:0,paint:0};
 for(const [type,fn] of [
  ['largest-contentful-paint',e=>window.__perf.lcp=e.startTime],
  ['layout-shift',e=>{if(!e.hadRecentInput)window.__perf.cls+=e.value}],
  ['longtask',e=>window.__perf.long+=Math.max(0,e.duration-50)]
 ])try{new PerformanceObserver(l=>l.getEntries().forEach(fn)).observe({type,buffered:true})}catch{}
})();"""
results=[]
motion=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel="chrome",args=["--no-sandbox"])
 for path in paths:
  context=b.new_context(viewport=viewport,device_scale_factor=2 if mobile else 1,is_mobile=mobile,has_touch=mobile,reduced_motion="no-preference",locale="bg-BG")
  context.add_init_script(init)
  p=context.new_page()
  errors=[]
  p.on("pageerror",lambda e: errors.append(str(e)))
  try:
   response=p.goto(base+path,wait_until="load",timeout=20000)
   p.wait_for_timeout(700)
   data=p.evaluate("""()=>{const n=performance.getEntriesByType('navigation')[0],r=performance.getEntriesByType('resource'),paint=performance.getEntriesByType('paint').find(e=>e.name==='first-contentful-paint');return {
    ttfb:Math.round(n.responseStart),dcl:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd),
    fcp:Math.round(paint?.startTime||0),lcp:Math.round(window.__perf.lcp),cls:+window.__perf.cls.toFixed(3),
    blocking:Math.round(window.__perf.long),requests:r.length,
    kib:Math.round((n.transferSize+r.reduce((s,e)=>s+e.transferSize,0))/1024),
    effects:document.querySelector('script[src*="effects.js"]')?.getAttribute('src')||null,
    overflow:document.documentElement.scrollWidth>innerWidth}}""")
   data.update(path=path or "/",status=response.status if response else None,errors=errors.copy())
   results.append(data);print("SPEED",json.dumps(data,ensure_ascii=False),flush=True)
   # Main-thread rAF cadence during an actual scroll/animation. This is not GPU presentation FPS.
   if path in ("","ceni/","portfolio/","konfigurator/"):
    if path=="ceni/":
     p.evaluate("document.querySelector('.price').scrollIntoView({block:'center',behavior:'instant'})")
    elif path=="portfolio/":
     p.locator(".work-grid a").last.scroll_into_view_if_needed()
    elif path=="konfigurator/":
     p.evaluate("document.querySelector('[name=extra][value=lang]').click()")
    sample=p.evaluate("""async path=>{
     const frames=[];let start=performance.now(),prev=start;
     return new Promise(resolve=>{function tick(now){frames.push(now-prev);prev=now;
      if(path==='')window.scrollTo(0,Math.min(400,(now-start)*.35));
      if(now-start<1050)requestAnimationFrame(tick);
      else{frames.shift();frames.sort((a,b)=>a-b);resolve({count:frames.length,p95:+(frames[Math.floor(frames.length*.95)]||0).toFixed(1),worst:+(frames.at(-1)||0).toFixed(1),over25:frames.filter(x=>x>25).length})}
     }requestAnimationFrame(tick)})}""",path)
    sample.update(path=path or "/");motion.append(sample);print("MOTION",json.dumps(sample),flush=True)
  except Exception as e:
   data={"path":path or "/","error":str(e)[:350]}
   results.append(data);print("SPEED",json.dumps(data),flush=True)
  finally:context.close()
 b.close()
out={"device":args.device,"results":results,"motion":motion}
Path("speed-"+args.device+".json").write_text(json.dumps(out,ensure_ascii=False,indent=2))
valid=[r for r in results if "load" in r]
print("SUMMARY",json.dumps({"device":args.device,"pages":len(results),"measured":len(valid),"median_load":round(statistics.median(r["load"] for r in valid)) if valid else None,"slowest":sorted(valid,key=lambda r:r["load"],reverse=True)[:5],"problems":[r for r in results if r.get("error") or r.get("errors") or r.get("overflow") or r.get("status",0)>=400]},ensure_ascii=False),flush=True)
