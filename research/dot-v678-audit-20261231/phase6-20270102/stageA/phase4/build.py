import os, pathlib, shutil, sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]; cand=sys.argv[1]; base=root/'current'; dest=root/'phase4'/cand
for sub in ['dev02-four-seats','dev05-layout']:
 (dest/sub).mkdir(parents=True,exist_ok=True)
 for f in (base/sub).glob('*.mjs'):
  if not (dest/sub/f.name).exists(): os.link(f,dest/sub/f.name)
def src(name):return (base/'dev02-four-seats'/name).read_text()
def put(name,s):
 f=dest/'dev02-four-seats'/name;p=f.with_suffix('.new');p.write_text(s);p.replace(f)
def once(s,old,new):
 assert s.count(old)==1,(old,s.count(old));return s.replace(old,new,1)
gname='ground-occupancy.mjs';g=src(gname);
if cand=='count':
 g=once(g,'  function blocked(m,','  let oldM=null,oldRect=null;\n  function blocked(m,')
 g=once(g,'    for (let cx=Math.floor((l-maxExtent)/CELL);',"""    const k=globalThis.BC_counts??={calls:0,sameM:0,sameRect:0,cells:0,pop:0,cross:0,hit:0,single:0,multi:0,reject:0,visited:0,unique:0};
    const bounds=[Math.floor((l-maxExtent)/CELL),Math.floor((r+maxExtent)/CELL),Math.floor((t-maxExtent)/CELL),Math.floor((b+maxExtent)/CELL)].join(',');
    k.calls++;if(m===oldM){k.sameM++;if(bounds===oldRect)k.sameRect++}oldRect=bounds;oldM=m;
    for (let cx=Math.floor((l-maxExtent)/CELL);""")
 g=once(g,'        const cell = cells.get(key(cx,cz));','        const cell = cells.get(key(cx,cz));k.cells++;if(cell)k.pop++;')
 g=once(g,'if (u !== m && u !== ignore && crosses(m,x,z,dx,dz,u))','if (u !== m && u !== ignore && (k.cross++,crosses(m,x,z,dx,dz,u)))')
 g=once(g,'          if(!identify || hit)return true;', '          k.hit++;if(!identify || hit){k.multi++;return true;}')
 g=once(g,'    return hit;', '    if(hit)k.single++;else k.reject++;return hit;')
elif cand=='cols':
 # same packed map and fallback, fast columns only for F79 and in-range queries.
 g=once(g,'rules, buildings=[]) {','rules, buildings=[], fast=false) {')
 g=once(g,'  const local=!!dim.sourceLocalCollision;',"""  const columns=fast?[]:null;
  function cacheCell(x,z,cell) {
    if(!columns)return;
    const cx=Math.floor(x/CELL)+128, cz=Math.floor(z/CELL)+128;
    if(cx<0||cx>=256||cz<0||cz>=256)return;
    const col=columns[cx] ??= [];
    col[cz]=cell;
  }
  const local=!!dim.sourceLocalCollision;""")
 g=once(g,'    if (!cells.has(index)) cells.set(index,new Set());\n    cells.get(index).add(body);',"""    let cell=cells.get(index);
    if (!cell){cells.set(index,cell=new Set());cacheCell(body.x,body.z,cell);}
    cell.add(body);""")
 g=once(g,'    cell.delete(u); if (!cell.size) cells.delete(index);','    cell.delete(u); if (!cell.size){cells.delete(index);cacheCell(u.x,u.z,undefined);}')
 g=once(g,'    if (!cells.has(index)) cells.set(index,new Set());\n    cells.get(index).add(u);',"""    let cell=cells.get(index);
    if (!cell){cells.set(index,cell=new Set());cacheCell(x,z,cell);}
    cell.add(u);""")
 g=once(g,'    for (let cx=Math.floor((l-maxExtent)/CELL);',"""    if(columns){
      const x0=Math.floor((l-maxExtent)/CELL)+128,x1=Math.floor((r+maxExtent)/CELL)+128,z0=Math.floor((t-maxExtent)/CELL)+128,z1=Math.floor((b+maxExtent)/CELL)+128;
      if(x0>=0&&x1<256&&z0>=0&&z1<256){
        for(let cx=x0;cx<=x1;cx++){
          const col=columns[cx];if(!col)continue;
          for(let cz=z0;cz<=z1;cz++){
            const cell=col[cz];if(!cell)continue;
            for(const u of cell)if(u!==m&&u!==ignore&&crosses(m,x,z,dx,dz,u)){
              if(!identify||hit)return true;
              hit=u;
            }
          }
        }
        return hit;
      }
    }
    for (let cx=Math.floor((l-maxExtent)/CELL);""")
 for file in ['sim.mjs','combat.mjs']:
  s=src(file)
  lines=s.splitlines(True);n=0
  for i,line in enumerate(lines):
   if line.lstrip().startswith('import') or 'createGroundOccupancy(' not in line:continue
   assert '}))' in line;lines[i]=line.replace('}))','}),state.version===79)',1);n+=1
  assert n==(1 if file=='sim.mjs' else 2)
  put(file,''.join(lines))
else:raise ValueError(cand)
put(gname,g)
