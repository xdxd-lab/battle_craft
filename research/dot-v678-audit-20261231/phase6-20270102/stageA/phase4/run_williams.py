from pathlib import Path
import json,collections,subprocess,time
labels=['1500','1201','929','325'];arms=['A','W','C','D'];models={'A':'current','D':'current','W':'phase4/witness','C':'phase4/cols'};orders=[[arms[(r+x)%4]for x in [0,1,3,2]]for r in range(4)]
# Construct per-fixture Latin rows independently of that round's workload traversal.
plan=[]
for rnd in range(4):
 for workload in [labels[(rnd+k)%4]for k in range(4)]:
  i=labels.index(workload);row=orders[(rnd+i)%4]
  plan.append(dict(round=rnd,label=workload,order=row))
for label in labels:
 rows=[r['order']for r in plan if r['label']==label]
 assert all(set(r[pos]for r in rows)==set(arms)for pos in range(4))
 adjacent=collections.Counter((a,b)for r in rows for a,b in zip(r,r[1:]))
 assert len(adjacent)==12 and set(adjacent.values())=={1}
R=Path('phase4/receipts');(R/'williams-plan.json').write_text(json.dumps(plan,indent=1))
t=time.monotonic();old=list(R.glob('*-pair-*.json'))
while len(old)<64:
 if time.monotonic()-t>400:raise RuntimeError('missing fixed stratum receipts before Williams start')
 time.sleep(2);old=list(R.glob('*-pair-*.json'))
for row in plan:
 for pos,a in enumerate(row['order']):
  lab=row['label'];num=row['round']*100+arms.index(a);name=models[a];out=R/(lab+'-'+name.replace('/','_')+'-williams-'+str(num)+'.json')
  if not out.exists():
   cmd=['taskset','-c','5','./runtime/node_modules/node/bin/node','--experimental-detect-module','phase4/probe.mjs',name,lab,'williams',str(num),'120']
   subprocess.run(cmd,stdout=subprocess.DEVNULL,check=True)
  with (R/'williams-run-order.jsonl').open('a')as log:log.write(json.dumps(dict(label=lab,rep=row['round'],arm=a,pos=pos,receipt=out.name))+'\n')
  print(lab,row['round'],a,flush=True)
