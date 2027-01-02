import hashlib,json,pathlib,shutil
root=pathlib.Path('baseline')
dst=pathlib.Path('instrumented')
pins=json.loads(pathlib.Path('source-blobs.json').read_text())
for path,sha in pins.items():
 b=(root/path).read_bytes()
 assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==sha,path
shutil.copytree(root,dst,dirs_exist_ok=True)
base=dst/'dev02-four-seats'
def patch(file,changes):
 p=base/file
 s=p.read_text()
 for old,new in changes:
  assert s.count(old)==1,(file,old,s.count(old))
  s=s.replace(old,new)
 p.write_text(s)
C='globalThis.__BCW'
def plus(k):return C+'.'+k+'++;'
patch('ground-occupancy.mjs', [
 ('function crosses(m, x, z, dx, dz, other) {','function crosses(m, x, z, dx, dz, other) {'+plus('crosses')),
 ('function blocked(m,x,z,dx,dz,envelope,identify=false,ignore=null) {','function blocked(m,x,z,dx,dz,envelope,identify=false,ignore=null) {'+plus('blocked')),
 ('const cell = cells.get(key(cx,cz));',plus('groundCell')+'const cell = cells.get(key(cx,cz));'),
 ('function resolveOne({id,dx,dz,side=0,allowSidestep=true,lookAhead=.62,goalX,goalZ,escape}) {','function resolveOne({id,dx,dz,side=0,allowSidestep=true,lookAhead=.62,goalX,goalZ,escape}) {'+plus('groundIntent'))])
patch('combat-reach.mjs',[
 ('const spec=KINDS[u.kind], team=u.team, here=boxes.get(u.id), max=acquirePx[u.kind]',plus('scanCall')+'const spec=KINDS[u.kind], team=u.team, here=boxes.get(u.id), max=acquirePx[u.kind]'),
 ('const supply=stepRows ? stepRows(team)',plus('fullScan')+'const supply=stepRows ? stepRows(team)'),
 ('for(const group of groups) {','for(const group of groups) {'+plus('group')),
 ('for(const row of group.rows){','for(const row of group.rows){'+plus('rows')),
 ('if(!boxInsideAcquire(here,row.box,max))continue;',plus('boxCheck')+'if(!boxInsideAcquire(here,row.box,max))continue;'),
 ('const center=bwLengthPx(Math.abs(row.cx-cx),Math.abs(row.cz-cz));',plus('centerDist')+'const center=bwLengthPx(Math.abs(row.cx-cx),Math.abs(row.cz-cz));')])
patch('air-spacing.mjs',[
 ('for (const o of groupOf.get(u.id)??[]) {','for (const o of groupOf.get(u.id)??[]) {if(o.id!==u.id){'+plus('airNonSelf')+'}else{'+plus('airSelf')+'}'),
 ('if(!frames) return [0,0];',plus('airDisperse')+'if(!frames) return [0,0];')])
patch('scourge-pursuit.mjs',[
 ('let order=u.scourgeOrder;',plus('scourgeCalls')+'let order=u.scourgeOrder;'),
 ('for(const target of units){',plus('scourgeFull')+'for(const target of units){'+plus('scourgeRows'))])

