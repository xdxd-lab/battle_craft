import pathlib,json,statistics as st,math
from collections import Counter
p=pathlib.Path('results');read=lambda n:[json.loads(l)for l in(p/n).read_text().splitlines()if l];m=st.median
strict=read('strict.jsonl');oracle=read('browser-parity.jsonl');times=read('timing.jsonl');rows=json.loads((p/'summary.json').read_text())
assert len(strict)==72 and len(times)==432 and len(oracle)==48 and len(rows)==36 and len([r for r in rows if 'timing'in r])==24;assert json.loads((p/'outside.json').read_text())==[]
trial=read('holdout-timing.jsonl');hcls=read('holdout-strict.jsonl');hpar=read('holdout-parity.jsonl');assert len(trial)==36 and len(hcls)==4 and len(hpar)==4 and json.loads((p/'holdout-outside.json').read_text())==[]
hold=[]
for air in [0,100]:
 groups={}
 for r in trial:
  if int(r['id'].split('_')[2])==air:groups.setdefault((r['id'],r['rep']),{})[r['arm']]=r
 assert len(groups)==6;out={'air':air}
 for met in ['avg','p50','p95']:
  sr=[]; 
  for (sid,rep),d in groups.items():
   x,y,z=[d[k][met]for k in ['A1','A2','D']];aa=(x*y)**.5;sr.append([aa,z,100*(aa-z)/aa,100*abs(x-y)/aa,int(sid.split('_')[-1])])
  sig=m(t[2] for t in sr);noise=m(t[3]for t in sr);pos=sum(t[2]>0 for t in sr);sd=[m(t[2]for t in sr if t[4]==s)for s in [2099,4007]]
  out[met]={'A':m(t[0]for t in sr),'D':m(t[1]for t in sr),'pct':sig,'AA':noise,'positive':pos,'seed_medians':sd,'deltas':[t[2]for t in sr],'signal':'gain'if pos>=5 and min(sd)>0 and sig>max(noise,3)else 'loss'if pos<=1 and max(sd)<0 and -sig>max(noise,3)else 'unclear'}
 hold.append(out)
timed=[r for r in rows if'timing'in r];sig=Counter(r['timing']['avg']['signal']for r in timed);airSig=Counter(r['timing']['avg']['signal']for r in timed if r['flyingPct']==100)
cs900=[r for r in timed if r['n']==900]
def row(n,a,f,ph):return next(r for r in rows if all(r[k]==v for k,v in zip(['n','APct','flyingPct','formation'],[n,a,f,ph])))
def dstr(t):return f'{t:+.1f}%'
text=['# 十字對衝：同兵量不等於同一種工作',
'## 已能重現的機制',
'- 同一種子與兵量的所有處理共用完全相同、合法且無初始重疊的座標。均勢 900 全陸戰隊，若分線，兩個配置在 36 步各做 280,030、289,008 次地面精確幾何；若敵我交錯，兩者皆為 0 次，同時有 1,775、1,755 筆部隊開火事件。判斷瓶頸要區分「在路上」與「站定可開火」。',
'- 還是同樣 900 地面兵與相同位置，改成 45 對 855 的交錯，精確幾何回到 253,252、251,849 次。兩個配置少數方活動部隊皆於第 22 步歸零。因此隊伍比例會改變交火持續時間，不能只看開場人數。',
'- 固定均勢分線，320／900／1,500 的全地面精確幾何均值分別為 31,600／284,519／927,278 次；空陸各半為 6,741／58,448／177,316；全空軍為 0。固定地圖使兵量與密度同升，這不是普遍複雜度公式。全空軍仍要索敵、處理彈道與移動。']
by={}
for rr in times:
 if rr['arm']!='D':by.setdefault((rr['id'],rr['rep']),[]).append(rr['avg'])
