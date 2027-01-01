from pathlib import Path
import sys,os,hashlib,json,re
P=Path(__file__).resolve().parent;root=P.parent;src=root/'current';kind=sys.argv[1]if len(sys.argv)>1 else 'scratchbox'
assert kind in ('scratchbox','scratchstats','baseboxstats');dest=root/'phase4'/kind
# Import only the verified static sim module graph (no browser assets or player data).
manifest=Path(os.environ['BC_SOURCE_MANIFEST']) if os.environ.get('BC_SOURCE_MANIFEST') else next(p for p in [root/'inputs.json',root/'phase4/exports/v679-stageA-complete/inputs.json'] if p.exists());receipt=json.loads(manifest.read_text())
for it in receipt['simGraph']:
 p=src/it['path'];assert hashlib.sha256(p.read_bytes()).hexdigest()==it['sha256'];out=dest/it['path'];out.parent.mkdir(parents=True,exist_ok=True)
 if not out.exists():os.link(p,out)
def once(s,a,b):assert s.count(a)==1,(a,s.count(a));return s.replace(a,b,1)
def put(sub,s):
 p=dest/'dev02-four-seats'/sub;q=p.with_suffix('.tmp');q.write_text(s);q.replace(p)
for file in ['sim.mjs','combat.mjs']:
 lines=(src/'dev02-four-seats'/file).read_text().splitlines(True);n=0
 for i,line in enumerate(lines):
  if 'createGroundOccupancy(' not in line or line.lstrip().startswith('import'):continue
  assert '}))'in line;lines[i]=line.replace('}))','}),state.version===79)',1);n+=1
 assert n==(1 if file=='sim.mjs'else 2);put(file,''.join(lines))
name='ground-occupancy.mjs';g=(src/'dev02-four-seats'/name).read_text();g=once(g,'rules, buildings=[]) {','rules, buildings=[], localRectangle=false) {')
needle='  function envelope(m,x,z,dx,dz) {\n    const [l,t,r,b] = m.shape;'
s='''  // Numeric-only per-solver scratch: all three private call sites consume it
  // completely before their next envelope call. No rectangle enters sim state.
  const scratchBox=localRectangle ? [0,0,0,0] : null;
  function envelope(m,x,z,dx,dz) {
    if(scratchBox){
      const a=m.shape;
      scratchBox[0]=Math.min(x,x+dx)-a[0]; scratchBox[1]=Math.min(z,z+dz)-a[1];
      scratchBox[2]=Math.max(x,x+dx)+a[2]; scratchBox[3]=Math.max(z,z+dz)+a[3];
      return scratchBox;
    }
    const [l,t,r,b] = m.shape;'''
if kind=='scratchstats':
 s=s.replace('  function envelope(','''  const stat=globalThis.BC_counts??={requests:0,arrayConstructions:0,solvers:0};
  stat.solvers++;if(scratchBox)stat.arrayConstructions++;
  function envelope(''').replace('    if(scratchBox){','    stat.requests++;if(!scratchBox)stat.arrayConstructions++;\n    if(scratchBox){')
if kind=='baseboxstats':
 s='''  const stat=globalThis.BC_counts??={requests:0,arrayConstructions:0,solvers:0};stat.solvers++;
  function envelope(m,x,z,dx,dz) {
    stat.requests++;stat.arrayConstructions++;
    const [l,t,r,b] = m.shape;'''
g=once(g,needle,s);put(name,g)
