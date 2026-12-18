from pathlib import Path
import json, os, statistics as st
os.environ.setdefault('MPLCONFIGDIR','/tmp/bc-mpl')
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as p
from matplotlib import font_manager as fm
from matplotlib.lines import Line2D
font=next((Path(x) for x in [os.getenv('BC_CJK_FONT',''),'/tmp/BC-NotoSansCJK-TC.otf','/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'] if Path(x).is_file()),None)
if font:
 fm.fontManager.addfont(str(font));p.rcParams['font.family']=fm.FontProperties(fname=font).get_name()
p.rcParams.update({'axes.unicode_minus':False,'axes.spines.top':False,'axes.spines.right':False,'axes.labelcolor':'#3c4b5d','text.color':'#173546','xtick.color':'#354458','ytick.color':'#354458','axes.edgecolor':'#bacad1','figure.facecolor':'#fafcfc','axes.facecolor':'#fafcfc'})
def ls(fn):
 return [json.loads(x) for x in Path(fn).read_text().splitlines() if x.startswith('{')] if Path(fn).is_file() else []
colors={'base':'#596982','packed':'#ce883c','worker1':'#aa586f','worker2':'#007f75','worker4':'#556db9'}
labels={'base':'原版單執行緒','packed':'打包後仍單執行緒','worker1':'1 個 Worker','worker2':'2 個 Workers','worker4':'4 個 Workers'}
name={'empty':'空場','fourBotsPeak':'四席高峰\n241 隻','approach400':'拉遠接敵\n400 隻','stress400':'密集交戰\n400 隻','stress600':'原壓力基準\n600 隻','stress900':'加長隊列\n900 隻'}
logs={v:[r for r in ls('timing'+v+'.log') if 'p95' in r] for v in ('61','64')}
logs={v:l for v,l in logs.items() if l}
if logs:
 fig,axs=p.subplots(2,len(logs),figsize=(13,8.3),squeeze=False,sharey='row')
 fig.subplots_adjust(top=.76,bottom=.13,left=.085,right=.98,hspace=.61,wspace=.13)
 fig.text(.065,.95,'多執行緒索敵：整個模擬步快了嗎？',fontsize=23,weight='bold')
 fig.text(.065,.9,'舊版與現版各自配對；橘色不使用 Worker，用來分辨資料打包與平行化的收益。',fontsize=12)
 used=[k for k in labels if any(r['k']==k for a in logs.values() for r in a)]
 fig.legend(handles=[Line2D([0],[0],color=colors[k],lw=7,label=labels[k]) for k in used]+[Line2D([0],[0],color='#8c635b',ls='--',label='2× 平均步預算')],loc='upper left',bbox_to_anchor=(.055,.875),ncol=5,frameon=False,fontsize=10)
 for col,(v,rows) in enumerate(logs.items()):
  scenes=list(dict.fromkeys(r['scene'] for r in rows))
  for row,metric in enumerate(('p50','p95')):
   ax=axs[row,col];w=.76/len(used)
   for j,k in enumerate(used):
    for i,s in enumerate(scenes):
     vals=[r[metric] for r in rows if r['scene']==s and r['k']==k]
     if not vals:continue
     xx=i+(j-(len(used)-1)/2)*w
     ax.bar(xx,st.median(vals),w*.94,color=colors[k],zorder=2)
     ax.scatter([xx+(z-(len(vals)-1)/2)*.019 for z in range(len(vals))],vals,marker='.',s=13,color='#172832',alpha=.74,zorder=3)
   ax.axhline(1000/60,color='#8c635b',ls='--',lw=.9)
   ax.set_title(f'v6-{v}｜'+('典型一步 P50' if row==0 else '較慢一步 P95'),loc='left',fontsize=13,weight='bold')
   ax.set_xticks(list(range(len(scenes))),[name[s] for s in scenes],fontsize=9);ax.grid(axis='y',alpha=.22);ax.set_axisbelow(True)
   if col==0:ax.set_ylabel('毫秒／完整模擬步')
 fig.text(.065,.058,'柱為各輪結果的中位數，點為各輪；計入打包、傳送、等待及套用。越短越好。',fontsize=10,color='#506570')
 fig.text(.065,.028,'雲端 Node 20.18.0 純模擬，不含渲染、音效、網路或手機 FPS。',fontsize=10,color='#506570')
 fig.savefig('BC-workers-step.png',dpi=155)
 p.close(fig)
