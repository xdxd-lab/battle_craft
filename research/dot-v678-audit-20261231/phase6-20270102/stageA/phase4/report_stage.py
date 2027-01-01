from pathlib import Path
from statistics import median
from collections import Counter
import json,csv
P=Path(__file__).resolve().parent;R=P/'receipts'
def csvio(n):return list(csv.DictReader((R/n).open()))
def fmt(f,p=1):return f'{float(f):.{p}f}'
def pct(x,y):return (1-x/y)*100
a=csvio('williams-summary.csv');q=[x for x in a if x['metric']=='cpuPer'];n=sum(int(x['blocks'])for x in q)
l=['# v6-79 第二輪效能：先減少碰撞查詢，是否真的變快另測','','基準 9e79e3a；Node 20.18.0/Linux，100步暖機後重設同一狀態、120步測量。這是純模擬，不是實體手機/電腦的遊戲畫面。','',f'以下為同一場景內已平衡臂序的 Williams 完整 A/A、W、C 四臂區塊，共 {n} 組（{n*4} 個獨立程序；{n*4*120:,} 個計時步）。表內步時為 CPU ms/步，節省率取各組相對兩份現版平均的中位；負數表示變慢。A/A 列為同版兩份的絕對百分比差中位。','','|起始兵|組|現版|W|C|W 節省/勝組|C 節省/勝組|A/A 差|','|---:|---:|---:|---:|---:|---:|---:|---:|']
for x in sorted(q,key=lambda x:int(x['label'])):l.append('|{}|{}|{}|{}|{}|{}% ({}/{})|{}% ({}/{})|{}%|'.format(x['label'],x['blocks'],fmt(x['control'],2),fmt(x['W'],2),fmt(x['C'],2),fmt(x['Wgain_median']),x['Wwins'],x['blocks'],fmt(x['Cgain_median']),x['Cwins'],x['blocks'],fmt(x['AA_abs_median'])))
fixed=[x for x in csvio('fixed-summary.csv')if x['metric']=='cpuPer']
l+=['','排程勘誤：最初每場4輪的臂序固定，另列為先後效應敏感度，不合併入上述 Williams 主結果。原始中間封存保留。','','| 固定順序兵數 |W 節省|C 節省|A/A 差|','|---:|---:|---:|---:|']
for x in sorted(fixed,key=lambda x:int(x['label'])):l.append('|{}|{}%|{}%|{}%|'.format(x['label'],fmt(x['Wgain_median']),fmt(x['Cgain_median']),fmt(x['AA_abs_median'])))
l+=['','封存的兩種候選：W 重驗同一兵前次碰撞物件，失敗回原格搜尋；C 對原格的 Set 建立欄索引。確切工作量見 W-logical-work.csv，不能拿幾何次數冒充效能。','']
raw=[]
for f in sorted(R.glob('*.switch.json')):
 d=json.loads(f.read_text());rows=d['rows'];N=d['batches']*d['chunk'];v={};
 for k in ['A','W','C','D']:
  y=[r['results'][k]for r in rows];z=sorted(t for x in y for t in x['stepMs']);v[k]=sum(x['cpuMs']for x in y)/N
 base=(v['A']+v['D'])/2;raw.append(dict(fixture=d['label'],rep=d['replicate'],tag=d['tag'],base=base,W=v['W'],C=v['C'],Wgain=pct(v['W'],base),Cgain=pct(v['C'],base),AA=abs(v['A']-v['D'])/base*100,digest=next(iter(d['receipts'].values()))['digest']))
if raw:
 l+=['補做獨立程序交錯測試：每15步只喚醒一臂，其餘暫停；同一輪的八個15步片段並不視為八個獨立試驗。','', '|兵量|重複|W 節省|C 節省|A/A 差|digest|','|---:|---:|---:|---:|---:|---|']
 for x in raw:l.append(f"""|{x['fixture']}|{x['rep']+1}|{x['Wgain']:.1f}%|{x['Cgain']:.1f}%|{x['AA']:.1f}%|{x['digest']}|""")
 with (R/'short-switchback.csv').open('w')as fp:w=csv.DictWriter(fp,fieldnames=raw[0]);w.writeheader();w.writerows(raw)
st=[]
for f in R.glob('*-williams-*.json'):
 d=json.loads(f.read_text());j=d.get('cpu5LinuxJiffies',[])
 if j and sum(j):st.append(100*j[7]/sum(j))
if st:l+=['',f'部分測段另讀 Linux vCPU5 steal：{len(st)} 個測段，中位 {median(st):.1f}%，範圍 {min(st):.1f}–{max(st):.1f}%。這是 VM 所在主機的排程觀測，非遊戲程式內的工作；不作未經驗證的時間換算。']
l+=['','自然1500案為25對1475，不是750對750；929合法案464對465，1201混編635對566，獨立自然1169案1158對11。占比不可只歸因於兵數。','', 'V8 GC trace 的120步累計新配置：1500案現版 2.008 GB、W 2.015 GB、C 2.030 GB；1201案 1.305 / 1.308 / 1.341 GB（十進位）。不是峰值或洩漏，且不是手機實測。兩個候選都未解決高配置量。','', '逐步狀態與含暫態有序事件、57舊golden、直接佔位 API、已購守恆及剩餘待部署詳見 receipts 與 history。正式遊戲和公眾站點未變。']
(P/'STAGE_RESULTS.md').write_text('\n'.join(l)+'\n')
