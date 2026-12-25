from pathlib import Path
import json,csv,matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt,matplotlib.patches as patches
from matplotlib.font_manager import fontManager,FontProperties
f='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';fontManager.addfont(f);plt.rcParams.update({'font.family':FontProperties(fname=f).get_name(),'axes.unicode_minus':False,'axes.spines.top':False,'axes.spines.right':False,'font.size':11})
r=json.load(open('release-candidate-summary.json'))
fig,ax=plt.subplots(2,2,figsize=(13.4,8));fig.set_facecolor('#faf8f4');fig.subplots_adjust(left=.15,right=.98,bottom=.11,top=.78,hspace=.56,wspace=.26)
fig.text(.04,.940,'聖甲蟲：校準接觸幀與濺射候選，不改走路、引信或尺寸',fontsize=20,weight='bold',color='#253541');fig.text(.04,.882,'《十字對衝》v6-75/F76 → v6-76/F77 候選 ｜ 同系 SPEED × OpenBW 4b046d5 ｜ 刻意控制，並非實戰發生率',fontsize=11,color='#445966')
for t in ax.flat:t.set_facecolor('#faf8f4')
ax1=ax[0,0];ax1.set_title('A  已靠近敵人：用兩框距 ≤10px 啟動',loc='left',weight='bold')
bands=[('原圖光砲旁\n+2 組活靶',328,624,624),('建築本體\n+2 組活靶',1402,1428,1428)]
for i,(label,old,new,total)in enumerate(bands):
 y=1-i
 for q,v,col in [(.20,old,'#ab7762'),(-.20,new,'#237973')]:
  p=100*v/total;ax1.barh(y+q,p,height=.32,color=col);ax1.text(min(p+1,97),y+q,f'{v}/{total}',ha='right'if p>=88 else 'left',va='center',color='white'if p>=88 else '#24333c',weight='bold',fontsize=10)
ax1.set(yticks=[1,0],yticklabels=[x[0]for x in bands],xlim=(0,105),xlabel='同一原生出膛點，首傷幀相符 (%)');ax1.grid(axis='x',alpha=.15);ax1.set_axisbelow(True)
fig.legend(handles=[patches.Patch(color='#ab7762',label='正式 F76'),patches.Patch(color='#237973',label='候選 F77')],loc='upper right',bbox_to_anchor=(.96,.847),frameon=False,fontsize=10,ncol=2)
a=ax[0,1];a.set_title('B  所有較遠或被遮擋，不能宣稱已解',loc='left',weight='bold')
groups=['still','corner','far','real','transit'];name=['靜態牆角','合成移靶','中遠距單砲','原圖光砲旁','擦身移靶']
for i,key in enumerate(groups):
 v=r['direct'][key+'-origin'];n=v['n'];o=v['F76'];z=v['F77'];y=4-i
 a.barh(y+.15,o/n*100,.25,color='#ab7762');a.barh(y-.15,z/n*100,.25,color='#237973')
 a.text(min(104,z/n*100+1),y-.15,f'{z}/{n}',fontsize=9,ha='right'if z/n>.88 else 'left',va='center',color='white'if z/n>.88 else '#253541')
a.set(yticks=range(4,-1,-1),yticklabels=name,xlim=(0,105),xlabel='首傷幀相符 (%)');a.grid(axis='x',alpha=.15);a.set_axisbelow(True)
b=ax[1,0];b.set_title('C  旁傷的 60px 是半徑，先由 finder 篩選',loc='left',weight='bold')
tests=[('實際扣血控制',7168,7392,7392),('實際完整發射',2912,3024,3024)];x=[0,1]
for i,(label,o,n,total)in enumerate(tests):
 oldbad=total-o;newbad=total-n
 b.bar(i-.16,oldbad,.29,color='#ab7762');b.bar(i+.16,newbad,.29,color='#237973');b.text(i-.16,oldbad+6,str(oldbad),ha='center',weight='bold');b.text(i+.16,newbad+6,'0',ha='center',weight='bold',color='#237973')
b.set(xticks=x,xticklabels=[x[0]for x in tests],ylabel='與原生扣血不同的數量',ylim=(0,265));b.grid(axis='y',alpha=.15);b.set_axisbelow(True)
c=ax[1,1];c.set_title('D  外框距離合格 ≠ 已進候選名單',loc='left',weight='bold')
c.set(xlim=(-86,32),ylim=(-17,38),aspect='equal');c.set_axis_off()
# Blast point is at x=0; finder min x=-60. Native interior ends at -61, outer box ends at -60.
c.add_patch(patches.Rectangle((-60,-13),60,42,facecolor='#cce9e1',edgecolor='none',alpha=.9))
c.axvline(-60,color='#22786d',ls='--',lw=1.6);c.plot(0,0,marker='*',ms=18,color='#bb6746')
c.add_patch(patches.Rectangle((-78,-4),17,8,facecolor='#ba7560',edgecolor='#87402f',lw=1.4));c.plot([-61,-60],[-4,-4],color='#844937',lw=2);c.plot([-61,-60],[4,4],color='#844937',lw=2)
c.text(-68,8,'內框',ha='center',color='#873f29',fontsize=10)
c.annotate('外框右邊界 −60\n原距離 60px，但內框只到 −61',xy=(-60,1),xytext=(-81,25),arrowprops=dict(arrowstyle='->',color='#586977'),fontsize=9,color='#24313a')
c.annotate('爆點',xy=(0,0),xytext=(3,16),arrowprops=dict(arrowstyle='-',color='#a55e46'),color='#a55e46');c.text(-32,-12,'此側才進 finder',ha='center',color='#236d65',fontsize=10)
fig.text(.04,.038,'兩條獨立 F77 gate：起步前活靶 10px；#82 內框候選。保留 5 幀引信、20/40/60 傷害環、原出膛點、既有路徑搜尋與所有舊重播。',fontsize=10,color='#57656d')
fig.savefig('Scarab-F77-fidelity-validation.png',dpi=145,facecolor=fig.get_facecolor())
