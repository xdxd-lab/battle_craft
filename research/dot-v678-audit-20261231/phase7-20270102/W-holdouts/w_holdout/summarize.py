from pathlib import Path
from collections import Counter
from statistics import median,mean
import json,csv,sys
P=Path(__file__).resolve().parent;R=P/'receipts';read=lambda p:json.loads(p.read_text());selected=read(R/'selected.json');plans=read(R/'bench-plan.json');log=[json.loads(l)for l in (R/'bench-order.jsonl').read_text().splitlines()];keys=('cpuMsPer','wallMsPer','p50Ms','p95Ms','over33','gcCount','gcPauseMs');labels=[x['name']for x in selected['chosen']]
pairs=[];raw={name:[]for name in labels}
for name in labels:
 strict=read(R/f'strict-{name}.json');assert strict['steps']>0
 for entry in [p for p in plans if p['name']==name]:
  rep=entry['rep'];xs=[r for r in log if r['name']==name and r['rep']==rep];raw[name].extend(xs)
  if len(xs)<3:continue
  assert len(xs)==3 and [x['arm']for x in xs]==entry['order'] and [x['position']for x in xs]==[0,1,2]
  d={x['arm']:read(R/x['file'])for x in xs}
  assert len({(q['steps'],q['events'],q['stateSHA'],q['digest'],q['start'],q['end'],q['endLive'])for q in d.values()})==1
  assert d['A']['stateSHA']==strict['rows'][d['A']['steps']-1]['stateSHA']
  for k in keys:
   a=d['A'][k];w=d['W'][k];b=d['D'][k];ctrl=(a+b)/2
   pairs.append(dict(name=name,rep=rep,metric=k,A=a,W=w,D=b,control=ctrl,savingPct=100*(1-w/ctrl)if ctrl else None,AA_absPct=100*abs(a-b)/ctrl if ctrl else None,stealA=d['A']['cpu5StealPct'],stealW=d['W']['cpu5StealPct'],stealD=d['D']['cpu5StealPct']))
summary=[];slow=[];timing=[]
def save(fn,z):
 if z:
  with (R/fn).open('w')as f:
   wr=csv.DictWriter(f,fieldnames=list(z[0]));wr.writeheader();wr.writerows(z)
def pick(n,k):return next(x for x in summary if x['name']==n and x['metric']==k)
for l in labels:
 for k in keys:
  entries=[x for x in pairs if x['name']==l and x['metric']==k];valid=[x for x in entries if x['savingPct']is not None]
  if valid:
   zs=[x['savingPct']for x in valid];summary.append(dict(name=l,metric=k,n=len(valid),control=median(x['control']for x in valid),W=median(x['W']for x in valid),medianSaving_pct=median(zs),wins=sum(x>0 for x in zs),min=min(zs),max=max(zs),noiseAA_median_pct=median(x['AA_absPct']for x in valid)))
 for s,name in [(('A','D'),'A+D'),(('W',),'W')]:
  d=[read(R/x['file'])for x in raw[l] if x['arm']in s]
  if not d:continue
  steps=sum(x['steps']for x in d);bad=sum(x['over33']for x in d);steal=[x['cpu5StealPct']for x in d]
  slow.append(dict(name=l,arm=name,steps=steps,runs=len(d),overBudget=bad,ratePct=100*bad/steps,stealMin=min(steal),stealMedian=median(steal),stealMax=max(steal),gcMedian=median(x['gcCount']for x in d),gcPauseMedianMs=median(x['gcPauseMs']for x in d),involuntaryMedian=median(x['involuntaryContextSwitches']for x in d)))
 # Record timing shape in each complete block before changing inference; no first warm drop in primary.
 for row in [x for x in pairs if x['name']==l and x['metric']=='cpuMsPer']:
  timing.append(dict(name=l,rep=row['rep'],A=row['A'],W=row['W'],D=row['D'],deltaWStealPP=row['stealW']-(row['stealA']+row['stealD'])/2,AA=row['AA_absPct'],W_gain=row['savingPct']))
save('paired-blocks.csv',pairs);save('paired-summary.csv',summary);save('slow-simulation-steps.csv',slow);save('cpu-per-round.csv',timing)
for l in labels:
 print(l,[{k:round(q[k],1)if isinstance(q[k],float)else q[k]for k in ['metric','n','medianSaving_pct','wins','noiseAA_median_pct']}for q in summary if q['name']==l and q['metric']in ('cpuMsPer','wallMsPer','p95Ms')])
if '--final' not in sys.argv:sys.exit()
assert len(log)==len(labels)*18
for l in labels:
 seq=[tuple(p['order'])for p in plans if p['name']==l];assert len(set(seq))==6
 for pos in range(3):assert set(Counter(x[pos]for x in seq).values())=={2}
 assert set(Counter((a,b)for o in seq for a,b in zip(o,o[1:])).values())=={2}
 assert pick(l,'cpuMsPer')['n']==6
h=[json.loads(x)for x in (R/'historical-W.jsonl').read_text().splitlines()];assert len(h)==57 and all(x['actual']==x['expected']for x in h)
strict=[read(R/f'strict-{l}.json')for l in labels];m=read(R/'density.json')
L=['# W：固定版新高兵量獨立 holdout','正式 v6-79 9e79e3a；原 StageA W，不含 Q/G4。六個順序 × 三臂 A/W/D，新程序獨立、同快照暖機100步，再重設計時120步，CPU5。資料依 protocol、extension 預先選，沒有依 W 效能選seed。','', '|案別|來源|初始兵量、A/B、地/空|起始地面鄰格 p95|','|---|---|---|---:|']
for x,d in zip(selected['chosen'],m):
 L.append(f"|{x['name']}|{x['scope']}|{x['live']}、{x['teams']['A']}/{x['teams']['B']}、{d['ground']}/{d['air']}|{d['neighbors3x3ExcludingSelf']['p95']}|")
