import json,sys
from pathlib import Path
folder=Path(sys.argv[1])
for path in sorted(folder.glob("*.json")):
 if path.name=="axe.json":continue
 report=json.loads(path.read_text())
 if report.get("runtimeError"):raise RuntimeError(report["runtimeError"])
 cats=report["categories"];a=report["audits"]
 print(path.stem, {k:round(v["score"]*100) if v.get("score") is not None else None for k,v in cats.items()})
 print("LCP, CLS, TBT (lab):",*[a[k]["displayValue"] for k in ("largest-contentful-paint","cumulative-layout-shift","total-blocking-time")])

 for key in ('layout-shifts','cls-culprits-insight'):
  if key in a and a[key].get('details'):
   print(key,json.dumps(a[key]['details'],ensure_ascii=False)[:1800])
