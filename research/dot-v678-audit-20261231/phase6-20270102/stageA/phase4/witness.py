from pathlib import Path
import sys,os
root=Path(__file__).resolve().parents[1];base=root/'current';name=sys.argv[1] if len(sys.argv)>1 else 'witness';dest=root/'phase4'/name
for sub in ['dev02-four-seats','dev05-layout']:
 (dest/sub).mkdir(parents=True,exist_ok=True)
 for f in (base/sub).glob('*.mjs'):
  if not (dest/sub/f.name).exists():os.link(f,dest/sub/f.name)
def put(sub,s):
 f=dest/'dev02-four-seats'/sub;p=f.with_suffix('.new');p.write_text(s);p.replace(f)
def once(s,o,n):
 assert s.count(o)==1,o;return s.replace(o,n,1)
for f in ['sim.mjs','combat.mjs']:
 ls=(base/'dev02-four-seats'/f).read_text().splitlines(True);num=0
 for i,l in enumerate(ls):
  if 'createGroundOccupancy(' in l and not l.lstrip().startswith('import'):
   assert '}))' in l;ls[i]=l.replace('}))','}),state.version===79)',1);num+=1
 assert num==(1 if f=='sim.mjs' else 2);put(f,''.join(ls))
g=(base/'dev02-four-seats/ground-occupancy.mjs').read_text()
g=once(g,'rules, buildings=[]) {','rules, buildings=[], reuseWitness=false) {')
g=once(g,'  let moving=null;',"""  let moving=null, witnessFor=null, witness=null;
  let witnessCX=0,witnessCZ=0;
""")
# All membership or position changes invalidate the short-lived last-hit witness.
for f in ['put(u)','leaveCell(u)','insertCell(u,x,z)','change(u,x,z)']:
 g=once(g,'  function '+f+' {','  function '+f+' {\n    witness=null;')
g=once(g,'    for (let cx=Math.floor((l-maxExtent)/CELL); cx<=Math.floor((r+maxExtent)/CELL); cx++)\n      for (let cz=Math.floor((t-maxExtent)/CELL); cz<=Math.floor((b+maxExtent)/CELL); cz++) {',"""    const x0=Math.floor((l-maxExtent)/CELL), x1=Math.floor((r+maxExtent)/CELL);
    const z0=Math.floor((t-maxExtent)/CELL), z1=Math.floor((b+maxExtent)/CELL);
    if(reuseWitness&&!identify&&witness&&witnessFor===m&&witness!==ignore&&
       witnessCX>=x0&&witnessCX<=x1&&witnessCZ>=z0&&witnessCZ<=z1&&crosses(m,x,z,dx,dz,witness))
      return true;
    for (let cx=x0; cx<=x1; cx++)
      for (let cz=z0; cz<=z1; cz++) {""")
g=once(g,'          if(!identify || hit)return true;',"""          if(!identify || hit){
            if(reuseWitness&&!identify){witness=u;witnessFor=m;witnessCX=cx;witnessCZ=cz;}
            return true;
          }""")
if name.endswith('stats'):
 g=once(g,'    if(reuseWitness&&!identify&&witness','    const k=globalThis.BC_counts??={calls:0,hits:0,witnessTests:0,scans:0,gridCrosses:0};k.calls++;\n    if(reuseWitness&&!identify&&witness')
 g=once(g,'&&crosses(m,x,z,dx,dz,witness))\n      return true;','&&(k.witnessTests++,crosses(m,x,z,dx,dz,witness)))\n      {k.hits++;return true;}\n    k.scans++;')
 g=once(g,'u !== ignore && crosses(m,x,z,dx,dz,u)','u !== ignore && (k.gridCrosses++,crosses(m,x,z,dx,dz,u))')
put('ground-occupancy.mjs',g)
