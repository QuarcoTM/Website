"""Run from repository root with Python 3, Playwright Chromium and Pillow."""
import io, json, os, re, threading
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urljoin,urlsplit,unquote
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops,ImageStat
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
root='http://127.0.0.1:%s/'%server.server_port
missing=set()
class Links(HTMLParser):
 def handle_starttag(self,tag,attrs):
  links=[]
  for key,val in attrs:
   if key in ['href','src'] and val:links.append(val)
   if key=='srcset':links.extend(x.strip().split()[0] for x in val.split(','))
  for link in links:
   loc=urlsplit(urljoin(root+str(path),link))
   if loc.hostname!='127.0.0.1':continue
   dest=Path(unquote(loc.path).removeprefix('/Website/').lstrip('/'))
   if dest.is_dir():dest=dest/'index.html'
   if not dest.is_file():missing.add((str(path),str(dest)))
   elif loc.fragment and dest.suffix=='.html' and 'id="'+loc.fragment+'"' not in dest.read_text():missing.add((str(path),link))
pages=[]
for path in Path('.').rglob('*.html'):
 if set(path.parts)&{'node_modules','.git'}:continue
 Links().feed(path.read_text())
 if path.name=='index.html':pages.append(str(path)[:-10])
assert not missing,missing
print('Internal links OK',len(pages))
errors=[]
def check(route):
 obj=route.request.post_data_json
 if obj.get('action')=='submit':
  submissions.append(obj)
  if len(submissions)==1:return route.fulfill(status=503,json={})
  return route.fulfill(json={'ok':True,'reference':'TEST'})
 if obj.get('action')=='status':return route.fulfill(json={'status':'new','reference':'TEST'})
 route.fulfill(json={'rows':[],'siteKey':''})
submissions=[]
def visual(p,key):
 shot=Image.open(io.BytesIO(p.screenshot())).convert('RGB').resize((90,72)).convert('L')
 file=Path('tools')/(key+'.txt')
 if os.getenv('RECORD_VISUAL')=='1':file.write_text(shot.tobytes().hex()+'\n')
 ref=Image.frombytes('L',shot.size,bytes.fromhex(file.read_text()))
 diff=ImageStat.Stat(ImageChops.difference(ref,shot)).mean[0]
 if diff>14:errors.append((key,'visual change',round(diff,2)))
