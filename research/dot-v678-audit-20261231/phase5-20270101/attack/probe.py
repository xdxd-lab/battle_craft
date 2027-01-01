#!/usr/bin/env python3
"""Paired reanalysis of archived BattleCraft/OpenBW measurements, read-only. Inputs: core.zip volume.zip"""
import sys,zipfile,csv,gzip,io,json,collections as C, hashlib
z,v=map(zipfile.ZipFile,sys.argv[1:3]); h=lambda b:hashlib.sha256(b).hexdigest()
read=lambda b:[{k:int(x) for k,x in r.items()} for r in csv.DictReader(io.StringIO(b.decode()))]
world=z.read('report/rng-remote-worlds.csv')
R=read(world); assert len(R)==512 and len({r['id'] for r in R})==128
assert all(r['changedDamage'] and r['identicalLocalBeforeDifferentCD']>0 for r in R)
lag=lambda r:r['firstFocalHPDiff']-r['identicalLocalBeforeDifferentCD']
def hist(ns):return dict(sorted(C.Counter(ns).items()))
remote={}
for label,rows in [('all',R),('static',[r for r in R if not r['escape']]),('shift',[r for r in R if r['escape']])]:
 remote[label]=dict(n=len(rows),hitCountDelta=hist(r['peerFocalHits']-r['baseFocalHits'] for r in rows),framesFromFirstLocalMatchedDifferentCDToDamage=hist(lag(r) for r in rows))
file=next(n for n in v.namelist() if n.endswith('raw/full-interrupt.csv.gz')); b=v.read(file)
interruptHash=h(b);rows=read(gzip.decompress(b))
stock=v.read(next(n for n in v.namelist() if n.endswith('raw/stock-full-interrupt.csv.gz')))
stockrows=read(gzip.decompress(stock));assert len(rows)==len(stockrows)
for r,s in zip(rows,stockrows):
 assert all(r[k]==s[k] for k in r.keys()-{'permit','permitT','opcode','opcodeT','acq','reacq','handler'})
key='rephase initialGap altGap altDir actorSlot targetSlot seed axis lag tail nobrk initialHP preRoll disp'.split()
G=C.defaultdict(lambda:C.defaultdict(list))
for r in rows:G[tuple(r[k] for k in key)][r['scenario']].append(r)
assert len(G)==256 and len(rows)==14336
names=['noNewOrder','immediateAttackOther','immediateMove','immediateStop','immediateAttackSame','immediateAttackMove','queueAttackOther','queueMove']
cols=('x','y','ax','ay','bx','by','target','cd','permit','permitT','opcode','opcodeT','dmgA','dmgB','hpA','hpB','order','timer','main','goalX','goalY','heading','rng')
event=('permit','permitT','opcode','opcodeT','dmgA','dmgB')
def eq(p,q,cols):return all(p[c]==q[c] for c in cols)
def first(a,b,cols):return next((p['t'] for p,q in zip(a,b) if not eq(p,q,cols)),0)
N=C.defaultdict(C.Counter)
for ky,gg in sorted(G.items()):
 assert set(gg)==set(range(8,16)); ref=gg[8]
 for op,w in gg.items():
  assert [p['t'] for p in w]==list(range(1,8)) and eq(ref[0],w[0],cols)
  assert w[0]['permit']==1 and not w[0]['opcode']
  # The raw F2 pre-order target may already reflect the submitted command. Compare F1 and post-F2 separately.
  n=N[names[op-8],w[0]['nobrk']]; n['pairs']+=1
  n['F2NoHit']+=int(not(w[1]['dmgA'] or w[1]['dmgB']))
  n['F2CDSameAsNoOrder']+=w[1]['cd']==ref[1]['cd']
  n['F2RngSameAsNoOrder']+=w[1]['rng']==ref[1]['rng']
  n['F2ActiveTargetSameAsNoOrder']+=w[1]['target']==ref[1]['target']
  n['F2SameHitAndTarget']+=eq(w[1],ref[1],('dmgA','dmgB'))
  n['all7SameDamageTrace']+=first(ref,w,('dmgA','dmgB'))==0
  n['all7SameObservedState']+=first(ref,w,cols)==0
  n['all7SameRngTrace']+=first(ref,w,('rng',))==0
  n['all7SameAttackTrace']+=first(ref,w,event)==0
  n['all7SameDamageDifferentObservedState']+=first(ref,w,('dmgA','dmgB'))==0 and first(ref,w,cols)!=0
  n['F7DamageSumSame']+=ref[-1]['hpA']+ref[-1]['hpB']==w[-1]['hpA']+w[-1]['hpB']
  n['F2SameHitButF3to7DamageDiff']+=eq(w[1],ref[1],('dmgA','dmgB')) and first(ref,w,('dmgA','dmgB'))>2
# Single-factor animation-flag toggle; keep exact command mode, intent, fixture seed,
# all 23 selected F1 state/event fields and available F2 pre-scheduler fields fixed.
paired=C.defaultdict(C.Counter); witness={}
for ky,gg in sorted(G.items()):
 if ky[key.index('nobrk')]:continue
 locked=list(ky);locked[key.index('nobrk')]=1
 for op,w in gg.items():
  b=G[tuple(locked)][op]; a=paired[names[op-8]]
  a['pairs']+=1
  pre=('preX','preY','targetPre','cd0','gapPre')
  visible=eq(w[0],b[0],cols) and eq(w[1],b[1],pre)
  a['preComparable']+=visible
  differ=not eq(w[1],b[1],('dmgA','dmgB'))
  a['sameObservedPreDifferentDamage']+=visible and differ
  if visible and differ and op in (12,13) and names[op-8] not in witness:
   get=lambda r,ks:{k:r[k] for k in ks}
   witness[names[op-8]]=dict(ids=[w[0]['id'],b[0]['id']],setup=dict(zip(key,ky)),f1=get(w[0],('t','rng','target','cd','permit','permitT','order')),f2pre=get(w[1],pre),f2free=get(w[1],('rng','order','target','cd','opcode','dmgA','dmgB')),f2locked=get(b[1],('rng','order','target','cd','opcode','dmgA','dmgB')))
print(json.dumps({'inputs':{'worldCSV':h(world),'interruptGzip':interruptHash,'stockGzip':h(stock)},'protocol':'archived native full update_units controls, paired on all 14 fixture parameters; 7-frame window; RNG value observed only; no assumption about future queue','rows':len(rows),'animationFlagPairs':paired,'witness':witness,'fixtures':len(G),'remote':remote,'command':{f'{k}|nobrk{b}':dict(sorted(n.items())) for (k,b),n in sorted(N.items())}},ensure_ascii=False,sort_keys=True,indent=2))
