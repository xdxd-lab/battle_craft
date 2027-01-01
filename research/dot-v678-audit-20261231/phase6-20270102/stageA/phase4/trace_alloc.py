import subprocess,re,gzip,json
from pathlib import Path
for label,fi in [('1500','F79_seed193_natural_26146_live1500'),('1201','v678_mixedLegal1200')]:
 for arm in ['current','phase4/witness','phase4/cols']:
  argv=['taskset','-c','2','./runtime/node_modules/node/bin/node','--experimental-detect-module','--trace-gc-nvp','--expose-gc','phase4/trace_alloc.mjs',arm,fi]
  text=subprocess.run(argv,check=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True).stdout
  raw=text.split('BC_ALLOC_BEGIN\n')[1].split('BC_ALLOC_END ')[0];sub=raw.split('BC_ALLOC_DONE\n')[0]
  reportRaw=lambda tx:[int(q) for q in re.findall(r'(?:^| )allocated=(\d+)(?: |$)',tx)]
  nums=reportRaw(raw);end=text.split('BC_ALLOC_END ')[1].splitlines()[0];bad=[x for x in nums if x>1000000000]
  row={'label':label,'arm':arm,'steps':120,'v8ReportedAlloc':sum(nums) if nums and not bad else None,'GCsInside':len(reportRaw(sub)),'totalSamplesWithFinalGC':len(nums),'unusableSamples':bad,'end':end}
  pre='phase4/receipts/GC-'+arm.replace('/','_')+'-'+label
  Path(pre+'.json').write_text(json.dumps(row)+'\n');gzip.open(pre+'.log.gz','wt').write(raw)
  print(row,flush=True)