with sync_playwright() as pl:
 b=pl.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--no-sandbox'])
 for width,height in [(390,844),(1440,900),(320,640),(768,1024)]:
  p=b.new_page(viewport={'width':width,'height':height},has_touch=width<1000,is_mobile=width<700,reduced_motion='reduce',locale='bg-BG')
  p.set_default_timeout(5000)
  p.on('pageerror',lambda e: errors.append((p.url,str(e))))
  p.route('**/*.supabase.co/**',check)
  p.add_init_script("localStorage.setItem('sitelab:stats-v2', JSON.stringify({value:'no',time:Date.now()}))")
  for url in sorted(pages):
   assert p.goto(root+url).ok
   if p.locator('h1').count()!=1 or not p.title():errors.append((url,'heading/title'))
   issues=p.evaluate('''() => [document.documentElement.scrollWidth-innerWidth, [...document.images].filter(i=>i.complete&&!i.naturalWidth&&i.src).map(i=>i.src)]''')
   if issues!=[0,[]]:errors.append((width,url,issues))
   if url.startswith('portfolio/') and url!='portfolio/':
    p.wait_for_selector('.viewport img[src*="views/"]')
   if url=='sravnenie/':
    assert p.evaluate('document.querySelector(".comparison-scroll").scrollWidth<=innerWidth')
    p.check('#diff');assert p.locator('.comparison tr[hidden]').count()>5
   if width in (390,1440) and url in ('','konfigurator/','ceni/','sravnenie/','portfolio/terasata/'):
    visual(p,'visual-'+str(width)+'-'+(url.replace('/','') or 'home'))
   if width==390 and url.startswith('portfolio/') and url!='portfolio/':
    for mode in ['tablet','phone','wide']:
     p.click('.view-modes [value='+mode+']')
     for idx in [1,0]:
      p.locator('.view-pages button').nth(idx).click()
      p.wait_for_selector('.viewport img[src$="'+mode+('-detail' if idx else '')+'.webp"]')
      assert p.locator('.viewport').evaluate('el=>el.scrollHeight>el.clientHeight')
   if url=='portfolio/':
    cards=p.locator('.work-grid>a')
    assert cards.count()==4
    for card in cards.all():
     card.focus()
     assert card.is_visible() and card.locator('h3').inner_text()
     assert card.locator('img').evaluate('async e=>{await e.decode();return e.naturalWidth>0}')
   if url=='uslugi/':
    assert p.locator('.mini-demo').count()==3
    p.locator('.catalog .mini-demo button').click()
    assert p.locator('.catalog .playing').count()
  print(width,'responsive',errors)
  if width==390:
   p.goto(root);p.click('#menu');p.click('.service-menu summary');p.keyboard.press('Escape')
   def project(slug):
    p.wait_for_function('''slug=>document.querySelector('.product-view').href.endsWith('/'+slug+'/') &&
     [...document.querySelectorAll('.product-view picture img')].every(img=>img.complete && img.naturalWidth && img.currentSrc.includes('/'+slug+'-'))''',arg=slug)
   p.click('[data-shift="1"]');project('uredi')
   assert p.inner_text('#current-project')=='Уреди за дома'
   p.evaluate('''()=>{const next=document.querySelector('[data-shift="1"]');next.click();next.click()}''')
   project('den-i-nosht')
   p.click('[data-shift="1"]');project('terasata')
   p.click('.scroll-shot');assert p.locator('.laptop.desktop-view').count()
   for pack,price in [('start',99),('business',199),('catalog',299)]:
    p.goto(root+'konfigurator/?paket='+pack)
    assert p.inner_text('#cfg-total').startswith(str(price)+',00')
    p.check('[name=extra][value=lang]');p.select_option('#config-support','9.9')
    assert p.inner_text('#cfg-total').startswith(str(price+15)+',00')
    assert (str(price+133)+',80') in p.inner_text('#year-estimate')
    assert not p.locator('#mock,#opt-domain,#opt-hosting').count()
    p.locator('#preferences summary').click()
    p.fill('#preferred-color','Циан #00FFFF')
    assert 'Циан #00FFFF' in p.inner_text('#year-estimate')
    last=p.inner_text('#year-estimate')
    p.click('#cfg-request');assert last==p.inner_text('#year-estimate')
   p.goto(root+'konfigurator/?paket=business')
   p.click('#package-advisor summary')
   p.select_option('#sector','magazini')
   p.select_option('#goal','orders')
   assert p.is_visible('#shop-link') and not p.is_visible('#apply-plan')
   p.select_option('#sector','saloni')
   assert p.input_value('#goal')=='booking' and '124' in p.inner_text('#advice')
   p.click('#apply-plan')
   assert p.inner_text('#quick-price').startswith('124,00')
   p.click('#preferences summary')
   p.select_option('#visual-style','classic')
   p.reload()
   assert 'Класически' in p.inner_text('#year-estimate')
   with p.expect_download() as downloaded:
    p.click('#download-estimate')
   assert downloaded.value.path().read_bytes().startswith(b'%PDF-')
   p.click('#cfg-request')
   assert 'Салони за красота' in p.inner_text('.context')
   assert 'Класически' in p.inner_text('#year-estimate')
   p.goto(root+'pomoshnik/');p.select_option('#sector','saloni')
   assert '124' in p.inner_text('#recommendation')
   p.goto(root+'kontakti/?service=logo');p.fill('#message','Лого')
   p.goto(root+'kontakti/?vid=demo');assert not p.is_visible('#chosen') and not p.is_visible('#support') and not p.input_value('#message')
   p.fill('#name','Test');p.fill('#email','test@example.invalid');p.fill('#message','Demo')
   p.set_input_files('#uploads','assets/favicon-32.png');p.check('#confirm')
   p.click('#request button[type=submit]');p.wait_for_function('document.querySelector("#delivery").innerText.includes("потвърждение")')
   p.click('#request button[type=submit]');p.wait_for_url('**/polucheno/**')
   assert submissions[0]['token']==submissions[1]['token'] and submissions[0]['id']==submissions[1]['id'] and len(submissions[0]['files'])==1
   assert submissions[0]['kind']=='demo' and submissions[0]['package']=='other'
   with p.expect_download(timeout=4000) as receipt:
    p.get_by_text('Изтегли потвърждение',exact=True).click()
   assert submissions[1]['token'] in Path(receipt.value.path()).read_text()
   p.goto(root+'404.html');assert p.locator('h1').count()==1
  if width==390:
   p.goto(root+'zapitvane/')
   assert not p.locator('#chosen option[value=support]').count()
   for service,title in [('logo','Запитване за лого'),('shop','Оферта за онлайн магазин'),('support','Поддръжка на сайт'),('redesign','Редизайн на сайт')]:
    p.goto(root+'zapitvane/?service='+service)
    assert p.inner_text('h1')==title and 'Изберете пакет' not in p.inner_text('#request-intro')
    assert not p.is_visible('#chosen')
   p.goto(root+'konfigurator/?paket=business')
   p.click('#cfg-request')
   p.wait_for_selector('#request[data-ready="true"]')
   for field,value in [('name','Fixture'),('email','fixture@example.invalid'),('tel','123'),('subject','Test'),('message','Draft')]:p.fill('#'+field,value)
   p.click('#request-config-edit')
   p.wait_for_url('**/konfigurator/**')
   p.check('[name=extra][value=lang]')
   p.click('#cfg-request')
   p.wait_for_selector('#request[data-ready="true"]')
   assert [p.input_value('#'+field) for field in ('name','email','tel','subject','message')]==['Fixture','fixture@example.invalid','123','Test','Draft']
   assert '214,00' in p.inner_text('#request-config-total')
   p.click('#clear-draft')
   p.reload()
   assert not p.input_value('#message')
   print('Service selection and configuration drafts OK')
  p.close()
 p=b.new_page(viewport={'width':390,'height':844})
 p.on('pageerror',lambda e: errors.append(str(e)))
 def sample(route):
  action=route.request.post_data_json['action']
  if action=='signal':return route.fulfill(json={'available':False})
  if action=='overview':return route.fulfill(json={'threads':[]})
  if action=='thread':return route.fulfill(json={'rows':[],'more':False,'active':True})
  assert action=='list'
  route.fulfill(json=dict(user={'role':'admin','id':'11111111-1111-4111-8111-111111111111'},rows=[dict(id='abc12345',kind='offer',title='Тест',body='Примерен текст за проверка. '*110,meta={},updated_at='2026-12-14',created_at='2026-12-14',amount=99)],inbox=[],clients=[],history=[],files=[],daily=[]))
 p.route('**/*.supabase.co/**',sample)
 p.goto(root+'admin/')
 p.fill('#code','local-fixture')
 p.click('#login button')
 p.wait_for_selector('#desk-period')
 assert p.locator('#tabs button').count()==14 and p.locator('.metric').count()==4
 p.select_option('#desk-period','30')
 assert p.locator('.column').count()==30
 p.click('.metric[data-id=leads]')
 assert p.locator('.stages [data-id=new]').get_attribute('aria-pressed')=='true'
 assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
 p.click('[data-id=stats]')
 assert 'Седмични отчети' in p.inner_text('#view')
 p.click('[data-id=docs]')
 with p.expect_download(timeout=6000) as export:
  p.click('[data-do=pdf]')
 content=Path(export.value.path()).read_bytes()
 assert content.startswith(b'%PDF-') and content.count(b'/Type /Page ')>=2 and content.endswith(b'%%EOF')
 p.click('[data-id=archive]')
 p.click('[data-do=backup]')
 for key in ['pass','repeat']:p.fill('[name='+key+']','fixture-only-pass')
 with p.expect_download(timeout=8000) as backup:
  p.click('#edit button:not([type])')
 encrypted=Path(backup.value.path()).read_bytes()
 assert b'abc12345' not in encrypted
 p.click('[data-do=import]')
 p.set_input_files('[name=copy]',{'name':'fixture.slbak','mimeType':'application/octet-stream','buffer':encrypted})
 p.fill('[name=pass]','fixture-only-pass')
 p.click('#edit button:not([type])')
 assert 'Тест' in p.inner_text('[name=index]')
 print('Encrypted snapshot round trip OK')
 print('Admin dashboard and multipage PDF OK')
 p.close()
 b.close()
server.shutdown()
assert not errors,errors
print('Checks passed')
