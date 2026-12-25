# Numeric extraction from real accepted-tower native event ledger.
# Run with the directory containing the joined native-cases.csv/native-events.csv.
import csv,collections,sys
from pathlib import Path
D=Path(sys.argv[1]);out=Path(sys.argv[2])
c={x['case']:x for x in csv.DictReader((D/'native-cases.csv').open())}
n=collections.defaultdict(list)
for x in csv.DictReader((D/'native-events.csv').open()):
 if x['a']=='53' and x['event'] in ('B','H','D') and c[x['case']]['kind']=='146':n[x['case']].append(x)
pairs=[]
for cid,rs in n.items():
 births={r['bullet']:r for r in rs if r['event']=='B'}
 for h in (r for r in rs if r['event']=='H'):
  b=births.get(h['bullet'])
  if not b:continue
  pairs.append([cid,b['bullet'],int(b['frame']),int(h['frame']),int(b['targetRole']),int(h['targetRole']),int(b['c']),int(b['d']),int(h['c']),int(h['d']),int(b['b'])&1])
with out.open('w') as f:
 w=csv.writer(f,lineterminator='\n');w.writerow(['case','bullet','birthF','hitF','birthTarget','hitTarget','birthX','birthY','hitX','hitY','miss']);w.writerows(pairs)
assert len(pairs)==707
assert all(x[6:8]==x[8:10] and x[3]-x[2]==5 for x in pairs)
assert sum(x[4]==x[5] for x in pairs)==704
print('707 true native birth/hit matched point +5 frames; 704 same role and three cleared pointers')
