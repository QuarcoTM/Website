"""Static checks for canonical URLs, crawlable sitemap and metadata; no network."""
from pathlib import Path
from html.parser import HTMLParser
import xml.etree.ElementTree as ET
import json
root=Path(__file__).resolve().parents[1]
base="https://quarcotm.github.io/Website/"
ns={"s":"http://www.sitemaps.org/schemas/sitemap/0.9"}
class Head(HTMLParser):
 def __init__(self):
  super().__init__(convert_charrefs=True); self.meta={};self.canon=[];self.title='';self.in_title=False;self.ld=[];self.ld_on=False;self.h1=0;self.missing_alt=0
 def handle_starttag(self,t,attrs):
  a=dict(attrs)
  if t=="title": self.in_title=True
  if t=="meta" and (a.get("name") or a.get("property")):self.meta[a.get("name") or a.get("property")]=a.get("content","")
  if t=="link" and a.get("rel")=="canonical":self.canon.append(a.get("href"))
  if t=="script" and a.get("type")=="application/ld+json":self.ld.append("");self.ld_on=True
  if t=="h1":self.h1+=1
  if t=="img" and "alt" not in a:self.missing_alt+=1
 def handle_endtag(self,t):
  if t=="title":self.in_title=False
  if t=="script":self.ld_on=False
 def handle_data(self,d):
  if self.in_title:self.title+=d
  if self.ld_on:self.ld[-1]+=d
urls=[u.text for u in ET.parse(root/"sitemap.xml").findall("s:url/s:loc",ns)]
assert len(urls)==len(set(urls)) and urls
titles=set()
for url in urls:
 assert url.startswith(base) and url.endswith("/"),url
 path=root/url[len(base):]/"index.html"
 assert path.is_file(),path
 h=Head();h.feed(path.read_text(encoding="utf-8"))
 assert h.title.strip() and h.meta.get("description"),path
 assert h.title not in titles,("duplicate title",path);titles.add(h.title)
 assert h.canon==[url],("canonical",path,h.canon)
 assert "noindex" not in h.meta.get("robots",""),path
 assert h.meta.get("og:url")==url,path
 assert h.meta.get("og:title") and h.meta.get("og:image"),path
 assert h.h1==1 and h.missing_alt==0,("headings/alt",path,h.h1,h.missing_alt)
 for ld in h.ld:json.loads(ld)
for p in ("admin","profil","status","polucheno","dostap"):
 h=Head();h.feed((root/p/"index.html").read_text(encoding="utf-8"))
 assert "noindex" in h.meta.get("robots",""),p
 assert base+p+"/" not in urls,p
print(f"SEO metadata and sitemap: {len(urls)} public pages; 5 private/utility pages excluded")
