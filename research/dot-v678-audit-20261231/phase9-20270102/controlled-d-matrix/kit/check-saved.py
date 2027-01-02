from pathlib import Path as P
import shutil
a=P('dep/candidate');d=P('dep/candidate-counted');shutil.copytree(a,d,dirs_exist_ok=True);p=d/'dev02-four-seats/ground-occupancy.mjs';s=p.read_text()
for before,after in [('  function blocked(m,x,z,dx,dz,envelope,identify=false,ignore=null) {','  function blocked(m,x,z,dx,dz,envelope,identify=false,ignore=null) {\n    work.queries++;'),('        const cell = cells.get(key(cx,cz));','        work.cells++; const cell = cells.get(key(cx,cz));'),('if (u !== m && u !== ignore && crosses(m,x,z,dx,dz,u)) {','if (u !== m && u !== ignore && (work.geometry++,crosses(m,x,z,dx,dz,u))) {')]:
 assert s.count(before)==1;s=s.replace(before,after)
p.write_text(s+'\nexport const work={queries:0,cells:0,geometry:0};\n')
