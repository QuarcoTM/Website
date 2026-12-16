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
 assert text.count('interactions.js?v='+('2' if u=='konfigurator/' else '1'))==1 and text.count('interactions.css?v='+('6' if u=='konfigurator/' else '2'))==1,u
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
  # Capture browser animation events from document start: a stable-element wait
  # can otherwise miss the entire entrance on an already visible card.
  p.add_init_script("""(()=>{
   window.__priceEvents=[];
   document.addEventListener('animationstart',e=>{
    if(e.animationName!=='price-fade-up')return;
    const a=e.target.getAnimations().find(a=>a.animationName===e.animationName);
    window.__priceEvents.push({card:e.target.className,duration:a?.effect.getTiming().duration,frames:a?.effect.getKeyframes()});
   },true);
  })();""")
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
   p.goto(base+"sravnenie/")
   for pack,col in colors.items():
    header=p.locator(".comparison thead .package-"+pack)
    assert header.evaluate("(e)=>getComputedStyle(e).backgroundColor")==col,(pack,width,"comparison header")
    footer=p.locator(".comparison tfoot .package-"+pack)
    assert footer.evaluate("(e)=>getComputedStyle(e).backgroundColor")==col,(pack,width,"comparison footer")
    assert footer.locator("a").get_attribute("href")=="../konfigurator/?paket="+pack
    assert footer.locator("a").evaluate("(e)=>getComputedStyle(e).backgroundColor")==header.evaluate("(e)=>getComputedStyle(e).color")
    assert header.locator(".compare-price").inner_text().endswith("€")
   assert p.locator(".comparison-scroll").evaluate("(e)=>e.scrollWidth<=e.clientWidth+1"),width
   assert p.evaluate("document.documentElement.scrollWidth <= innerWidth"),width
   if width==390:
    assert p.locator(".comparison tfoot td").first.evaluate("(e)=>e.getBoundingClientRect().top")==p.locator(".comparison tfoot td").last.evaluate("(e)=>e.getBoundingClientRect().top")
   p.check("#diff")
   assert p.locator(".comparison tbody tr[hidden]").count()>5
   p.uncheck("#diff")
   assert p.locator(".comparison tbody tr[hidden]").count()==0
   p.goto(base)
   assert p.locator(".showcase .project-functions").count()==4
   for target in ("", "portfolio/"):
    p.goto(base+target)
    p.locator(".showcase.carousel").wait_for()
    for i in range(4):
     assert p.locator(".showcase.carousel").evaluate("""deck=>[...deck.querySelectorAll('a:not([data-slot=back]) .project-functions')].every(e=>{
      const r=e.getBoundingClientRect(),d=deck.getBoundingClientRect(),s=getComputedStyle(e);
      return r.height>1 && r.bottom<=d.bottom+1 && s.clipPath==='none' && e.scrollHeight<=e.clientHeight+1
     })"""),(target,width,i,"caption clipped")
     assert p.locator(".showcase [data-slot=front] .project-functions").evaluate("""e=>{const r=e.getBoundingClientRect(),d=e.closest('.showcase').getBoundingClientRect();return r.left>=d.left-1&&r.right<=d.right+1}""")
     p.locator(".deck-nav button").last.click()
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
   # Check an actual intermediate animation frame, including the wrap from last to first.
   p.emulate_media(reduced_motion="no-preference")
   p.goto(base)
   deck=p.locator(".showcase.carousel.orbital")
   first=deck.locator("a").first
   initial=first.evaluate("(e)=>e.style.transform")
   p.locator(".deck-nav button").first.click()
   p.wait_for_function("""initial=>{const e=document.querySelector('.showcase.carousel a');return e.style.transform!==initial && Math.abs(new DOMMatrix(getComputedStyle(e).transform).m41)>1}""",arg=initial)
   p.wait_for_function("""()=>{const e=document.querySelector('.showcase.carousel a:first-child');return Math.abs(new DOMMatrix(getComputedStyle(e).transform).m41)>10}""")
   p.locator(".deck-nav button").last.click()
   p.wait_for_function("""initial=>document.querySelector('.showcase.carousel a').dataset.slot==='front'&&Math.abs(new DOMMatrix(getComputedStyle(document.querySelector('.showcase.carousel a')).transform).m41)<.1""",arg=initial)
   p.goto(base+"ceni/")
   assert p.locator(".intro-art svg").count()==1
   p.evaluate("""()=>document.querySelector('.price.package-start').scrollIntoView({block:'center',behavior:'instant'})""")
   p.wait_for_function("window.__priceEvents?.some(e=>e.card.includes('package-start'))")
   assert p.evaluate("""()=>{const e=window.__priceEvents.find(e=>e.card.includes('package-start'));return e.duration===650&&Number(e.frames[0].opacity)===0&&Number(e.frames.at(-1).opacity)===1}""")
   p.wait_for_function("document.querySelector('.price.package-start').dataset.priceReveal==='done'")
   assert p.locator(".price.package-start").evaluate("(e)=>getComputedStyle(e).opacity")== "1"
   p.evaluate("window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})")
   p.evaluate("document.querySelector('.price.package-start h3').scrollIntoView({block:'center',behavior:'instant'})")
   assert p.locator(".price.package-start").get_attribute("data-price-reveal")=="done"
   assert p.evaluate("window.__priceEvents.filter(e=>e.card.includes('package-start')).length===1")
   # On mobile the entire list box (including margins) shrinks continuously.
   if width==390:
    fold=p.locator(".price.package-start .fold")
    body=p.locator(".price.package-start .price-fold-body")
    assert body.evaluate("(e)=>e.getBoundingClientRect().height")<1
    fold.click()
    p.wait_for_function("document.querySelector('.price.package-start .price-fold-body').dataset.foldState==='opening'")
    assert fold.get_attribute("aria-expanded")=="true"
    p.wait_for_function("document.querySelector('.price.package-start .price-fold-body').dataset.foldState==='open'")
    height=body.evaluate("(e)=>e.getBoundingClientRect().height")
    assert height>50
    fold.click()
    assert fold.get_attribute("aria-expanded")=="false"
    p.wait_for_function("""h=>{const e=document.querySelector('.price.package-start .price-fold-body');const v=e.getBoundingClientRect().height;return v>1&&v<h*.8}""",arg=height)
    p.wait_for_function("document.querySelector('.price.package-start .price-fold-body').dataset.foldState==='closed'")
    assert body.evaluate("(e)=>e.getBoundingClientRect().height")<1
    assert body.locator("ul").is_hidden()
   # Lightweight visual effects: motion and exact underlying prices.
   p.goto(base)
   assert p.locator(".sl-scroll-progress").count()==1
   assert p.locator(".service-preview").count()==3
   assert p.locator(".hero-project-indicator .hero-dot").count()==4
   assert p.locator(".project-cta h2").count()==1
   assert p.locator(".vision-band").count()==1
   assert p.locator(".price.motion-price").count()==3
   p.locator(".service-preview").first.click()
   assert p.locator(".service-preview").first.get_attribute("aria-pressed")=="true"
   p.evaluate("window.scrollTo({top:1100,behavior:'instant'})")
   p.wait_for_function("document.querySelector('.back-top').classList.contains('is-visible')")
   p.evaluate("window.scrollTo({top:0,behavior:'instant'})")
   p.wait_for_function("!document.querySelector('.back-top').classList.contains('is-visible')")
   assert p.locator("#home-project .demo-progress").get_attribute("aria-valuenow")=="1"
   # Even a tiny scroll moves both devices in opposite directions from rest.
   p.evaluate("window.scrollTo({top:0,behavior:'instant'})")
   # Measure actual computed transforms, independent of native or fallback implementation.
   read_y="e=>{const v=getComputedStyle(e).translate;return v==='none'?0:parseFloat(v.split(' ')[1]||0)}"
   laptop=p.locator(".product-view .laptop")
   phone=p.locator(".product-view .handset")
   p.wait_for_function("Math.abs(("+read_y+")(document.querySelector('.product-view .laptop')))<.1")
   p.evaluate("window.scrollTo({top:10,behavior:'instant'})")
   p.wait_for_function("("+read_y+")(document.querySelector('.product-view .laptop'))>1&&("+read_y+")(document.querySelector('.product-view .handset'))<-1")
   low=laptop.evaluate(read_y)
   p.evaluate("window.scrollTo({top:100,behavior:'instant'})")
   p.wait_for_function("low=>("+read_y+")(document.querySelector('.product-view .laptop'))>low+5",arg=low)
   p.evaluate("window.scrollTo({top:0,behavior:'instant'})")
   p.wait_for_function("Math.abs(("+read_y+")(document.querySelector('.product-view .laptop')))<.1")
   assert abs(phone.evaluate(read_y))<.1
   p.locator(".journey").scroll_into_view_if_needed()
   # Each visible dot is reached in turn and the line holds at its centre.
   for i in range(3):
    p.locator(".journey > div").nth(i).scroll_into_view_if_needed()
    p.wait_for_function("""i=>{const j=document.querySelector('.journey');return j.dataset.journeyPhase==='paused'&&j.querySelectorAll('.is-reached').length===i+1}""",arg=i)
    assert p.locator(".journey").evaluate("""(j,i)=>{
     const step=j.children[i],dot=getComputedStyle(step,'::before'),line=getComputedStyle(j,'::after');
     const borders=dot.boxSizing==='border-box'?0:parseFloat(dot.borderTopWidth)+parseFloat(dot.borderBottomWidth);
     const centre=step.offsetTop+parseFloat(dot.top)+(parseFloat(dot.height)+borders)/2;
     const end=parseFloat(line.height)*new DOMMatrix(line.transform).m22;
     return Math.abs(centre-end)<1.5
    }""",i)
    p.wait_for_timeout(250)
    assert p.locator(".journey").get_attribute("data-journey-phase")=="paused"
   p.wait_for_function("document.querySelector('.journey').dataset.journeyPhase==='complete'")
   p.locator('[aria-controls="home-chat"]').click()
   p.wait_for_selector("#home-chat.chat-playing")
   p.wait_for_function("!document.querySelector('#home-chat').classList.contains('chat-playing')")
   assert p.locator("#home-chat .home-bubble").count()==2
   p.goto(base+"uslugi/redizayn/")
   slider=p.locator("#redesign-split")
   slider.press("Home")
   assert p.locator(".redesign-stage").evaluate("(e)=>e.style.getPropertyValue('--split')")=="0%"
   slider.press("End")
   assert p.locator(".redesign-stage").evaluate("(e)=>e.style.getPropertyValue('--split')")=="100%"
   assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
   p.goto(base+"konfigurator/?paket=business")
   assert p.locator("#cfg-pages-details").is_hidden()
   assert p.locator("[data-motion-collapse]").count()==0
   p.locator("#cfg-pages").check()
   p.wait_for_function("!document.getElementById('cfg-pages-details').hidden&&!document.getElementById('cfg-pages-details').hasAttribute('data-motion-collapse')")
   assert not p.locator("#cfg-page-count").is_disabled()
   p.locator("#cfg-pages").uncheck()
   p.wait_for_function("document.getElementById('cfg-pages-details').hidden")
   p.locator("#cfg-total").scroll_into_view_if_needed()
   p.check('[name=extra][value=lang]')
   assert p.locator('[name=extra][value=lang]').evaluate("(e)=>e.checked")
   option=p.locator('.extra-option').filter(has=p.locator('[name=extra][value=lang]'))
   assert option.get_attribute("data-option-touched") is not None
   assert option.evaluate("(e)=>getComputedStyle(e,'::before').transitionDuration")=="0.62s"
   # The curved front travels from the lower left and back; both endpoints cover the entire card or none of it.
   p.wait_for_function("""()=>getComputedStyle(document.querySelector('[name=extra][value=lang]').closest('.extra-option'),'::before').clipPath.match(/-?[0-9.]+/g).map(Number).join(',')==='-10,130,-10,-138.4,-6,-127.86,-2,-115.76,2,-105.68,6,-100.4,10,-100.2,14,-102.88,18,-105.2,22,-104.82,26,-101.45,30,-96.5,34,-91.57,38,-87.06,42,-82,46,-75.01,50,-65.89,54,-56.32,58,-49.17,62,-46.67,66,-48.85,70,-53.21,74,-56.06,78,-54.59,82,-48.41,86,-39.42,90,-30.42,94,-23.22,98,-17.81,102,-12.95,106,-7.61,110,-2.12,110,130'""")
   assert option.evaluate("(e)=>getComputedStyle(e,'::before').backgroundColor")=="rgb(220, 238, 224)"
   assert option.evaluate("(e)=>getComputedStyle(e,'::before').borderTopColor")=="rgb(24, 94, 86)"
   p.locator('[name=extra][value=lang]').uncheck()
   p.wait_for_function("""()=>getComputedStyle(document.querySelector('[name=extra][value=lang]').closest('.extra-option'),'::before').clipPath.match(/-?[0-9.]+/g).map(Number).join(',')==='-10,130,-10,96.5,-6,104.83,-2,116.54,2,128.12,6,136.45,10,140.47,14,141.44,18,141.71,22,142.97,26,145.28,30,147.52,34,148.74,38,149.46,42,151.6,46,157.25,50,166.94,54,178.85,58,189.55,62,195.9,66,196.94,70,194.37,74,191.44,78,190.96,82,193.83,86,198.94,90,204.48,94,209.48,98,214.48,102,220.85,106,229.24,110,238.55,110,130'""")
   p.locator('[name=extra][value=lang]').check()
   p.wait_for_function("""()=>getComputedStyle(document.querySelector('[name=extra][value=lang]').closest('.extra-option'),'::before').clipPath.match(/-?[0-9.]+/g).map(Number).join(',')==='-10,130,-10,-138.4,-6,-127.86,-2,-115.76,2,-105.68,6,-100.4,10,-100.2,14,-102.88,18,-105.2,22,-104.82,26,-101.45,30,-96.5,34,-91.57,38,-87.06,42,-82,46,-75.01,50,-65.89,54,-56.32,58,-49.17,62,-46.67,66,-48.85,70,-53.21,74,-56.06,78,-54.59,82,-48.41,86,-39.42,90,-30.42,94,-23.22,98,-17.81,102,-12.95,106,-7.61,110,-2.12,110,130'""")
   assert p.locator("#cfg-total").inner_text().startswith("214,00")
   p.wait_for_function("!document.querySelector('#cfg-total').hasAttribute('data-rolling')")
   p.select_option("#config-support","19.9")
   assert p.locator("#cfg-month").inner_text().startswith("19,90")
   # Offscreen totals remain exact without starting an invisible animation.
   assert p.locator("#cfg-month").inner_text().startswith("19,90")
   p.wait_for_function("!document.querySelector('[data-rolling]')")
   assert "19,90" in p.locator("#quick-month").text_content()
   details=p.locator(".feature-hint").filter(has_text="Клиентът избира свободен ден")
   details.locator("summary").click()
   p.wait_for_function("document.querySelector('.booking-preview').closest('details').dataset.expanding==='open'")
   p.wait_for_function("!document.querySelector('.booking-preview').closest('details').hasAttribute('data-expanding')")
   assert p.locator(".booking-preview").is_visible()
   details.locator("summary").click()
   p.wait_for_function("""()=>{const d=document.querySelector('.booking-preview').closest('details');return d.open&&d.dataset.expanding==='close'&&d.querySelector('summary').getAttribute('aria-expanded')==='false'}""")
   p.wait_for_function("!document.querySelector('.booking-preview').closest('details').open")
   assert not p.locator(".booking-preview").is_visible()
   p.goto(base+"portfolio/terasata/")
   assert p.locator(".next-project img").get_attribute("src").endswith("uredi-wide-640.webp")
   p.locator(".enlarge").first.click()
   p.locator("dialog.zoom[open]").wait_for()
   p.locator("dialog.zoom button[aria-label=Приближи]").click()
   assert p.locator(".zoom-viewport.is-magnified").count()==1
   p.locator("dialog.zoom button[aria-label=Отдалечи]").click()
   p.locator("dialog.zoom button[aria-label=Затвори]").click()
   p.wait_for_selector('.viewport img[src*="views/"]')
   p.locator('.view-modes [value="phone"]').click()
   p.wait_for_selector('.viewport img[src$="phone.webp"]')
   assert p.locator(".viewer").get_attribute("data-device")=="phone"
   p.wait_for_function("document.querySelector('.bezel').getAnimations().length===0")
   assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
   p.emulate_media(reduced_motion="reduce")
   p.goto(base+"konfigurator/?paket=business")
   p.check('[name=extra][value=lang]')
   assert p.locator("#cfg-total").inner_text().startswith("214,00")
   assert p.locator("[data-rolling]").count()==0
   p.goto(base)
   p.locator('[aria-controls="home-chat"]').click()
   assert not p.locator("#home-chat.chat-playing").count()
   p.locator('[aria-controls="home-pay"]').click()
   assert p.locator("#home-pay").is_visible() and not p.locator("#home-project").is_visible()
   p.goto(base+"zapitvane/")
   p.locator("#request-faq summary").click()
   assert p.locator("#request-faq").get_attribute("open") is not None
   p.goto(base+"zapitvane/?privacy=1")
   assert p.locator("#request-faq").is_hidden()
   for url in ("","portfolio/terasata/","zapitvane/","admin/","profil/","demo-panel/","dostap/"):
    p.goto(base+url)
    assert p.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--sl-deep').trim()")=="#143638",url
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth"),(url,width)
  b.close()
 print(f"Shared visual stylesheet: {len(urls)} pages; package colors, controls and responsive layout passed")
finally:
 server.shutdown()
