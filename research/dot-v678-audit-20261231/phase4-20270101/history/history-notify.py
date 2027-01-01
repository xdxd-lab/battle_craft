"""Re-read archived native callbacks from two preselected H3 seeds. No game or engine mutation."""
import sys,pathlib,zipfile,gzip,io,csv,collections,json,hashlib
Z=zipfile.ZipFile(next(pathlib.Path(sys.argv[1]).glob('03_*.zip')))
rows={};hashes={}
for seed in [509,9533]:
 p=f'raw/h3/finder/joint-native-{seed}-0.csv.gz';raw=Z.read(p);hashes[p]=hashlib.sha256(raw).hexdigest()
 for a in csv.DictReader(io.StringIO(gzip.decompress(raw).decode())):
  v={k:int(x) for k,x in a.items()}
  if v['preset'] or v['arm'] not in (3,4):continue
  key=tuple(v[k] for k in ('seed','tick','observer','kind','role'))
  q=rows.setdefault(key,{});assert v['arm'] not in q;q[v['arm']]=v
res=collections.defaultdict(collections.Counter);examples={};groups=set();captured=0;switches=collections.Counter()
for k,arms in sorted(rows.items()):
 assert set(arms)=={3,4};a,b=arms[3],arms[4];seed,t,obs,kind,role=k
 r=res[str(role)];r['pairs']+=1;groups.add((seed,t))
 memdiff=a['bodyAuto']!=b['bodyAuto'];cmddiff=a['bodyChoice']!=b['bodyChoice'];samediscovery=(a['bodyScan'],a['gunScan'])==(b['bodyScan'],b['gunScan']);r['sameSearchResult']+=samediscovery;r['differentBodyMemory']+=memdiff;r['differentBodyOrder']+=cmddiff;r['bothDifferentSameSearch']+=memdiff and cmddiff and samediscovery
 if memdiff and cmddiff and samediscovery:
  token=str(role)
  if token not in examples:examples[token]=dict(seed=seed,tick=t,observer=obs,kind=kind,AB=[a['bodyAuto'],a['bodyChoice'],a['bodyScan']],BA=[b['bodyAuto'],b['bodyChoice'],b['bodyScan']])
 if kind==17:r['goliathPairs']+=1;r['gunMemoryDiffersFromBody_AB']+=a['gunAuto']!=a['bodyAuto']
 for v in (a,b):
  cap=[seed,t,obs,'post-hit/pre-reacquire',v['arm'],v['bodyAuto'],v['gunAuto']]
  after=json.loads(json.dumps(cap,separators=(',',':')))
  assert tuple(after[-2:])==(v['bodyAuto'],v['gunAuto'])
  captured+=1
print(json.dumps(dict(scope='Archived native paired command observations, preset 0, forward finder; no rerun of OpenBW, not shots, no proof that memory alone determines whole state',seeds=[509,9533],uniqueWindows=len(groups),roleLegend=['direct victim','same seat neighbor','other allied seat'],comparisons=res,preservedMemoryPairs=captured,witness=examples,sourceDigests=hashes),indent=2))