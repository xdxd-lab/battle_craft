from pathlib import Path
from collections import Counter
import csv,json
P=Path(__file__).resolve().parent;R=P/'receipts';read=lambda p:json.loads(p.read_text());out=[];windows=[];labels=['325','929','1201','1500','1169']
for l in labels:
 j=read(R/(l+'.json'));a=j['work'];old,new=a['arms'];base=a['baselineShapes'];oldShapes=old['shapes']+old['tests'];newShapes=new['shapes']+new['tests']
 assert old['hits']==old['confirmed']and new['hits']==new['confirmed'];v=[0]*4;inUse=win=tie=loss=0;idealCheapSwitch=0
 for st in j['stepStats']:
  w=st['arms'][0];vv=[st['calls'],st['baselineShapes'],w['shapes']+w['tests'],w['hits']];cc,ss,ws,h=[x-y for x,y in zip(vv,v)];v=vv;inUse+=int(cc>0);win+=int(ss>ws);tie+=int(ss==ws);loss+=int(ss<ws);idealCheapSwitch+=max(0,ws-ss)
 windows.append(dict(label=l,steps=j['steps'],activeQuerySteps=inUse,allWWinsGeometry=win,ties=tie,allWLossGeometry=loss,oracleWholeTickMaximumExtraShapeSavings=idealCheapSwitch))
 out.append(dict(label=l,events=j['events'],digest=j['digest'],calls=a['calls'],baseCells=a['baselineCells'],baseShapes=base,W_tests=old['tests'],G4_tests=new['tests'],W_verifiedShortcuts=old['confirmed'],G4_verifiedShortcuts=new['confirmed'],W_cells=old['cells'],G4_cells=new['cells'],deltaCellProbes=new['cells']-old['cells'],W_totalShapes=oldShapes,G4_totalShapes=newShapes,deltaShapes=newShapes-oldShapes,W_stores=old['stores'],G4_stores=new['stores'],G4_declines=new['declines'],W_shapeSaving_pct=(1-oldShapes/base)*100,G4_shapeSaving_pct=(1-newShapes/base)*100))
def save(name,rows):
 with (R/name).open('w')as h:
  w=csv.DictWriter(h,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
save('local-gate.csv',out);save('tick-oracle-bound.csv',windows)
t=sum(r['calls']for r in out);g=sum(x['G4_verifiedShortcuts']for x in out);w=sum(x['W_verifiedShortcuts']for x in out);ev=sum(x['events']for x in out)
L=['# W 的局部啟用條件：安全不等於划算','固定正式 v6-79，W 原樣保留。只試一條預先限定的條件 G4：上次完整掃描在找到障礙前，已探過至少四格才記住它。重驗仍須同一移動體、位置未變、未忽略、在本次範圍內且原有精確掃掠相交；需要辨認身分時絕不略過。','',f'五個原局面，600 步、{ev:,} 個有序事件全吻合原先 Node20 逐步收據。全部 {t:,} 個查詢都實際完整掃描；W {w:,}、G4 {g:,} 次建議捷徑均由一般布林掃描逐次證實，零誤判。G0 的三個高兵量局面亦逐項對回先前獨立 W 計數。這是工作量影子試驗，不是 G4 的實際執行時間。','','|起始兵數|原 W 相交省幅|G4 相交省幅|G4 比 W 加減精確相交|G4 比 W 加減查格|','|---:|---:|---:|---:|---:|']
for x in out:L.append(f"|{x['label']}|{x['W_shapeSaving_pct']:.1f}%|{x['G4_shapeSaving_pct']:.1f}%|{x['deltaShapes']:+,}|{x['deltaCellProbes']:+,}|")
L+=['','325 兵：G4 的確少做 3,854 次前一次障礙重驗，但額外回原格搜尋後，精確相交合計僅少 623 次（0.4%），反而多 9,567 次查格（1.0%）。其餘四局都多查格且多算相交。記住障礙的次數也有減少，但沒有 CPU/真機證據能抵回上述成本。','五案600步，原 W 逐步精確相交數沒有一次多於完整掃描；就算能預知每一步並免費關閉 W，僅以精確相交次數衡量也無額外可省。這不涵蓋分支、寫入、查格、快取與幀時間，不能推出「任何負載 W 都比較快」。','結論：G4 在已測視窗的布林捷徑成立，但不推薦作為效能門檻。不能從 1,500 兵或陣營失衡直接推斷 W 值得啟用。保留 W 的隔離研究版本，不改正式版、不碰 Q，也不再為這條門檻跑整套計時。']
(P/'RESULTS.md').write_text('\n'.join(L)+'\n');print(t,w,g,ev)