formal=[]
for nn,aa in [(900,50),(1500,50),(900,5)]:
 dif=[]
 for rep in range(6):
  sd=[117,853][rep//3]; fr=math.prod(by[(f'{nn}_{aa}_0_front_{sd}',rep)])**.5; mx=math.prod(by[(f'{nn}_{aa}_0_mix_{sd}',rep)])**.5; dif.append(100*(fr-mx)/fr)
 formal.append({'n':nn,'APct':aa,'mix_vs_front_gain_pct':dif})
(p/'formal-frontage.json').write_text(json.dumps(formal,indent=1)+'\n')
text+=['- 正式版全地面、均勢 900 兵：分線／交錯約 6.40／4.16 ms/步，配對縮短 33.4%（六輪皆同向，29.5%–38.7%）；1,500 兵同方向 6/6，中位 39.9%。若 900 兵改為 45 對 855，陣形差只有 0.9%，方向不一致。這比 D 的幾個百分點更鮮明，只適用兩個布局及這些遠程兵種。']
text+=['## 候選 D 是否縮短模擬整步？',
f'- 24 組 Chrome 配對計時以預設門檻標記：較快 {sig["gain"]}、較慢 {sig["loss"]}、不足判定 {sig["unclear"]}。其中全空軍對照 8 組（僅在純空組內解讀）：較快 {airSig["gain"]}、較慢 {airSig["loss"]}、不足判定 {airSig["unclear"]}。減掉的精確幾何次數不等於整步時間百分比。',
'- 三個跨線訊號中，1,500 均勢各半、交錯這格省下的地面查詢為零，卻顯示 +4.36%，不是已證實的探路收益。另兩格為均勢全陸分線，900 +3.35%、1,500 +4.73%。標記只用來找待覆驗的方向。',
'- 下列毫秒數為每次 36 步平均的組間中位；D 變化是每組配對再取中位，不是兩欄的比值。A/A 來自兩個相同正式版。P95、各種子、六次原值見 summary.csv 和 summary.json。',
'','| 900 兵 A:B | 空軍 | 起始陣形 | A／D（ms/步） | D 提速 | 同版差 | 較快次數 |','|---|---:|---|---:|---:|---:|---:|']
for r in cs900:
 t=r['timing']['avg'];text.append(f'| {r["APct"]}:{100-r["APct"]} | {r["flyingPct"]}% | '+('分線'if r['formation']=='front'else'交錯')+f' | {t["A"]:.2f}／{t["D"]:.2f} | {dstr(t["D_gain_pct"])} | {t["AA_pct"]:.1f}% | {t["positive"]}/6 |')
text+=['','## 保留組確認','根據未計時的幾何工作量事先指定均勢分線 1,500 全陸，加同座標全空軍負對照。另取兩個新種子，另開每臂一個新 Chrome，同一狀態重置量五回；每格仍只有六個配對樣本。']
for r in hold:
 t=r['avg'];qt=r['p95'];prior=row(1500,50,r['air'],'front')['timing']['avg']
 text.append(f'- {r["air"]}% 空軍：主測 {dstr(prior["D_gain_pct"])}（A/A {prior["AA_pct"]:.1f}%；{prior["positive"]}/6）；保留組 {dstr(t["pct"])}（A/A {t["AA"]:.1f}%；{t["positive"]}/6）；保留組兩個種子各 {dstr(t["seed_medians"][0])}、{dstr(t["seed_medians"][1])}。P95 正式／D = {qt["A"]:.2f}／{qt["D"]:.2f} ms，同版 P95 差 {qt["AA"]:.1f}%。')
g,h=hold[0],hold[1]
text+=['- 本次保留組平均提速 '+dstr(g['avg']['pct'])+'，但尾端 P95 配對提速 '+dstr(g['p95']['pct'])+f'（較快 {g["p95"]["positive"]}/6；A/A {g["p95"]["AA"]:.2f}%），全空負對照平均 '+dstr(h['avg']['pct'])+'。因此擁擠陸軍行進段的平均時間有可重現收益，不能承諾最慢幀或整體遊玩更順，更不支持直接上線。主測與保留組的暖機長度、布局與重置次數不同，不能將絕對毫秒直接跨組相減。']
text+=['','## 界線與使用建議',
'- 逐步因果核對：在 D 的真實路徑直接數剩餘查詢、讀格及精確碰撞，主矩陣及保留共 76/76 組都和 A 扣除未用探測後完全相同；加入計數的 D 也逐步吻合正式狀態與事件。',
'- 正式版全地面陸戰隊與全空死靈式戰機是兩種兵種的完整工作組合，不是只切換一個飛行開關。應以地面移動需求、陣營接近度及場內擁擠情形做分層；探路不用時，沒必要期待靠這段改動提速。',
'- 本實驗不推出通用人口門檻、不證明新手機 FPS，也不建議發布 D。即使某一格達門檻，樣本僅兩個初始配置，24 次多重比較沒有顯著性保證，需與實機、自然對局、不同兵種及低負載護欄共同評估。95:5 在 320 與 1,500 的工作量與一致性已測，未作 Chrome 配對計時。',
f'- Linux / Chrome 159：主測 144 個瀏覽器、432 個獨立計時 Worker、15,552 計時步；48 個起點在瀏覽器 A/D 逐步驗證，共 {len(oracle)*36:,} 步／{sum(r["events"]for r in oracle):,} 事件。保留組 36 個計時瀏覽器＋4 個驗證，6,480 計時步，4 個起點逐步驗證 {len(hpar)*36} 步／{sum(r["events"]for r in hpar):,} 事件。',
f'- Node 24：主矩陣 72 組 × 36 = 2,592 步／{sum(r["events"]for r in strict):,} 事件；保留組 4 組 × 36 = 144 步／{sum(r["events"]for r in hcls):,} 事件。每組 A/D 的全狀態及有序事件一致；另行插樁 A 的序列化結果也一致。各兵冷卻與索敵記憶從空白起跑，此短窗不是實局穩態。起始單位直接生成，沒有付款指令，不能當成付費重播證明。']
assert sum(r['flyingPct']==100 for r in timed)==8
pathlib.Path('RESULTS_zh-TW.md').write_text('\n'.join(text)+'\n')
(p/'holdout-summary.json').write_text(json.dumps(hold,indent=1)+'\n')
print(json.dumps({'signals':sig,'placebo':airSig,'holdout':hold,'eventsNode':[sum(r['events']for r in strict),sum(r['events']for r in hcls)],'eventsChrome':[sum(r['events']for r in oracle),sum(r['events']for r in hpar)]}))
