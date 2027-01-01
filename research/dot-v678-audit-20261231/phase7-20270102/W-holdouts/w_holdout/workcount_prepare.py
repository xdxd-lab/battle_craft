from pathlib import Path
import hashlib,json,shutil
P=Path(__file__).resolve().parent;root=P.parent;src=root/'current';dest=P/'shadow'
m=json.loads((root/'stageA/inputs.json').read_text())
for x in m['simGraph']:
 p=src/x['path'];assert hashlib.sha256(p.read_bytes()).hexdigest()==x['sha256'];r=dest/x['path'];r.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(p,r)
f=dest/'dev02-four-seats/ground-occupancy.mjs';g=f.read_text()
def one(a,b):
 global g
 assert g.count(a)==1;g=g.replace(a,b,1)
one('  let moving=null;','  let moving=null,witness=null;')
for name in ('put(u)','leaveCell(u)','insertCell(u,x,z)','change(u,x,z)'):
 one('  function '+name+' {','  function '+name+' {\n    witness=null;')
lo=g.index('  function blocked(');hi=g.index('  function envelope(',lo)
g=g[:lo]+'''  function blocked(m,x,z,dx,dz,envelope,identify=false,ignore=null){
    const c=globalThis.BC_WCOUNT;
    const [l,t,r,b]=envelope;
    const x0=Math.floor((l-maxExtent)/CELL),x1=Math.floor((r+maxExtent)/CELL),z0=Math.floor((t-maxExtent)/CELL),z1=Math.floor((b+maxExtent)/CELL);
    c.calls++;c.identityQueries+=+!!identify;
    let hit=null,reused=false,cellsRead=0,shapesRead=0;
    if(!identify&&witness&&witness.m===m&&witness.u!==ignore&&witness.cx>=x0&&witness.cx<=x1&&witness.cz>=z0&&witness.cz<=z1){
      c.tests++;
      if(crosses(m,x,z,dx,dz,witness.u)){reused=true;c.shortcuts++;}
    }
    const finish=(out,found=null,cx=0,cz=0)=>{
      c.stockCells+=cellsRead;c.stockShapes+=shapesRead;
      if(reused){
        if(out!==true||identify)throw Error('W shortcut mismatch');
        c.verified++;c.skipCells+=cellsRead;c.skipShapes+=shapesRead;
      }else {c.WCells+=cellsRead;c.WGridShapes+=shapesRead;if(found){witness={m,u:found,cx,cz};c.stores++;}}
      return out;
    };
    for(let cx=x0;cx<=x1;cx++)for(let cz=z0;cz<=z1;cz++){
      const cell=cells.get(key(cx,cz));cellsRead++;
      if(cell)for(const u of cell)if(u!==m&&u!==ignore&&(shapesRead++,crosses(m,x,z,dx,dz,u))){
        if(!identify||hit)return finish(true,identify?null:u,cx,cz);hit=u;
      }
    }
    return finish(hit);
  }
'''+g[hi:];f.write_text(g);print('Shadow full-return witness observer built; no production shortcuts')
