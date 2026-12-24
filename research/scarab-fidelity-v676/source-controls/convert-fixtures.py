"""Build the committed compact QA fixtures from our OpenBW control recordings; no game assets included."""
import csv,json,collections,sys,pathlib
raw=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
suites=[]
for suite in ['still','corner','far','real','transit']:
 by=collections.defaultdict(list)
 with open(raw/(suite+'-frames.csv')) as f:
  for r in csv.DictReader(f):by[r['case']].append(r)
 rows=[]
 for case,rr in by.items():
  i=rr[0];g=lambda r,k:int(r[k]);path=[];last=None
  for r in rr:
   pt=(g(r,'txNow'),g(r,'tyNow'))
   if pt!=last:path.append([g(r,'age'),*pt]);last=pt
  arm=next((g(r,'age')for r in rr if r['os']=='6'),-1)
  hit=next((g(r,'age')for r in rr if g(r,'hp')<5000*256),-1)
  rows.append([case,g(i,'target'),g(i,'family'),g(i,'wallX'),g(i,'wallY'),g(i,'x'),g(i,'y'),arm,hit,path])
 suites.append([suite,rows])
p=out/'qa-scarab-direct-native-v676.json';p.write_text(json.dumps({'columns':['case','targetID','wall','wallX','wallY','nativeMuzzleX','nativeMuzzleY','nativeArm','nativeHit','targetTrack'], 'suites':suites},separators=(',',':'))+'\n')
by=collections.defaultdict(list)
with open(raw/'native-building-contact.csv') as f:
 for r in csv.DictReader(f):by[int(r['id'])].append(r)
b=[]
for n,rr in by.items():
 q=rr[0];arm=next((int(r['age'])for r in rr if r['os']=='6'),-1)
 hit=next((int(r['age'])for r in rr if r['primaryHit']=='1'),-1)
 b.append([n,*[int(q[k])for k in ['kind','dx','dy','wall','wx','wy','scarX','scarY','shield']],arm,hit])
(out/'qa-scarab-building-native-v676.json').write_text(json.dumps({'columns':['case','kind','dx','dy','wall','wx','wy','nativeMuzzleX','nativeMuzzleY','nativeShieldFP8','nativeArm','nativeHit'],'cases':b},separators=(',',':'))+'\n')
cols=['case','kind','owner','dir','range','tangent','dx','dy','boxL','boxT','boxR','boxB','gap','finder','nativeHitDelta']
with open(raw/'native-finder-impact.csv') as src,open(out/'qa-scarab-finder-native-v676.csv','w') as dst:
 w=csv.DictWriter(dst,fieldnames=cols,extrasaction='ignore',lineterminator='\n');w.writeheader();w.writerows(csv.DictReader(src))