L+=['','### 自然擴選為何未入樣','原先三個四AI種子（20270102/03/04）22,000步的峰值697/600/752；第三場在21,898自然終局。依事前獲准的 extension 單純延前兩場上限至35,000，先核對22k全狀態與事件鏈，再續；最終峰值791/600/752，沒有合格800兵自然局。合計91,898個不同seed-步號；補算已核對的44,000步前綴不重複計。原門檻不降低，所以兩場刻意標示合法控制與封存留出。']
prefix=read(R/'legal-prefix-parity.json');assert prefix['stockVerifyRecord']['ok']and prefix['fullStateEventExact']
L+=[f"新合法樣本的6筆shop指令由正式 verifier 接受，未直接寫入金幣或部隊；空局起至 t1994 的正式/W 全狀態與事件另經{prefix['steps']:,}步、{prefix['events']:,}有序事件逐步完全一致。"]
L+=['','### 主要計時','CPU/W wall 節省為各對 W 相對正式兩臂平均之中位；A/A同源差非信賴區間，正數省、負數慢。p95是單步牆鐘而非畫面慢幀。','|案別|原→W CPU ms/步|CPU 節省(勝組)|CPU A/A|wall 節省(勝組)|p95 ms原→W|超33.33ms 步原→W|','|---|---:|---:|---:|---:|---:|---:|']
tag={}
for l in labels:
 a=pick(l,'cpuMsPer');b=pick(l,'wallMsPer');c=pick(l,'p95Ms');d=next(x for x in slow if x['name']==l and x['arm']=='A+D');q=next(x for x in slow if x['name']==l and x['arm']=='W')
 tag[l]=a['wins']>=5 and a['medianSaving_pct']>a['noiseAA_median_pct']
 L.append(f"|{l}|{a['control']:.2f}→{a['W']:.2f}|{a['medianSaving_pct']:+.1f}% ({a['wins']}/6)|{a['noiseAA_median_pct']:.1f}%|{b['medianSaving_pct']:+.1f}% ({b['wins']}/6)|{c['control']:.1f}→{c['W']:.1f}|{d['overBudget']}/{d['steps']} ({d['ratePct']:.1f}%)→{q['overBudget']}/{q['steps']} ({q['ratePct']:.1f}%)|")
L+=['','|案別|六組 CPU 範圍|預先固定判準|初始／尾部／最高兵|','|---|---:|---|---:|']
for r in strict:
 l=r['name'];a=pick(l,'cpuMsPer');L.append(f"|{l}|{a['min']:+.1f}% 到 {a['max']:+.1f}%|{'本場支持' if tag[l] else '未達勝組門檻'}|{r['initialRoster']['total']} / {r['finalRoster']['total']} / {r['peakPopulation']}|")
L+=['','### 正確性與公平性',f"Node同引擎 {sum(x['steps']for x in strict):,} 步、{sum(x['orderedEvents']for x in strict):,} 個有序事件（含{sum(x['transient']for x in strict):,}個暫態）逐步全狀態、鍵序、事件相等；已購守恆、待部署、放棄、唯一ID、每步訂單金額核對，共{sum(x['paidChecks']for x in strict):,}席×臂檢查。歷史golden57/57重新核對。"]
for r in strict:
 remain=sum(x['pending']for x in r['endLedger'].values());forfeit=sum(x['forfeit'] for x in r['endLedger'].values())-sum(x['forfeit']for x in r['startLedger'].values())
 L.append(f"- {r['name']}: {r['steps']}步、{r['orderedEvents']}事件，最終 {r['digest']}，新視窗放棄{forfeit}兵，尾部仍等待{remain}兵；不把尚等待算成消失。")
L+=['','### 原 W 的幾何工作量（不計時的全掃描影子）','每個建議的布林捷徑都真的由完整原搜尋證實，身分查詢不略過。該儀器跑時不能當遊戲效能。','|案別|查詢總數|證實捷徑|少查格|精確相交次數原→W（已含重驗）|','|---|---:|---:|---:|---:|']
for l in labels:
 w=read(R/f'work-{l}.json');assert w['verified']==w['shortcuts'];L.append(f"|{l}|{w['calls']:,}|{w['verified']:,}|{w['cellSavingPct']:.1f}%|{w['stockShapes']:,}→{w['WTotalShapes']:,}（少{w['shapeSavingPct']:.1f}%）|")
L+=['','### 排程','|案別｜臂|主機 steal最小／中位／最大|GC次數中位|','|---|---:|---:|']
for row in slow:L.append(f"|{row['name']} {row['arm']}|{row['stealMin']:.1f}% / {row['stealMedian']:.1f}% / {row['stealMax']:.1f}%|{row['gcMedian']}|")
L+=['','### 主機／外推限制','每輪保留完整步時、CPU5 steal、context switch、GC；主機波動不做數值校正。A/A未達門檻不得稱穩定加速；各場地面比例及局部分布不同。實體 Motorola/Mac 和正式 3D FPS 均未在這輪測到。原 W 的真機比較仍有價值，不與 Q 或任何門檻混合。正式版、公開 Pages 和重播未改。']
(P/'RESULTS.md').write_text('\n'.join(L)+'\n')
