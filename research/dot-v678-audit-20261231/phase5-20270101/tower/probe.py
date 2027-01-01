"""Run against Stage2's native_synth compiled with pinned OpenBW; stdout JSON only."""
import sys,json,csv,io,os,pathlib,hashlib,zipfile,subprocess,tempfile,collections
H=lambda b:hashlib.sha256(b).hexdigest()
Z=zipfile.ZipFile(sys.argv[1]);exe=os.path.abspath(sys.argv[2])
assert H(Z.read('stage2/native_synth.cpp'))==sys.argv[3] if len(sys.argv)>3 else True
prev=json.loads(Z.read('stage2/out/alias-cases.json'))
modes={'control3':3,'n1':1,'n4':4,'n15':15,'n16':16,'n17':17,'n17rev':17,'low16high1':17}
def units(n,mode,t):
 out=[]
 for j in range(n):
  row=prev[0]['ops'][3][:]
  row[:5]=[t,0,3+j,5 if mode=='low16high1' and j<16 else 4,1644]
  row[5]=1536
  out.append(row)
 return list(reversed(out)) if mode in ('n17rev','low16high1') else out
metadata={};lines=[]
def add(tag,seed,limit,ops):
 i=len(metadata)+1;metadata[i]=tag
 lines.append(' '.join(map(str,[i,9,0,1,0,224,limit,seed,150,128,1,len(ops)])))
 lines.extend(' '.join(map(str,op+[0]*(16-len(op)))) for op in ops)
for k in range(16):
 for mode,n in modes.items():
  c=prev[k];ops=c['ops'] if mode=='control3' else c['ops'][:3]+units(n,mode,121)
  add([mode,k],c['seed'],149,ops)
for main in range(16):
 for proc in range(8):
  a=prev[0]['ops'][0][:];a[9:11]=[main,proc]
  us=units(17,'n17',0)
  add(['cold',main,proc],17,28,[a]+us+[[11,2,u[2],1] for u in us])
def parse(fname):return list(csv.DictReader(open(fname)))
def uids(s):return [int(el.split(':')[0]) for el in s.split('|') if el]
with tempfile.TemporaryDirectory() as t:
 p=pathlib.Path(t);(p/'in').write_text('\n'.join(lines)+'\n')
 subprocess.run([exe,str(p/'in'),str(p/'frames'),str(p/'cand'),str(p/'rng'),'6','0','0','1',str(p/'births')],check=True)
 files={f:H((p/f).read_bytes()) for f in ('in','frames','cand','rng','births')}
 data={key:collections.defaultdict(list) for key in ['frames','cand','rng','births']}
 for name,groups in data.items():
  for row in parse(p/name):groups[int(row['case'])].append(row)
 prior=collections.defaultdict(list)
 for r in csv.DictReader(io.StringIO(Z.read('stage2/out/alias-births.csv').decode())):prior[int(r['case'])].append((int(r['frame']),int(r['target'])))
 res=[];cold=[];warmPrefixes=set()
 for i,(mode,*parts) in metadata.items():
  boundary=0 if mode=='cold' else 120
  fs=data['frames'][i];bs=[(int(r['frame']),int(r['target'])) for r in data['births'][i]];pre=tuple(b for b in bs if b[0]<=boundary);post=[b for b in bs if b[0]>boundary]
  if boundary:
   k=parts[0];assert pre==tuple(b for b in prior[k+1] if b[0]<=120);warmPrefixes.add(pre)
   if mode=='control3':assert bs==[b for b in prior[k+1] if b[0]<=149]
  guards=[r for r in fs if int(r['frame'])>boundary and r['guard']=='1' and int(r['lock'])]
  first=guards[0] if guards else None
  if not first:assert mode=='cold' and not post;cold.append([*parts,None,None,None]);continue
  fr=first['frame'];target=int(first['lock'])
  ca=next(r for r in data['cand'][i] if r['frame']==fr)
  logs=[r for r in data['rng'][i] if r['frame']==fr and r['source']=='19']
  buckets=[uids(ca['bucket'+str(j)]) for j in range(6)]
  bucket=next(x for x in buckets if x)
  roll=int(logs[0]['roll']) if logs else None
  assert (roll is None)==(len(bucket)==1)
  assert bucket[(roll or 0)%len(bucket)]==target
  if mode!='control3':
   oks=[int(el.split(':')[0]) for el in ca['walked'].split('|') if el.endswith(':ok')]
   if mode=='low16high1':assert oks.index(19)==16 and sorted((len(x) for x in buckets if x))==[1,16] and target==19 and roll is None
   else:assert bucket==oks[:16] and len(bucket)==min(len(oks),16)
  if mode=='cold':
   permits=[int(r['frame']) for r in fs if r['accepted']=='1'];cold.append([*parts,int(fr),permits[0] if permits else None,post[0] if post else None]);continue
  assert len(post)==1 and post[0][1]==target
  res.append(dict(mode=mode,k=k,frame=int(fr),bucket=bucket,roll=roll,target=target,birth=post[0],ordinary=int(ca['ordinaryPick'])))
 assert len(warmPrefixes)==1
 def count(it):return dict(sorted(collections.Counter(it).items()))
 summary={}
 for mode in modes:
  rr=[r for r in res if r['mode']==mode];summary[mode]={'locks':count(r['target'] for r in rr),'slots':count(r['bucket'].index(r['target']) for r in rr),'draws':sum(r['roll'] is not None for r in rr)}
 def pairs(a,b):return list(zip([r for r in res if r['mode']==a],[r for r in res if r['mode']==b]))
 def diff(a,b,which):return sum(u[which]!=v[which] for u,v in pairs(a,b))
 summary['pairs']={a+'_'+b:{f:diff(a,b,f) for f in ['bucket','roll','target','birth']} for a,b in [('n16','n17'),('n17','n17rev')]}
 summary['cold']={'cases':len(cold),'everLocked':sum(x[2]!=None for x in cold),'everPermitted':sum(x[3]!=None for x in cold),'everBorn':sum(x[4]!=None for x in cold),'birthFrames':count(x[4][0] for x in cold if x[4]),'distinctTargets':sorted({x[4][1] for x in cold if x[4]})}
 print(json.dumps(dict(stage2Harness=H(Z.read('stage2/native_synth.cpp')),rawDigests=files,knownWarmup=list(warmPrefixes)[0],summary=summary,warm=res,coldColumns=['main','proc','firstLockFrame','firstPermitFrame','firstBirthFrameAndTarget'],cold=cold),sort_keys=True,separators=(',',':')))
