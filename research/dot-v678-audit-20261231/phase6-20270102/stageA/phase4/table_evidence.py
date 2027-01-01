from pathlib import Path
from collections import Counter
import csv,json
r=Path(__file__).resolve().parent/'receipts'
def read(n):return json.loads((r/n).read_text())
def write(n,rows):
 with (r/n).open('w')as f:w=csv.DictWriter(f,fieldnames=rows[0]);w.writeheader();w.writerows(rows)
rows=[]
for f in ['929','1201','1500']:
 b=read(f+'-phase4_count-counts-2.json');w=read(f+'-phase4_witnessstats-counts-2.json');s=b['counts'];t=w['counts'];assert b['digest']==w['digest'] and b['events']==w['events'] and s['calls']==t['calls']
 rows.append(dict(initial=b['start'],end=b['finish'],steps=b['steps'],events=b['events'],stateDigest=b['digest'],queries=s['calls'],W_skipGrid=t['hits'],W_skipRate_pct=round(100*t['hits']/s['calls'],4),baseShapeChecks=s['cross'],W_gridShapeChecks=t['gridCrosses'],W_witnessChecks=t['witnessTests'],W_totalShapeChecks=t['gridCrosses']+t['witnessTests'],W_totalShapeSaving_pct=round(100*(1-(t['gridCrosses']+t['witnessTests'])/s['cross']),4)))
write('W-logical-work.csv',rows)
ops=[]
for f in ['1201','1500']:
 p=read(f+'-current-heap-0.heapprofile')['head'];m=Counter();by=Counter();total=0
 def parse(n,parents):
  global total
  cf=n['callFrame'];key=(cf['functionName'] or '(anonymous)',cf['url'].split('/')[-1],cf['lineNumber']+1)
  sz=n['selfSize'];m[key]+=sz;total+=sz
  if key[0]=='next':by[parents[-2:]]+=sz
  for c in n['children']:parse(c,(*parents,key))
 parse(p,())
 for rank,(k,sz) in enumerate(m.most_common(18)):ops.append(dict(initial=f,totalEstimatedBytes=total,rank=rank+1,name=k[0],module=k[1],line=k[2],selfEstimatedBytes=sz,pct=round(100*sz/total,4)))
write('alloc-sampling-top.csv',ops)
