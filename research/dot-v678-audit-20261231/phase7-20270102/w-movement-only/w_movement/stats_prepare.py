from pathlib import Path
import shutil,json,hashlib
P=Path(__file__).resolve().parent;root=P.parent;src=root/'w_holdout/W-source';dst=P/'stats-source';pin=json.loads((root/'w_holdout/receipts/pins.json').read_text())
for r in pin['simModules']:
 f=src/r['path'];assert hashlib.sha256(f.read_bytes()).hexdigest()==r['W'];d=dst/r['path'];d.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(f,d)
p=dst/'dev02-four-seats/sim.mjs';s=p.read_text();a='fixedGroundBuildings(state,dim,{includePurchased:state.version>=SHOP_TRIO_CALIBRATION_VERSION}),state.version===79);';assert s.count(a)==1;p.write_text(s.replace(a,a.replace('state.version===79);',"state.version===79,'reserve');")))
p=dst/'dev02-four-seats/ground-occupancy.mjs';g=p.read_text()
def one(a,b):
 global g
 assert g.count(a)==1,(a,g.count(a));g=g.replace(a,b,1)
one('rules, buildings=[], reuseWitness=false) {','rules, buildings=[], reuseWitness=false, role="move") {\n  const stat=globalThis.BC_WM_STATS[role];stat.constructs++;')
one('    let hit=null;\n    const [l,t,r,b] = envelope;','    let hit=null;stat.calls++;stat.identity+=+!!identify;\n    const [l,t,r,b] = envelope;')
one('&&crosses(m,x,z,dx,dz,witness))\n      return true;','&&(stat.witnessTests++,crosses(m,x,z,dx,dz,witness)))\n      {stat.witnessHits++;return true;}')
one('if(reuseWitness&&!identify){witness=u;witnessFor=m;witnessCX=cx;witnessCZ=cz;}','if(reuseWitness&&!identify){stat.witnessStores++;witness=u;witnessFor=m;witnessCX=cx;witnessCZ=cz;}')
one('        const cell = cells.get(key(cx,cz));','        const cell = cells.get(key(cx,cz));stat.gridCells++;')
one('if (u !== m && u !== ignore && crosses(m,x,z,dx,dz,u))','if (u !== m && u !== ignore && (stat.gridCrosses++,crosses(m,x,z,dx,dz,u)))')
one("    if (Math.abs(dx)+Math.abs(dz)<EPS) return result(u,0,0,side,false,'hold');","    if (Math.abs(dx)+Math.abs(dz)<EPS) return result(u,0,0,side,false,'hold');\n    stat.nonzeroMovers++;")
one('    reserveWave(drafts,overflow=[],partial=null) {','    reserveWave(drafts,overflow=[],partial=null) {\n      stat.reserveWaves++;stat.drafts+=drafts.length;')
one('      const sorted = [...intents].filter(d=>bodies.has(d.id)).sort((a,b)=>a.id-b.id);','      const sorted = [...intents].filter(d=>bodies.has(d.id)).sort((a,b)=>a.id-b.id);stat.resolvedIntents+=sorted.length;')
p.write_text(g);print('W role stats only; no changed gameplay branch')
