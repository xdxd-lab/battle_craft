import json,math,csv,statistics as st, pathlib
p=pathlib.Path('results')
read=lambda n:[json.loads(i)for i in(p/n).read_text().splitlines() if i]
strict=read('strict.jsonl');times=read('timing.jsonl');cases=read('browser-parity.jsonl')
out=[];runs={};m=st.median
for r in times:runs.setdefault((r['id'],r['rep']),{})[r['arm']]=r
for n in [320,900,1500]:
 for a in [50,5]:
  for air in [0,50,100]:
   for phase in ['front','mix']:
    rows=[r for r in strict if (r['n'],r['aPct'],r['air'],r['phase'])==(n,a,air,phase)]
    if len(rows)!=2:continue
    z=dict(n=n,APct=a,flyingPct=air,formation=phase,seeds=[r['seed']for r in rows],stepsPerSeed=36)
    for k,f in dict(initialHostileWithin3=lambda r:r['near']['enemyWithin3'],initialMeanNearestEnemy=lambda r:r['near']['meanNearestEnemy'],avgLiveEnemyRefs=lambda r:st.mean(t[1]for t in r['curve']),initialMeanFriendWithin1=lambda r:r['near']['meanFriendsWithin1'],endLive=lambda r:r['curve'][-1][0],endA=lambda r:r['curve'][-1][3],endAir=lambda r:r['curve'][-1][2],events=lambda r:r['events'],shots=lambda r:r['types'].get('shot',0),queries=lambda r:sum(x['queries']for x in r['counters']),cells=lambda r:sum(x['cells']for x in r['counters']),geometry=lambda r:sum(x['geometry']for x in r['counters']),unusedQueries=lambda r:r['counters'][1]['queries'],unusedCells=lambda r:r['counters'][1]['cells'],unusedGeometry=lambda r:r['counters'][1]['geometry']).items():z[k]=[round(f(r),5)for r in rows]
    rs=[]
    for r in rows:
     for (sid,rep),d in runs.items():
      if sid!=r['id']or len(d)!=3:continue
      res={'seed':r['seed'],'rep':rep}
      for metric in ['avg','p50','p95']:
       lo,hi=d['A1'][metric],d['A2'][metric];base=(lo*hi)**.5;comp=d['D'][metric]; res.update({metric+'A':base,metric+'D':comp,metric+'Delta':100*(base-comp)/base,metric+'AA':100*abs(lo-hi)/base})
      rs.append(res)
    if len(rs)==6:
     timed={};seedLabels=[117,853]
     for metric in ['avg','p50','p95']:
      ds=[r[metric+'Delta'] for r in rs];effect=m(ds);aa=m(r[metric+'AA'] for r in rs);positive=sum(x>0 for x in ds);sd=[m(r[metric+'Delta']for r in rs if r['seed']==s) for s in seedLabels];signal='gain' if positive>=5 and min(sd)>0 and effect>max(aa,3) else 'loss' if sum(x<0 for x in ds)>=5 and max(sd)<0 and -effect>max(aa,3) else 'unclear';timed[metric]={'A':m(r[metric+'A']for r in rs),'D':m(r[metric+'D']for r in rs),'D_gain_pct':effect,'AA_pct':aa,'positive':positive,'seed_deltas':sd,'deltas':ds,'signal':signal}
     z['timing']=timed
    out.append(z)
(p/'summary.json').write_text(json.dumps(out,indent=1)+'\n')
with (p/'summary.csv').open('w') as f:
 w=csv.writer(f);w.writerow(['N','teamA%','air%','formation','mean_enemy_foe','ground_queries','ground_geometry','D_saved_queries','D_saved_geometry','A_wall_ms_step','D_wall_ms_step','D_median_gain_pct','AA_median_spread_pct','faster_of_6','A_step_P50','D_step_P50','A_step_P95','D_step_P95','p95_gain_pct','p95_AA_pct','signal'])
 for r in out:
  v=r.get('timing',{});t=v.get('avg',{});mid=v.get('p50',{});q=v.get('p95',{});w.writerow([r['n'],r['APct'],r['flyingPct'],r['formation']]+[round(m(r[k]),3) for k in ('avgLiveEnemyRefs','queries','geometry','unusedQueries','unusedGeometry')]+[t.get(k)for k in ('A','D','D_gain_pct','AA_pct','positive')]+[mid.get(k)for k in ('A','D')]+[q.get(k)for k in ('A','D','D_gain_pct','AA_pct')]+[t.get('signal')])
print('strict/trials/browser oracles',len(strict),len(times),len(cases),'events',sum(r['events']for r in strict),'full-air nonzero',sum(r['air']==100 and r['counters'][1]['queries']>0 for r in strict))
for r in out:
 if r['n']==900 or 'timing'in r:
  v=r.get('timing',{}).get('avg');print(r['n'],r['APct'],r['flyingPct'],r['formation'],r['geometry'],r['unusedQueries'],'D%/AA/positive/Ams',None if not v else [round(v[k],2) for k in ('D_gain_pct','AA_pct','positive','A')])
