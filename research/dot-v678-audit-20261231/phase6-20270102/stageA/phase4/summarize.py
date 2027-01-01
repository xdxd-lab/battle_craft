from pathlib import Path
import json,statistics as st,csv,sys,math
from collections import defaultdict
R=Path(__file__).resolve().parent/'receipts';glob=lambda q:sorted(R.glob(q))
tag='williams' if '--williams' in sys.argv else 'pair';stem='williams' if tag=='williams' else 'fixed'
data=defaultdict(dict)
for f in glob('*-'+tag+'-*.json'):
 d=json.loads(f.read_text());r=d['round'];data[(d['label'],r//100)][r%100]=d
for (label,r),arms in sorted(data.items()):
 if len(arms)!=4:continue
 assert len({(x['digest'],x['events'],x['start'],x['finish']) for x in arms.values()})==1,(label,r)
totals=defaultdict(list);rows=[]
for (label,r),a in sorted(data.items()):
 if len(a)!=4:continue
 for metric in ['cpuPer','wallPer','p50','p95','p99','over33']:
  A,W,C,D=[q[metric] for q in [a[0],a[1],a[2],a[3]]];b=(A+D)/2
  note=dict(label=label,block=r,metric=metric,A=A,D=D,meanControl=b,W=W,C=C,aa=100*abs(A-D)/b if b else None,Wgain=100*(b-W)/b if b else None,Cgain=100*(b-C)/b if b else None)
  rows.append(note)
  if b:totals[(label,metric)].append(note)
sysout=[]
def med(xs):return round(st.median(xs),4)
for (label,metric),a in sorted(totals.items()):
 A=[x['meanControl']for x in a];W=[x['W']for x in a];C=[x['C']for x in a];aa=[x['aa']for x in a];w=[x['Wgain']for x in a];c=[x['Cgain']for x in a]
 n=len(w)
 row=dict(label=label,metric=metric,blocks=n,control=med(A),W=med(W),C=med(C),AA_abs_median=med(aa),AA_abs_max=max(aa),Wgain_median=med(w),Wwins=sum(i>0 for i in w),Cgain_median=med(c),Cwins=sum(i>0 for i in c),Wmin=round(min(w),3),Wmax=round(max(w),3),Cmin=round(min(c),3),Cmax=round(max(c),3))
 sysout.append(row)
 if metric in ('cpuPer','p95'):print(row)
if '--save' in sys.argv:
 for fn,content in [(stem+'-blocks.csv',rows),(stem+'-summary.csv',sysout)]:
  if content:
   with (R/fn).open('w')as fp:
    w=csv.DictWriter(fp,fieldnames=list(content[0]));w.writeheader();w.writerows(content)
