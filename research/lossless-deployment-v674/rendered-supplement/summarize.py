from pathlib import Path
import json,hashlib
D=Path(__file__).resolve().parent
rows=[]
for who in ['N','W','S','E']:
 p=D/f'{who}.log'
 if not p.exists():continue
 try:v=json.loads(p.read_text().splitlines()[0])
 except (ValueError,IndexError):continue
 i=v['info'];e=v['end']
 assert i['paid']==10 and i['deployed']==7 and i['pending']==3 and i['spent']==500
 assert i['pointerEvents']=='none' and i['badge']=='待發 3'
 assert any(m['attr']=='data-reinforcement-pulse' and m['old'] is None for m in i['mutations'])
 assert any(m['id']=='reinforcement-status' and m['attr']=='hidden' for m in i['mutations'])
 box=i['box']
 for a in [i['amount'],i['status'],i['shop']]:
  assert not(a and a['l']<box['r'] and a['r']>box['l'] and a['t']<box['b'] and a['b']>box['t'])
 assert e['deployed']==10 and e['pending']==0 and e['spent']==500 and e['badgeHidden']
 assert sum(q['count'] for q in e['log'])==3 and not v['errors']
 shot=D/f'bc674-pending-{who}.png'
 rows.append({'seat':who,'viewport':f"{v['w']}×{v['h']}",'paid':i['paid'],'immediate_arrivals':i['deployed'],'pending':i['pending'],'total_landed':e['deployed'],'spent':e['spent'],'pulse_added_and_removed':any(m['attr']=='data-reinforcement-pulse' and m['old']=='' for m in i['mutations']),'visual_notice':i['feedback'],'unblocked_original_ids':[x for y in e['log'] for x in y['units']],'geometry':{k:i[k] for k in ('box','amount','status','shop','dock')},'errors':v['errors'],'screenshot_sha256':hashlib.sha256(shot.read_bytes()).hexdigest() if shot.exists() else None})
(D/'summary.json').write_text(json.dumps(rows,indent=2,ensure_ascii=False)+'\n')
print(json.dumps(rows,ensure_ascii=False))
