from pathlib import Path
import hashlib,json,shutil,difflib
P=Path(__file__).resolve().parent;root=P.parent;srcA=root/'current';srcW=root/'w_holdout/W-source';dst=P/'M-source';pin=json.loads((root/'w_holdout/receipts/pins.json').read_text());sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert pin['pin']=='9e79e3a779573577c837c25bc279733fe95959f6'
for r in pin['simModules']:
 sub=r['path'];assert sha(srcA/sub)==r['stock'];assert sha(srcW/sub)==r['W'];d=dst/sub;d.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(srcW/sub,d)
stockpath='dev02-four-seats/ground-occupancy.mjs';place=dst/'dev02-four-seats/placement-stock-occupancy.mjs';shutil.copyfile(srcA/stockpath,place);assert place.read_bytes()==(srcA/stockpath).read_bytes()
sim=dst/'dev02-four-seats/sim.mjs';s=sim.read_text()
def one(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b,1)
one("import { createGroundOccupancy, movementExtents } from './ground-occupancy.mjs';","import { movementExtents } from './ground-occupancy.mjs';\nimport { createGroundOccupancy } from './placement-stock-occupancy.mjs';")
one('fixedGroundBuildings(state,dim,{includePurchased:state.version>=SHOP_TRIO_CALIBRATION_VERSION}),state.version===79);','fixedGroundBuildings(state,dim,{includePurchased:state.version>=SHOP_TRIO_CALIBRATION_VERSION}));')
sim.write_text(s)
mods=[]
for r in pin['simModules']:
 sub=r['path'];a=sha(dst/sub);assert (a!=r['W'])==(sub=='dev02-four-seats/sim.mjs')
 mods.append(dict(path=sub,stock=r['stock'],W=r['W'],M=a))
mods.append(dict(path='dev02-four-seats/placement-stock-occupancy.mjs',stock=None,W=None,M=sha(place),sameAsStock=stockpath))
receipt={'sourcePin':pin['pin'],'W_patchSHA':pin['patchSHA'],'method':'Only recruitment sim import / argument restored to byte-exact formal ground solver; movement W unchanged','modules':mods,'M_additionalFileBytes':place.stat().st_size}
(P/'receipts/pins.json').write_text(json.dumps(receipt,indent=1)+'\n')
diff=''.join(difflib.unified_diff((srcW/'dev02-four-seats/sim.mjs').read_text().splitlines(True),sim.read_text().splitlines(True),'a/dev02-four-seats/sim.mjs','b/dev02-four-seats/sim.mjs'))+''.join(difflib.unified_diff([],place.read_text().splitlines(True),'/dev/null','b/dev02-four-seats/placement-stock-occupancy.mjs'))
(P/'M_from_W_RESEARCH.patch').write_text(diff);print('M exact39, changed sim and new stock placement; W/source untouched')
