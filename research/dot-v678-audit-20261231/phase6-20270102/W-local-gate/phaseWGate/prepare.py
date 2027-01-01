from pathlib import Path
import os,json,hashlib
P=Path(__file__).resolve().parent;root=P.parent;src=root/'current';dst=P/'shadow'
manifest=next(p for p in [root/'inputs.json',root/'phase4/exports/v679-stageA-complete/inputs.json']if p.exists())
for a in json.loads(manifest.read_text())['simGraph']:
 f=src/a['path'];d=dst/a['path'];assert hashlib.sha256(f.read_bytes()).hexdigest()==a['sha256'];d.parent.mkdir(parents=True,exist_ok=True)
 if not d.exists():os.link(f,d)
p='dev02-four-seats/ground-occupancy.mjs';g=(src/p).read_text()
def one(s,a,b):assert s.count(a)==1;return s.replace(a,b,1)
g=one(g,'  let moving=null;','  let moving=null; const wit=[null,null];')
for name in ('put(u)','leaveCell(u)','insertCell(u,x,z)','change(u,x,z)'):
 g=one(g,'  function '+name+' {','  function '+name+' {\n    wit[0]=wit[1]=null;')
lo=g.index('  function blocked(');hi=g.index('  function envelope(',lo)
g=g[:lo]+'''  function blocked(m,x,z,dx,dz,envelope,identify=false,ignore=null) {
    const c=globalThis.W_SHADOW;
    const [l,t,r,b]=envelope;
    const x0=Math.floor((l-maxExtent)/CELL),x1=Math.floor((r+maxExtent)/CELL);
    const z0=Math.floor((t-maxExtent)/CELL),z1=Math.floor((b+maxExtent)/CELL);
    const flags=[0,0];c.calls++;
    for(let a=0;a<2;a++){
      const p=c.arms[a],w=wit[a];
      if(!identify&&w&&w.m===m&&w.u!==ignore&&w.cx>=x0&&w.cx<=x1&&w.cz>=z0&&w.cz<=z1) {
        p.tests++;
        if(crosses(m,x,z,dx,dz,w.u)){flags[a]=1;p.hits++;}
      }
    }
    let cellsRead=0,shapesRead=0,hit=null;
    function finish(out,w=null,wx=0,wz=0){
      if((flags[0]||flags[1])&&(identify||out!==true))throw new Error('virtual witness false positive or identity skip');
      for(let a=0;a<2;a++)if(flags[a])c.arms[a].confirmed++;
      c.baselineCells+=cellsRead;c.baselineShapes+=shapesRead;
      for(let a=0;a<2;a++)if(!flags[a]){
        const p=c.arms[a];p.cells+=cellsRead;p.shapes+=shapesRead;
        if(w){const rank=(wx-x0)*(z1-z0+1)+wz-z0;
          if(rank >= (a===0?0:4)){wit[a]={m,u:w,cx:wx,cz:wz};p.stores++;}
          else {wit[a]=null;p.declines++;}
        }
      }
      return out;
    }
    for(let cx=x0;cx<=x1;cx++)for(let cz=z0;cz<=z1;cz++){
      cellsRead++;const cell=cells.get(key(cx,cz));
      if(cell)for(const u of cell)if(u!==m&&u!==ignore&&(shapesRead++,crosses(m,x,z,dx,dz,u))){
        if(!identify||hit)return finish(true,identify?null:u,cx,cz);hit=u;
      }
    }
    return finish(hit);
  }
'''+g[hi:]
out=dst/p;tmp=out.with_suffix('.tmp');tmp.write_text(g);tmp.replace(out)
