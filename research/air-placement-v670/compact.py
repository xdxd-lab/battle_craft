"""Compress public research fixture rows to source-pixel control vectors."""
import csv,collections,json,hashlib,sys
from pathlib import Path
R=Path(sys.argv[1]).resolve()
ID={55:'mutalisk',21:'wraith',28:'battlecruiser',88:'scout',47:'scourge',44:'guardian',58:'valkyrie',60:'corsair'}
fixtures=[]
for file in [R/'native.csv',R/'holdout/native.csv']:
 gs=collections.defaultdict(list)
 with open(file) as f:
  for r in csv.DictReader(f):
   r={k:(v if k=='group' else int(v)) for k,v in r.items()};gs[tuple(r[k] for k in ['seat','kind','density','seed'])].append(r)
 for key,a in gs.items():
  seat,typ,density,seed=key;cx,cz=a[0]['cx'],a[0]['cy']
  b=[[r['x']-cx,r['y']-cz,*[r[k] for k in ['L','T','R','B']]]for r in a if r['group']=='blocker']
  n=sum(r['group']=='stage' for r in a)
  pos=[[r['x']-cx,r['y']-cz]for r in a if r['group']=='land']
  fixtures.append([seat,ID[typ],density,seed,[cx,cz],n,b,pos])
out={'format':'seat(0-3=N,W,S,E),kind,fixture layout,seed,absolute native center px,requested count,[relative x,z,left,top,right,bottom] blockers,relative placed prefix xy','openbw':'4b046d5f65302b10cb0a745f0fecd37ec85b20a8','mapSha256':'732e54aeae8d47257105a4d735f4fb30be4951b362587c42c19e3bf968de324f','sourceCSV':[hashlib.sha256(p.read_bytes()).hexdigest() for p in [R/'native.csv',R/'holdout/native.csv']],'fixtures':fixtures}
Path(sys.argv[2]).write_text(json.dumps(out,separators=(',',':'))+'\n')
