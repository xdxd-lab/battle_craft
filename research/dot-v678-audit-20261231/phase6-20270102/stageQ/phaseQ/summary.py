from pathlib import Path
from collections import Counter
from statistics import median
import json,csv,statistics,sys,re,gzip
P=Path(__file__).resolve().parent;R=P/'receipts';stage=P.parent/'phase4';read=lambda f:json.loads(Path(f).read_text());rows=lambda f:[json.loads(k)for k in Path(f).read_text().splitlines()if k]
def put(fn,a):
 if a:
  with (R/fn).open('w')as h:
   w=csv.DictWriter(h,fieldnames=list(a[0]));w.writeheader();w.writerows(a)
lb=['325','929','1201','1500','1169'];pairs=[];summary=[];alloc=[];mec=[]
p=read(R/'protocol-order.json');log=rows(R/'order-log.jsonl')
for spec in p:
 group=[x for x in log if x['label']==spec['label'] and x['rep']==spec['rep']]
 if len(group)<3:continue
 assert len(group)==3 and [q['arm']for q in group]==spec['order'] and [q['pos']for q in group]==list(range(3))
 s={q['arm']:read(R/q['file'])for q in group};assert len({(x['digest'],x['events'],x['finish'])for x in s.values()})==1
 for key in ('cpuPer','wallPer','p50','p95','p99','over33'):
  a=s['A'][key];d=s['D'][key];c=s['Q'][key];base=(a+d)/2;gain=100*(1-c/base)if base else None;aa=100*abs(a-d)/base if base else None;pairs.append({'label':spec['label'],'rep':spec['rep'],'metric':key,'A':a,'D':d,'control':base,'Q':c,'gain_pct':gain,'AA_abs_pct':aa})
for label in lb:
 for key in ('cpuPer','wallPer','p50','p95','p99','over33'):
  t=[d for d in pairs if d['label']==label and d['metric']==key and d['gain_pct']is not None]
  if t:summary.append(dict(label=label,metric=key,n=len(t),control=median(x['control']for x in t),Q=median(x['Q']for x in t),medianPairedSaving_pct=median(x['gain_pct']for x in t),wins=sum(x['gain_pct']>0 for x in t),AA_abs_median_pct=median(x['AA_abs_pct']for x in t),minSaving=min(x['gain_pct']for x in t),maxSaving=max(x['gain_pct']for x in t)))
 b0=R/f'{label}-phase4_baseboxstats-logical-0.json';q0=R/f'{label}-phase4_scratchstats-logical-0.json'
 if b0.exists() and q0.exists():
  a,d=read(b0),read(q0);assert (a['digest'],a['events'],a['counts']['requests'])==(d['digest'],d['events'],d['counts']['requests'])
  mec.append(dict(label=label,requests=a['counts']['requests'],baselineConstructions=a['counts']['arrayConstructions'],QConstructions=d['counts']['arrayConstructions'],solvers=d['counts']['solvers'],digest=a['digest']))
 for rep in range(3):
  x=R/f'alloc-{label}-current-{rep}.json';y=R/f'alloc-{label}-phase4_scratchbox-{rep}.json'
  if x.exists() and y.exists():
   a,d=read(x),read(y);assert a['end']==d['end'];B=a['v8ReportedAlloc'];Q=d['v8ReportedAlloc'];alloc.append(dict(label=label,rep=rep,baselineBytes=B,QBytes=Q,allocationSaving_pct=(1-Q/B)*100,baselineGC=a['GCsInside'],QGC=d['GCsInside'],digest=a['end']))
slow=[]
for label in lb[:-1]:
 for armSet,title in [(('A','D'),'A+D'),(('Q',),'Q')]:
  group=[read(R/x['file'])for x in log if x['label']==label and x['arm']in armSet]
  if not group:continue
  n=sum(x['steps']for x in group);bad=sum(x['over33']for x in group)
  slow.append(dict(label=label,arm=title,runs=len(group),simulationSteps=n,wallStepsOverBudget=bad,wallStepsOverBudget_pct=100*bad/n))
