import json, statistics as st
from pathlib import Path
def rd(f):return [json.loads(x) for x in Path(f).read_text().splitlines() if x.startswith('{')] if Path(f).is_file() else []
def med(a):return round(st.median(a),3)
def metric(r,k):return med([x[k] for x in r])
out={}
for v in ['64','61']:
 d={}
 logs=rd(f'timing{v}.log')
 for s in dict.fromkeys(r['scene'] for r in logs if 'scene' in r):
  d[s]={}
  for k in dict.fromkeys(r['k'] for r in logs if r['scene']==s):
   r=[x for x in logs if x['scene']==s and x['k']==k]
   z={'rounds':len(r),'p50':metric(r,'p50'),'p95':metric(r,'p95'),'p50_each':[round(x['p50'],3) for x in r],'p95_each':[round(x['p95'],3) for x in r]}
   stats=[x['stats'] for x in r if x.get('stats')]
   if stats:
    for a in ['packMs','barrierMs','workerMaxMs','commitMs','bytes']:
     z[a+'PerDispatch']=med([x[a]/x['dispatched'] for x in stats if x['dispatched']])
    z['dispatches']=sum(x['dispatched'] for x in stats);z['fallbacks']=sum(x['fellBack'] for x in stats)
   d[s][k]=z
 out[v]={'timing':d,'paced':rd(f'paced{v}.log'),'parity':next((r for r in rd(f'parity{v}.log') if r.get('passed')),None)}
Path('summary.json').write_text(json.dumps(out,indent=2)+'\n')
for v,d in out.items():
 print(f'v6-{v}')
 for s,g in d['timing'].items():
  print(s,' '.join(f"{k}={x['p50']:.2f}/{x['p95']:.2f}" for k,x in g.items()))
 for r in d['paced']:print('paced',r['scene'],r['i'],r['k'],r['heavySteps'],round(r['peakDebt'],1))
 print('parity:',d['parity'])
