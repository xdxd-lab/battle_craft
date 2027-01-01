from pathlib import Path
import json,hashlib,subprocess,shutil
P=Path(__file__).resolve().parent;root=P.parent
sha=lambda x:hashlib.sha256(x.read_bytes()).hexdigest()
m=json.loads((root/'stageA/inputs.json').read_text());pin='9e79e3a779573577c837c25bc279733fe95959f6';assert m['sourcePin']==pin and subprocess.check_output(['git','-C','current','rev-parse','HEAD'],text=True).strip()==pin
dest=P/'W-source';dest.mkdir(exist_ok=True)
patch=root/'stageA/patches/witness-RESEARCH.patch'
assert sha(patch)=='f7863a8f41c39fe3b194f3f135d32c387cfdb96f9af1c250585a4bd3b2bb61b2'
for x in m['simGraph']:
 f=root/'current'/x['path'];assert sha(f)==x['sha256'];p=dest/x['path'];p.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(f,p)
subprocess.run(['git','apply','--check',str(patch)],cwd=dest,check=True)
subprocess.run(['git','apply',str(patch)],cwd=dest,check=True)
allowed={'dev02-four-seats/ground-occupancy.mjs':'d0439f5114d0f8f605ae1d1226946701d2568b18295bf38f1afdde7ba159fd44','dev02-four-seats/sim.mjs':'239af79d70320fc9171fd9a9c30ab052b079fd47cecc4ad8a314acfb08bd9163','dev02-four-seats/combat.mjs':'dc59ac6841a998107afd113cfff79761c6bb317956dd59d7a8d95dca5b2965a8'}
rows=[]
for x in m['simGraph']:
 sub=x['path'];a=sha(root/'current'/sub);b=sha(dest/sub);assert b==allowed.get(sub,a);rows.append({'path':sub,'stock':a,'W':b})
(P/'receipts/pins.json').write_text(json.dumps({'pin':pin,'patchSHA':sha(patch),'simModules':rows},indent=2)+'\n')
print('PASS exact pinned modules',len(rows),'W changed',len(allowed))