r=[i for v in ('61','64') for i in ls('paced'+v+'.jsonl')]
if r:
 cases=list(dict.fromkeys((x['v'],x['scene']) for x in r)); used=[k for k in labels if any(x['k']==k for x in r)]
 fig,axs=p.subplots(1,len(cases),figsize=(6*len(cases),5.5),squeeze=False)
 fig.subplots_adjust(left=.085,right=.97,top=.72,bottom=.17,wspace=.27)
 fig.text(.065,.94,'2× 高峰：多執行緒有沒有減少欠步？',fontsize=22,weight='bold')
 fig.text(.065,.875,'第 10～20 秒加入相同兵團；清場後繼續觀察。欠步是還沒執行的模擬步，不是輸入延遲。',fontsize=11)
 fig.legend(handles=[Line2D([0],[0],label=labels[k],color=colors[k],lw=2) for k in used]+[Line2D([0],[0],label='兩輪：實線／虛線',color='#596982',lw=1,ls='--')],loc='upper left',bbox_to_anchor=(.055,.838),frameon=False,ncol=min(4,len(used)+1),fontsize=10)
 for col,(v,s) in enumerate(cases):
  ax=axs[0,col];ax.axvspan(10,20,color='#e3eeed',zorder=0)
  for k in used:
   for i in (0,1):
    rows=[j for j in r if j['v']==v and j['scene']==s and j['k']==k and j['round']==i]
    if rows:ax.plot([j['t'] for j in rows],[j['debt'] for j in rows],ls='-' if i==0 else '--',color=colors[k],lw=1.5)
  ax.set_title(f"v6-{v}｜{name[s].replace(chr(10),' ')}",loc='left',fontsize=13,weight='bold')
  ax.set_xlim(0,27);ax.set_ylim(bottom=0);ax.set_xlabel('牆鐘秒數');ax.grid(axis='y',alpha=.24)
  if col==0:ax.set_ylabel('每次回呼結束時欠步')
 fig.text(.065,.052,'名義速度每秒 60 步，高負載 10 秒應完成 600 步。雲端純模擬，非裝置畫面 FPS。',fontsize=10,color='#506570')
 fig.savefig('BC-workers-debt.png',dpi=155)
 p.close(fig)

logs={v:[r for r in ls('affinity'+v+'/timing64.log') if 'p95' in r] for v in ('1','2')}
if all(logs.values()):
 fig,axs=p.subplots(1,2,figsize=(11.2,5.3),sharey=True)
 fig.subplots_adjust(top=.70,bottom=.21,left=.1,right=.98,wspace=.18)
 fig.text(.065,.93,'可用核心少時，多開 Worker 仍有用嗎？',fontsize=21,weight='bold')
 fig.text(.065,.862,'v6-64｜同一雲端機器，限制整個程序可用的邏輯 CPU；不是等效手機測試。',fontsize=11)
 used=[k for k in labels if any(r['k']==k for a in logs.values() for r in a)]
 fig.legend(handles=[Line2D([0],[0],color=colors[k],lw=6,label=labels[k]) for k in used],loc='upper left',bbox_to_anchor=(.055,.83),ncol=4,frameon=False,fontsize=9)
 h=0.8/len(used)
 for ax,(v,rr) in zip(axs,logs.items()):
  scenes=['stress600','stress900']
  for j,k in enumerate(used):
   for i,s in enumerate(scenes):
    q=[r['p95'] for r in rr if r['scene']==s and r['k']==k]
    if not q:continue
    xx=i+(j-(len(used)-1)/2)*h;m=st.median(q)
    ax.bar(xx,m,h*.94,color=colors[k]);ax.scatter([xx+(a-.5)*.035 for a in range(len(q))],q,color='#183444',s=13,marker='.')
  ax.set_title(f'限 {v} 個邏輯 CPU',fontsize=13,weight='bold',loc='left')
  ax.set_xticks([0,1],['600 隻','900 隻']);ax.grid(axis='y',alpha=.2);ax.set_axisbelow(True)
 axs[0].set_ylabel('較慢一步 P95（毫秒）')
 fig.text(.065,.055,'速度越快，柱越短。每條件兩輪、各量 60 步；點為各輪，僅為額外壓力對照。',fontsize=10,color='#506570')
 fig.savefig('BC-workers-affinity.png',dpi=155)
 p.close(fig)
