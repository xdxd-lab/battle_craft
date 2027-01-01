from pathlib import Path
import json,csv,statistics as st
P=Path(__file__).resolve().parent;R=P/'receipts';read=lambda n:json.loads((R/n).read_text());med=lambda a,k:st.median(x[k]for x in a)
def write(name,rows):
 with (R/name).open('w')as f:
  w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
roles=[]
for label in ['325','912','1500']:
 q=read('roles-'+label+'.json');r=q['stats']['reserve'];m=q['stats']['move'];assert r['witnessTests']==r['witnessHits']==0
 roles.append(dict(label=label,reserveCalls=r['calls'],moveCalls=m['calls'],reserveCallPct=100*r['calls']/(r['calls']+m['calls']),reserveGridPct=100*r['gridCells']/(r['gridCells']+m['gridCells']),reserveCrossPct=100*r['gridCrosses']/(r['gridCrosses']+m['gridCrosses']),reserveWasteStores=r['witnessStores'],reserveWitnessTests=r['witnessTests'],reserveWitnessHits=r['witnessHits'],movementWitnessHits=m['witnessHits'],nonzeroMoveIntents=m['nonzeroMovers'],allResolveIntents=m['resolvedIntents'],movementCallsPerNonzeroIntent=m['calls']/m['nonzeroMovers'],movementCallsPerIntent=m['calls']/m['resolvedIntents'],scope=q['scope']))
write('role-summary.csv',roles)
strict=[read('strict-'+label+'.json')for label in ['325','912','1500']];assert sum(x['steps']for x in strict)==900
hist=[json.loads(x)for x in (R/'historical-M.jsonl').read_text().splitlines()];assert len(hist)==57 and all(x['actual']==x['expected']for x in hist)
L=['# W-M：純招募恢復原版，移動仍保留 W','已凍結比較正式9e79e3a、原W、候選M；M為研究模組分離。新placement檔完全同正式位元組，sim只換import及招募單一呼叫的flag；combat移動及escape用原W不變。不選兵數／密度門檻、不碰main。','',f"Node20逐步三臂 {sum(x['steps']for x in strict):,} 步、{sum(x['events']for x in strict):,} 有序事件（含{sum(x['transient']for x in strict):,}暫態）全狀態/鍵序/事件一致，{sum(x['paidSeatArmChecks']for x in strict):,}席×臂已購守恆、待部署、unique ID，舊57/57相符。",'','### W 的工作量按呼叫來源（插樁，不計時間）','|兵量|純招募 blocked 次 / 比例|純招募 W recheck/命中|無法再用的 witness 記錄次|移動 W 命中次|移動非零意圖|移動blocked/非零意圖|','|---:|---:|---:|---:|---:|---:|---:|']
for r in roles:
 L.append(f"|{r['label']}|{r['reserveCalls']:,} / {r['reserveCallPct']:.3f}%|{r['reserveWitnessTests']}/{r['reserveWitnessHits']}|{r['reserveWasteStores']:,}|{r['movementWitnessHits']:,}|{r['nonzeroMoveIntents']:,}|{r['movementCallsPerNonzeroIntent']:.2f}|")
L+=['','純reserve每次clear使用新物件，不能滿足witnessFor===m；三案實際交換也確認零重驗、零命中。但325與912原招募僅佔0.20%及0.012%的 blocked，亦只佔極少查格和幾何（role-summary.csv），不能期待單靠這條消除大部分低載成本。移動查詢／非零意圖是新的路徑量測（含移動中的escape queries），仍不是廉價預先啟用閾值。']
if not (R/'chrome-order.jsonl').exists()or len((R/'chrome-order.jsonl').read_text().splitlines())!=32:
 L+=['','原定32次Chrome計時未完成，不下提速／非退步結論。']
 (P/'RESULTS.md').write_text('\n'.join(L)+'\n');raise SystemExit(0)
order=[json.loads(x)for x in (R/'chrome-order.jsonl').read_text().splitlines()];plan=read('chrome-plan.json');pairs=[]
for block in plan:
 l=block['label'];i=block['rep'];r=[x for x in order if x['label']==l and x['rep']==i];assert [a['arm']for a in r]==block['order']and [a['pos']for a in r]==list(range(4));d={a['arm']:read(a['name'])for a in r};assert len({(x['finalSHA'],x['events'],x['steps'],x['finalDigest'])for x in d.values()})==1
 a,w,m,z=[d[x]for x in ['A','W','M','D']];ctrl=(a['wallMsPer']+z['wallMsPer'])/2;ctrl95=(a['p95']+z['p95'])/2
 pairs.append(dict(label=l,rep=i,order='→'.join(block['order']),A=a['wallMsPer'],D=z['wallMsPer'],W=w['wallMsPer'],M=m['wallMsPer'],control=ctrl,AA_pct=100*abs(a['wallMsPer']-z['wallMsPer'])/ctrl,W_gain=100*(1-w['wallMsPer']/ctrl),M_gain=100*(1-m['wallMsPer']/ctrl),M_vs_W_gain=100*(1-m['wallMsPer']/w['wallMsPer']),controlP95=ctrl95,W_P95=w['p95'],M_P95=m['p95'],M_P95gain=100*(1-m['p95']/ctrl95),M_vs_W_P95gain=100*(1-m['p95']/w['p95']),stockSlow=a['over33']+z['over33'],W_slow=w['over33'],M_slow=m['over33'],stealA=a['stealPct'],stealD=z['stealPct'],stealW=w['stealPct'],stealM=m['stealPct']))
