import csv,gzip,collections as C,json,sys
from pathlib import Path
known={};a=0
cfg={r['id']:r for r in json.load(open('lab/fixtures.json'))}
for r in csv.DictReader(open('out/launch-ledger.csv')):
 if r['mode']=='0' and r['nf']:known[r['case'],int(r['actor'])]=(int(r['nf']),int(r['nt']))
m={}
with gzip.open('raw/88039.csv.gz','rt') as f:
 for l in f:
  k,ft,e,ui,ta,*a=l.strip().split(',')
  if e=='D' and int(ft)<=cfg[k]['horizon']:m[k,int(ui)]=(int(ft),int(ta))
assert len(known)==2768
same=[(k,i,nf,t,m[k,i][0]) for (k,i),(nf,t) in known.items() if (k,i) in m and m[k,i][1]==t]
matched=C.Counter(wf-f for k,i,f,t,wf in same)
print('matched target',len(same),'offset tally',sorted(matched.items()))
cases={(k,wf,i):(f,t) for k,i,f,t,wf in same if wf-f==-9}
obs=C.defaultdict(dict)
with gzip.open(sys.argv[1],'rt') as f:
 for l in f:
  k,ft,e,ui,ta,rest=l.rstrip().split(',',5)
  if e in ('O','g'):
   key=(k,int(ft),int(ui))
   if key in cases:obs[key][e]=[int(ta),*map(int,rest.split(','))]
stats=C.Counter()
with open('out/after-transfer-early-pulse.csv','w',newline='') as f:
 w=csv.writer(f);w.writerow(['case','web_earlier_frame','actor','actual_native_launch_frame','actual_native_target','source_target_on_earlier_frame','source_gap','source_timer','why'])
 for (k,wf,i),(nf,t) in cases.items():
  o=obs[k,wf,i];q=o.get('O',['','','']);g=o.get('g',['','','','',''])
  why='different native target or none' if o.get('O') and q[0]!=t else 'same target but not in 3px' if o.get('O') and q[1]>3 else 'physically in reach, other state' if o.get('O') else 'no native active attack dispatch at earlier frame'
  stats[why]+=1
  w.writerow([k,wf,i,nf,t,q[0],q[1],g[4],why])
print('post transfer same-target early nine',len(cases),dict(stats))
