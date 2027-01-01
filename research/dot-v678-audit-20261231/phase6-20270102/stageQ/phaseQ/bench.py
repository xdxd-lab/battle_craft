from pathlib import Path
import itertools,collections,subprocess,json,os
R=Path('phaseQ/receipts');labels=['1500','1201','929','325'];arms=['A','Q','D'];m={'A':'current','Q':'phase4/scratchbox','D':'current'};perms=list(itertools.permutations(arms));plan=[]
for rnd in range(6):
 for k in range(4):
  label=labels[(rnd+k)%4];plan.append(dict(label=label,rep=rnd,order=perms[(rnd+labels.index(label))%6]))
for label in labels:
 seq=[x['order']for x in plan if x['label']==label];assert len(set(seq))==6
 for pos in range(3):assert set(collections.Counter(x[pos]for x in seq).values())=={2}
 ac=collections.Counter((a,b)for q in seq for a,b in zip(q,q[1:]));assert len(ac)==6 and set(ac.values())=={2}
(R/'protocol-order.json').write_text(json.dumps(plan)+'\n')
env=dict(os.environ,BC_RECEIPTS=str(R))
for block in plan:
 for pos,a in enumerate(block['order']):
  label=block['label'];rep=block['rep'];idx=rep*100+arms.index(a);file=label+'-'+m[a].replace('/','_')+'-Q-'+str(idx)+'.json'
  if not(R/file).exists():
   subprocess.run(['taskset','-c','5','./runtime/node_modules/node/bin/node','--experimental-detect-module','phase4/probe.mjs',m[a],label,'Q',str(idx),'120'],env=env,stdout=subprocess.DEVNULL,check=True)
  with (R/'order-log.jsonl').open('a') as fp:fp.write(json.dumps({'label':label,'rep':rep,'pos':pos,'arm':a,'file':file})+'\n')
  print(label,rep,a,flush=True)
