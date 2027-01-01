from pathlib import Path
from collections import Counter
import json, sys, csv
P=Path(__file__).resolve().parent;root=P.parent;R=P/'receipts'
groups=['envelope self','V8 next below envelope','other V8 next below ground solver','other ground-occupancy','remaining simulation / runtime']
def group(p):
 data=json.loads(p.read_text());mass=Counter()
 def walk(n,stack):
  f=n['callFrame'];key=(f['functionName'],f['url'].split('/')[-1]);path=stack+[key];name,mod=key
  if name=='envelope'and mod=='ground-occupancy.mjs':g=groups[0]
  elif name=='next' and ('envelope','ground-occupancy.mjs') in stack:g=groups[1]
  elif name=='next' and any(m=='ground-occupancy.mjs'for f,m in stack):g=groups[2]
  elif mod=='ground-occupancy.mjs':g=groups[3]
  else:g=groups[4]
  mass[g]+=n.get('selfSize',0)
  for c in n.get('children',[]):walk(c,path)
 walk(data['head'],[]);return mass
rows=[]
for label in ['1500','1201']:
 b=group(root/'phase4/receipts'/f'{label}-current-heap-0.heapprofile')
 q=group(R/f'{label}-phase4_scratchbox-heap-0.heapprofile')
 for k in groups:rows.append(dict(label=label,category=k,formalEstimatedBytes=b[k],QEstimatedBytes=q[k],difference=b[k]-q[k]))
 rows.append(dict(label=label,category='TOTAL',formalEstimatedBytes=sum(b.values()),QEstimatedBytes=sum(q.values()),difference=sum(b.values())-sum(q.values())))
with (R/'heap-attribution.csv').open('w')as f:
 w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
for r in rows:print(r)