put('slow-simulation-steps.csv',slow)
put('paired-blocks.csv',pairs);put('paired-summary.csv',summary);put('alloc-paired.csv',alloc);put('local-constructions.csv',mec)
gcs=[]
for x in alloc:
 for arm,title,cnt in [('current','A',x['baselineGC']),('phase4_scratchbox','Q',x['QGC'])]:
  raw=gzip.open(R/f"alloc-{x['label']}-{arm}-{x['rep']}.log.gz",'rt').read().split('BC_ALLOC_DONE')[0]
  pauses=[float(t)for t in re.findall(r' pause=([0-9.]+) ',raw)]
  assert len(pauses)==cnt
  cats=Counter(re.findall(r' gc=(\w+) ',raw))
  gcs.append(dict(label=x['label'],rep=x['rep'],arm=title,collections=cnt,scavenge=cats['s'],markcompact=cats['mc'],sumPauseMs=round(sum(pauses),2),maxPauseMs=max(pauses,default=0)))
put('gc-observations.csv',gcs)
def m(a,k):return median(x[k]for x in a)
for label in lb:
 a=[x for x in alloc if x['label']==label];q=next((x for x in summary if x['label']==label and x['metric']=='cpuPer'),None);l=next((x for x in mec if x['label']==label),None);print(label,dict(cpuN=q['n'],gain=round(q['medianPairedSaving_pct'],1),wins=q['wins'],AA=round(q['AA_abs_median_pct'],1))if q else None,dict(allocN=len(a),savingPct=round(m(a,'allocationSaving_pct'),1),baseMB=round(m(a,'baselineBytes')/1e6),QMB=round(m(a,'QBytes')/1e6))if a else None,l)
if '--final' not in sys.argv:sys.exit()
assert len(log)==72 and len(alloc)==15 and len(mec)==5
for label in lb[:-1]:
 seq=[x['order']for x in p if x['label']==label]
 assert len({tuple(y)for y in seq})==6
 for pos in range(3):assert set(Counter(x[pos]for x in seq).values())=={2}
 assert set(Counter((a,b)for row in seq for a,b in zip(row,row[1:])).values())=={2}
strict=[d for f in stage.glob('receipts/strict-*-scratchbox.jsonl')for d in rows(f)];assert len(strict)==11
chrome=[read(R/f'chrome-{label}.json')for label in lb];assert all(x['stock']==x['Q']for x in chrome)
e=read(R/'chrome-environment.json');assert not e['errors']
L=['# Q：每次解算器重用掃掠包圍框','正式 v6-79 (9e79e3a) 對局部研究候選 Q。非 W/C 疊加；沒有修改玩法、正式版或重播格式。','', '|起始兵數|包圍框請求|原→新陣列建構|120步配置 MB 原→新|配置少|程序 CPU 少 (勝/6)|A/A 差|p95 ms 原→新|','|---:|---:|---:|---:|---:|---:|---:|---:|']
for label in lb:
 a=[x for x in alloc if x['label']==label];z=next(x for x in mec if x['label']==label);q=next((x for x in summary if x['label']==label and x['metric']=='cpuPer'),None);p95=next((x for x in summary if x['label']==label and x['metric']=='p95'),None)
 vals=(label,format(z['requests'],','),f"{z['baselineConstructions']:,}→{z['QConstructions']:,}",f"{m(a,'baselineBytes')/1e6:.1f}→{m(a,'QBytes')/1e6:.1f}",f"{m(a,'allocationSaving_pct'):.1f}%",f"{q['medianPairedSaving_pct']:.1f}% ({q['wins']}/6)"if q else '未計時',f"{q['AA_abs_median_pct']:.1f}%"if q else '—',f"{p95['control']:.1f}→{p95['Q']:.1f}"if p95 else '—');L.append('|'+ '|'.join(map(str,vals))+'|')
