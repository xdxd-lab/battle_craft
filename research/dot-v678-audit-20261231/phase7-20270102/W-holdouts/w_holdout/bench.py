from pathlib import Path
import subprocess,json,itertools,collections,datetime
R=Path('w_holdout/receipts');cfg=json.loads((R/'selected.json').read_text());chosen=[x['name']for x in cfg['chosen']];arms=('A','W','D');perm=list(itertools.permutations(arms));plan=[]
for r in range(6):
 for i in range(len(chosen)):
  k=(i+r)%len(chosen);name=chosen[k];order=perm[(r+k)%6];plan.append(dict(name=name,rep=r,order=order))
for name in chosen:
 orders=[x['order']for x in plan if x['name']==name]
 assert len(set(orders))==6
 for p in range(3):assert set(collections.Counter(x[p]for x in orders).values())=={2}
 assert set(collections.Counter((a,b)for order in orders for a,b in zip(order,order[1:])).values())=={2}
(R/'bench-plan.json').write_text(json.dumps(plan,indent=1)+'\n');log=R/'bench-order.jsonl';assert not log.exists()
for d in plan:
 for pos,arm in enumerate(d['order']):
  file='bench-'+d['name']+'-'+str(d['rep'])+'-'+arm+'.json'
  assert not(R/file).exists()
  start=datetime.datetime.now(datetime.timezone.utc).isoformat()
  subprocess.run(['taskset','-c','5','./runtime/node_modules/node/bin/node','--experimental-detect-module','w_holdout/bench.mjs',d['name'],arm,str(d['rep']),str(pos)],check=True)
  with log.open('a')as f:f.write(json.dumps(dict(**d,arm=arm,position=pos,file=file,startUTC=start,endUTC=datetime.datetime.now(datetime.timezone.utc).isoformat()))+'\n')
