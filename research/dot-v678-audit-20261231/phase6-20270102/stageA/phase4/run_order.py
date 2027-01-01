from pathlib import Path
import subprocess,sys
labels=sys.argv[1:] or ['1500','1201','929','325'];N=4
# Original fixed per-fixture sequence (sensitivity only); independent fresh process and warmup.
# Actual row rotates WITH fixture, not independently: see run_williams.py for corrected counterbalance.
orders=[['A','B','C','D'],['D','C','B','A'],['B','A','D','C'],['C','D','A','B']]
models={'A':'current','B':'phase4/witness','C':'phase4/cols','D':'current'}
for j in range(N):
 for k in range(len(labels)):
  label=labels[(j+k)%len(labels)]
  for arm in orders[(j+k)%4]:
   script=['taskset','-c','5','./runtime/node_modules/node/bin/node','--experimental-detect-module','phase4/probe.mjs',models[arm],label,'pair',str(100*j+ord(arm)-65),'120']
   out=Path('phase4/receipts')/(label+'-'+models[arm].replace('/','_')+'-pair-'+str(100*j+ord(arm)-65)+'.json')
   if not out.exists():subprocess.run(script,check=True,stdout=subprocess.DEVNULL)
   print(j,label,arm,flush=True)
