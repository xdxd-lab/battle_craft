from pathlib import Path
import csv,json,statistics,sys
P=Path(__file__).resolve().parent;R=P/'receipts';rd=lambda f:json.loads((R/f).read_text());s=rd('selection.json');p=rd('parity.json');assert p['steps']==120 and p['digest']==p['Wdigest']
log=[json.loads(x)for x in (R/'bench-order.jsonl').read_text().splitlines()];assert len(log)==9;plan=rd('bench-plan.json');rows=[]
for i,order in enumerate(plan):
 g=[x for x in log if x['rep']==i];assert [x['arm']for x in g]==order and [x['pos']for x in g]==[0,1,2];d={x['arm']:rd(x['name'])for x in g};assert len({(x['steps'],x['events'],x['finalSHA'],x['digest'])for x in d.values()})==1
 a=(d['A']['wallMsPer']+d['D']['wallMsPer'])/2;q=d['W']['wallMsPer'];a95=(d['A']['p95']+d['D']['p95'])/2
 rows.append(dict(rep=i,order='→'.join(order),A_wall=d['A']['wallMsPer'],D_wall=d['D']['wallMsPer'],W_wall=q,control_wall=a,W_savingPct=100*(1-q/a),AA_absPct=100*abs(d['A']['wallMsPer']-d['D']['wallMsPer'])/a,control_p95=a95,W_p95=d['W']['p95'],p95SavingPct=100*(1-d['W']['p95']/a95),stock_over33=d['A']['over33']+d['D']['over33'],W_over33=d['W']['over33'],stealA=d['A']['host0to3StealPctWholeTrial'],stealW=d['W']['host0to3StealPctWholeTrial'],stealD=d['D']['host0to3StealPctWholeTrial']))
m=lambda k:statistics.median(x[k]for x in rows);stockSlow=sum(x['stock_over33']for x in rows);wSlow=sum(x['W_over33']for x in rows)
with (R/'paired.csv').open('w')as f:
 w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
checks={'medianWallNonSlower':m('W_savingPct')>=0,'eachSlowWithinMaxSameArmAA_or5pct':all(x['W_savingPct']>=-max(5,x['AA_absPct'])for x in rows),'medianP95NonSlower':m('p95SavingPct')>=0}
out={'heuristicOnlyNotStatisticalNonInferiority':True,'checks':checks,'support':all(checks.values()),'scope':'fixed 325 generated fixture, pure local Chrome159 simulation', 'gainMedian':m('W_savingPct'),'aaMedian':m('AA_absPct'),'wins':sum(x['W_savingPct']>0 for x in rows),'p95GainMedian':m('p95SavingPct'),'stockSlow':[stockSlow,720],'WSlow':[wSlow,360]}
(R/'guard-decision.json').write_text(json.dumps(out,indent=2)+'\n')
L=['# W 低負載護欄：封存 325 兵研究','固定正式 pin 9e79e3a、原 W 及封存AI樣本 t6000/325，A/D同源。不含玩家私人記錄。無新命令、不改W。','',f"Chrome159 同引擎固定120步全部狀態、鍵序及{p['orderedEvents']}筆有序事件（含{p['transient']}暫態）完全相等，開始325、最高{p['peak']}、末尾{p['final']}兵；兩臂末摘要{p['digest']}。{p['paidSeatArmChecks']} 席×臂付費守恆或ID檢查過。原Node20快照JSON無損，但不同引擎運動末摘要不混算。",'',f"三個固定循環位置（9 fresh Chrome process，100暖／120步），原{m('control_wall'):.3f}→W{m('W_wall'):.3f} ms/步，配對中位省時{m('W_savingPct'):+.2f}%，{sum(x['W_savingPct']>0 for x in rows)}/3勝，A/A差中位{m('AA_absPct'):.2f}%。p95原→W {m('control_p95'):.2f}→{m('W_p95'):.2f} ms，配對中位{m('p95SavingPct'):+.1f}%；超33.33ms步{stockSlow}/720→{wSlow}/360。",'','|輪序|W牆鐘省時|A/A差|p95省幅|','|---|---:|---:|---:|']
for x in rows:L.append(f"|{x['order']}|{x['W_savingPct']:+.2f}%|{x['AA_absPct']:.2f}%|{x['p95SavingPct']:+.2f}%|")
L+=['','如先驗 protocol：配對中位牆鐘不慢、每組慢幅未超max(5%,該組 A/A)、配對p95中位不慢，才初步支持。'+('本固定窗口符合全部條件；仍不是統計非劣證明。'if out['support']else '本窗口有不符合的條件，保留低負載不確定，不調W、不重跑尋最優。'),str(checks).replace('True','通過').replace('False','未通過'),'','僅三組的雲端純模擬，非手機、正式3D/畫面幀回歸。所有 raw runtime/slow-step 收據保留。']
(P/'RESULTS.md').write_text('\n'.join(L)+'\n');print(json.dumps(out))