write('chrome-paired.csv',pairs)
summary=[];dec={}
for l in ['325','912']:
 p=[x for x in pairs if x['label']==l];assert len(p)==4
 s=dict(label=l,stock_median=med(p,'control'),W_median=med(p,'W'),M_median=med(p,'M'),AA_median=med(p,'AA_pct'),W_gain_median=med(p,'W_gain'),M_gain_median=med(p,'M_gain'),W_wins=sum(x['W_gain']>0 for x in p),M_wins=sum(x['M_gain']>0 for x in p),M_vs_W_gain_median=med(p,'M_vs_W_gain'),M_vs_W_P95gain_median=med(p,'M_vs_W_P95gain'),controlP95=med(p,'controlP95'),W_P95=med(p,'W_P95'),M_P95=med(p,'M_P95'),M_P95gain=med(p,'M_P95gain'),stockSlow=sum(x['stockSlow']for x in p),W_slow=sum(x['W_slow']for x in p),M_slow=sum(x['M_slow']for x in p),minSteal=min(x[k]for x in p for k in ['stealA','stealD','stealW','stealM']),maxSteal=max(x[k]for x in p for k in ['stealA','stealD','stealW','stealM']))
 summary.append(s)
 if l=='325':checks={'medianWallNonSlower':s['M_gain_median']>=0,'eachSlowWithinMaxAAor5pct':all(x['M_gain']>=-max(5,x['AA_pct'])for x in p),'medianP95NonSlower':s['M_P95gain']>=0}
 else:checks={'MStockGainAboveAA':s['M_gain_median']>s['AA_median'],'MStockWins4of4':s['M_wins']==4,'MvsWMedianNoMoreThan5pctSlow':s['M_vs_W_gain_median']>=-5,'MvsWP95NoMoreThan5pctSlow':s['M_vs_W_P95gain_median']>=-5}
 dec[l]={'checks':checks,'preliminarySupport':all(checks.values())}
write('chrome-summary.csv',summary);(R/'decision.json').write_text(json.dumps(dec,indent=1)+'\n')
ch=[read('chrome-'+l+'.json')for l in ['325','912']];assert all(x['orderedStateEventExact']and len(set(x['digests']))==1 for x in ch)
L+=['','### Chrome 計時和同引擎精確門',f"同引擎 A/W/M 三模型另驗{sum(x['steps']for x in ch)}步、{sum(x['events']for x in ch)}筆有序事件完全一致。32個fresh程序，4×4 Williams控制每臂位置與相鄰順序，每次100暖/120正式步；非正式3D FPS。",'','|兵量|官方/W/M ms每步|W省時/勝組|M省時/勝組|A/A差|M相對W省時|p95 官方/W/M|M對W p95省幅|','|---:|---:|---:|---:|---:|---:|---:|---:|']
for s in summary:
 L.append(f"|{s['label']}|{s['stock_median']:.2f}/{s['W_median']:.2f}/{s['M_median']:.2f}|{s['W_gain_median']:+.1f}% ({s['W_wins']}/4)|{s['M_gain_median']:+.1f}% ({s['M_wins']}/4)|{s['AA_median']:.1f}%|{s['M_vs_W_gain_median']:+.1f}%|{s['controlP95']:.2f}/{s['W_P95']:.2f}/{s['M_P95']:.2f}|{s['M_vs_W_P95gain_median']:+.1f}%|")
L+=['','|兵量|超33.33ms 模擬步 A+D/W/M|本輪先驗條件|不符合條件|','|---:|---:|---|---|']
for s in summary:
 x=dec[s['label']];L.append(f"|{s['label']}|{s['stockSlow']}/960, {s['W_slow']}/480, {s['M_slow']}/480|{'僅本窗初步支持'if x['preliminarySupport']else'未通過'}|{', '.join(k for k,v in x['checks'].items()if not v)or'無'}|")
L+=['','p95絕對欄為各臂中位，配對百分比為各組先比再取中位，不能直接以中位欄互除。所有原始p95/主機steal另存，不用steal校正時間。'+('兩窗雖過先驗門，也不是低載已解；只是已見局面，需新留出、實機、維護成本再審。'if all(x['preliminarySupport']for x in dec.values())else'至少一個先驗門失敗，保持原W與M為研究，不調門檻、不再重跑。'),'host Node 的 browser launch helper 在多次啟停時曾發 MaxListenersExceededWarning；獨立Chrome程序皆關閉，警告不在模擬計時內。Chrome頁無JS錯、各試驗oracle相符。結構性分離安全範圍已明確，卻不等於有效省時。不能只看少量招募查詢或兩種已見兵力宣稱全面非退步。']
(P/'RESULTS.md').write_text('\n'.join(L)+'\n')
for s in summary:print(json.dumps(s,ensure_ascii=False))
print(dec)
