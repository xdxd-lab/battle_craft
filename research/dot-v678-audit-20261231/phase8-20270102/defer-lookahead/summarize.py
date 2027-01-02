import json,statistics,math,pathlib
p=pathlib.Path; med=statistics.median; out=[]
for l in ['325','912','1500']:
 rows=[]
 for i in range(6):
  a,b,d=[json.loads(p('browser/r-%s-%s-%s.json'%(l,i,k)).read_text()) for k in ['A1','A2','D']]
  geom=lambda k:math.sqrt(a[k]*b[k]);noise=lambda k:100*(max(a[k],b[k])/min(a[k],b[k])-1)
  rows.append(dict(rep=i,base=geom('wallMsPer'),D=d['wallMsPer'],gain=100*(1-d['wallMsPer']/geom('wallMsPer')),aa=noise('wallMsPer'),baseP95=geom('p95'),dP95=d['p95'],p95Gain=100*(1-d['p95']/geom('p95')),p95AA=noise('p95'),slowA=[a['over33'],b['over33']],slowD=d['over33']))
 sumr={k:med(r[k] for r in rows) for k in ['base','D','gain','aa','baseP95','dP95','p95Gain','p95AA']};sumr.update(label=l,wins=sum(r['gain']>0 for r in rows),pairs=rows,over33A=sum(sum(r['slowA']) for r in rows),over33D=sum(r['slowD'] for r in rows));out.append(sumr);print(l,{k:round(v,2)if type(v)==float else v for k,v in sumr.items()if k!='pairs'})
p('paired.json').write_text(json.dumps(out,indent=1)+'\n')
