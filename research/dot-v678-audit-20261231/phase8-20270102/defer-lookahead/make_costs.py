from pathlib import Path
import shutil
src=Path('baseline');dest=Path('costs');shutil.copytree(src,dest,dirs_exist_ok=True);p=dest/'dev02-four-seats/ground-occupancy.mjs';s=p.read_text()
def rep(a,f,t):
 assert a.count(f)==1,f
 return a.replace(f,t)
s=rep(s,'  function blocked(m,x,z,dx,dz,envelope,identify=false,ignore=null) {','  function blocked(m,x,z,dx,dz,envelope,identify=false,ignore=null) {\n    const bucket=counts[discard?1:0]; bucket.queries++;')
s=rep(s,'        const cell = cells.get(key(cx,cz));','        bucket.cells++; const cell = cells.get(key(cx,cz));')
s=rep(s,'if (u !== m && u !== ignore && crosses(m,x,z,dx,dz,u)) {','if (u !== m && u !== ignore && (bucket.geometry++,crosses(m,x,z,dx,dz,u))) {')
s=rep(s,'    const trafficAhead = k>1 && blocked','    discard=!direct || (candidate && u.wait?.id!=null);\n    const trafficAhead = k>1 && blocked')
s=rep(s,'    // Actual swept contact, never a future probe.','    discard=false;\n    // Actual swept contact, never a future probe.')
p.write_text(s+"\nlet discard=false;export const counts=[{queries:0,cells:0,geometry:0},{queries:0,cells:0,geometry:0}];\n")
