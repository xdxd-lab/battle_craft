import re,subprocess,gzip,json,os
from pathlib import Path
R=Path('phaseQ/receipts');fs={'1500':'F79_seed193_natural_26146_live1500','1201':'v678_mixedLegal1200','929':'v678_legal900','1169':'v678_natural97late25000','325':'holdout-seed20270101'};node='./runtime/node_modules/node/bin/node'
for label,file in fs.items():
 for arm in ('baseboxstats','scratchstats'):
  subprocess.run(['taskset','-c','2',node,'--experimental-detect-module','phase4/probe.mjs','phase4/'+arm,label,'logical','0','120'],env=dict(os.environ,BC_RECEIPTS=str(R)),check=True,stdout=subprocess.DEVNULL)
 print('logical',label,flush=True)
for rep in range(3):
 for i,label in enumerate(('1500','1201','1169','929','325')):
  for arm in (['current','phase4/scratchbox'] if (rep+i)%2==0 else ['phase4/scratchbox','current']):
   cmd=['taskset','-c','2',node,'--experimental-detect-module','--trace-gc-nvp','--expose-gc','phase4/trace_alloc.mjs',arm,fs[label]];txt=subprocess.run(cmd,check=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True).stdout
   r=txt.split('BC_ALLOC_BEGIN\n')[1].split('BC_ALLOC_END ')[0];sub=r.split('BC_ALLOC_DONE\n')[0];nums=lambda q:[int(x)for x in re.findall(r'(?:^| )allocated=(\d+)(?: |$)',q)];a=nums(r);assert a and not any(x>1000000000 for x in a)
   pre=R/('alloc-'+label+'-'+arm.replace('/','_')+'-'+str(rep));row={'label':label,'arm':arm,'rep':rep,'steps':120,'v8ReportedAlloc':sum(a),'GCsInside':len(nums(sub)),'totalSamplesWithFinalGC':len(a),'end':txt.split('BC_ALLOC_END ')[1].splitlines()[0]}
   pre.with_suffix('.json').write_text(json.dumps(row)+'\n');gzip.open(str(pre)+'.log.gz','wt').write(r);print(label,rep,arm,round(sum(a)/1000000,1),flush=True)