L+=['','配置為 V8 GC trace 的累計量（三次配對中位、十進位 MB），並非峰值或手機記憶體省幅。陣列建構只數此一函式。計時為同主機新程序，72次共8,640步，各局面 A/Q/D 六種順序各一次。CPU 節省取每組比(A+D)/2後的中位；A/A為同源差。p95是模擬步牆鐘，不是畫面慢幀或欠步。','',f"Node 20.18 同引擎逐步 deepStrictEqual 及鍵序 JSON：{len(strict)} 案、{sum(x['steps']for x in strict):,} 步、{sum(x['events']for x in strict):,} 有序事件（含暫態 {sum(x['transient']for x in strict):,}）。Chrome同引擎逐步 Object.is/結構/鍵序與事件：{sum(x['completed']for x in chrome)} 步、{sum(x['events']for x in chrome):,} 事件完全相同。跨 Node/Chrome 的正式版本身已在 {sum(x['firstNode'] is not None for x in chrome)}/5 場出現完全狀態摘要不同，不能認為跨引擎可直接鎖步。",'歷史57組、人工/合成72組佔位 API、1,936逐席已購守恆另有收據。自然1500是25對1475，1201是635對566，不以兵數單獨概括。','', '結論：配置、步時與真機畫面三種主張須分開判斷。這份候選只供研究，手機/Mac真實遊戲與舊新資產快取驗收仍是正式合併之前的獨立門檻。']

L+=['','### 雲端單步超額（非顯示幀）','單一步運算牆鐘超過 33.33 ms 的次數；兩個原版控制各跑六輪，新版跑六輪。主機搶佔及同機負載也計入牆鐘。','|兵數|原版兩組|Q|','|---:|---:|---:|']
for label in lb[:-1]:
 vals=[next(x for x in slow if x['label']==label and x['arm']==k)for k in ['A+D','Q']]
 L.append('|'+label+'|'+'|'.join(f"{d['wallStepsOverBudget']}/{d['simulationSteps']} ({d['wallStepsOverBudget_pct']:.1f}%)"for d in vals)+'|')
L+=['','### 120 步的兵量分布','|起始→結束（範圍）|地面／空中（起始）|A／B 陣營（起始）|','|---:|---:|---:|']
rosters=read(R/'fixture-rosters.json')
for label in lb:
 d=read(R/f'{label}-phase4_baseboxstats-logical-0.json');z=rosters[label];v=[d['start']]+d['live'];assert z['units']==d['start'];L.append(f"|{d['start']}→{d['finish']}（{min(v)}–{max(v)}）|{z['ground']}/{z['air']}|{z['teams']['A']}/{z['teams']['B']}|")
L+=['','### 回收次數','120 步窗內自動 GC 事件（各 3 程序的中位，排除窗末強制回收）。每輪停頓亦另留收據，但共用雲機停頓不能視為手機端慢幀。','|兵數|正式版|Q|','|---:|---:|---:|']
for label in lb:
 vals=[median(x['collections']for x in gcs if x['label']==label and x['arm']==arm)for arm in ['A','Q']];L.append('|'+label+'|'+'|'.join(str(x)for x in vals)+'|')
L+=['','### 實作邊界','Q 只重用函式私下交遞的四數值框，不跨解算器或模擬步；三個呼叫點在下一次取框前均已同步讀完。此判斷限正式遊戲直接呼叫，未替換 terrain.contains 或自訂數值 getter。沒有跳過碰撞，也不寫入重播。']
L+=['','### 判讀','5 個固定局面、15 個配置配對全部下降；各自三次重複的全部數字在 alloc-paired.csv。這確立此工作負載的配置壓力下降，並不確立整體峰值記憶體、畫面 FPS 或電池節省率。A/A 中位差只是環境波動的對照，不是統計信賴區間。CPU 每局僅 6 個配對，請與各組勝數、全距、慢步和真機結果一起看。']

L+=['','### 決定','配置改善成立；不合併。1,201 混編局 CPU 配對中位慢 7.8%，p95 從 68.4→96.2 ms，超預算步上升；1,500 局 CPU 快 4.5%，仍小於同源 A/A 的 10.2%。實機優先檢查這兩場，不只測最有利的一場。','另以一次配置採樣（非主要量測）觀察 1,500 局：樣本估計總量 1,995→1,583 MB，包圍框函式本身或其下 V8 next 的配置減約171 MB。多出的差異不能全算成這個四項陣列本身的大小；JIT 內聯也會改變歸屬。','事後回看混編1,201：新快照後前4步的平均每步牆鐘，六組控制中位56.9、Q119.5 ms；其餘116步配對差慢1.6%，A/A 10.6%。原先整120步不變更、不排除；可能由排程／JIT／反序列化等造成，原因未證明。實機可分開記錄恢復初期與持續遊戲。']
(P/'RESULTS.md').write_text('\n'.join(L)+'\n')
