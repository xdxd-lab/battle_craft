// Dossier-only close-up tier. No texture downloads, additional draw calls,
// or per-frame geometry work. The battlefield's shared meshes are read-only.
import * as T from 'three';
import {mergeGeometries} from '../vendor/addons/utils/BufferGeometryUtils.js';
import {polishedDossierModelAsync} from './dossier-model-finish.js';

export const DOSSIER_ULTRA_MAX_TRIANGLES=60000;
const TAU=2*Math.PI, SIDES=[-1,1], V=p=>new T.Vector3(...p);
const METAL=0x889da4, DARK=0x35424c, LIGHT=0xbededc, BRASS=0xd4b076, TEAL=0x679593, BONE=0xccac7e, WINE=0x93564a, MOSS=0x8ea68a;
const ORGANIC=new Set(['hydralisk','ultralisk','mutalisk','scourge','guardian','zergling']);

// Raised/indented forms are kept deliberately sparse, visible from a second
// angle and sized for the existing small portrait. Each comes from the actual
// R4 artwork's local coordinates; nothing is draped over the whole model.
function detailJobs(kind) {
  const jobs=[];
  const bead=(c,p,scale,roll=0)=>jobs.push([c,()=>new T.SphereGeometry(1,10,6).scale(...scale).rotateZ(roll).translate(...p)]);
  const ring=(c,p,axis,r,t)=>jobs.push([c,()=>new T.TorusGeometry(r,t,6,16).applyQuaternion(new T.Quaternion().setFromUnitVectors(V([0,0,1]),V(axis).normalize())).translate(...p)]);
  const seam=(c,points,r)=>jobs.push([c,()=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(V)),12,r,7,false)]);
  if(kind==='marine'){
    for(const s of SIDES){
      seam(DARK,[[s*.34,1.411,.192],[s*.43,1.377,.239],[s*.515,1.332,.253]],.013);
      bead(METAL,[s*.472,1.365,.260],[.043,.020,.016],-s*.38);
      bead(DARK,[s*.237,.161,.246],[.064,.025,.013]);
      for(let i=0;i<2;i++)bead(BRASS,[s*(.14+i*.057),1.262-i*.016,.291],[.014,.016,.011]);
    }
  }else if(kind==='dragoon'){
    for(const s of SIDES){
      seam(TEAL,[[s*.12,1.296,.149],[s*.146,1.347,-.007],[s*.13,1.365,-.181],[s*.09,1.302,-.310]],.015);
      for(const f of SIDES)ring(BRASS,[s*.684,.855,f*.52],[s,0,0],.062,.010);
    }
    ring(TEAL,[0,1.02,.671],[0,0,1],.093,.011);
  }else if(kind==='firebat'){
    for(const s of SIDES){
      ring(DARK,[s*.611,.854,1.165],[0,0,1],.140,.014);
      ring(BRASS,[s*.611,.854,1.176],[0,0,1],.123,.012);
      bead(METAL,[s*.58,1.429,.245],[.073,.018,.032],-s*.15);
      seam(DARK,[[s*.396,1.553,-.68],[s*.466,1.464,-.68],[s*.52,1.31,-.605]],.014);
    }
  }else if(kind==='zealot'){
    for(const s of SIDES){
      seam(BRASS,[[s*.018,1.888,.143],[s*.070,1.865,.229],[s*.104,1.831,.249]],.012);
      seam(TEAL,[[s*.535,.935,.505],[s*.594,.94,.586],[s*.576,.923,.684]],.017);
      bead(LIGHT,[s*.533,.899,.68],[.049,.023,.018]);
    }
  }else if(kind==='archon'){
    for(const s of SIDES){
      seam(LIGHT,[[s*.046,1.705,.317],[s*.078,1.624,.318],[s*.115,1.565,.298],[s*.204,1.491,.310]],.011);
      seam(TEAL,[[s*.405,1.44,.258],[s*.499,1.371,.231],[s*.568,1.305,.214]],.022);
      seam(LIGHT,[[s*.771,1.166,.379],[s*.806,1.238,.371],[s*.842,1.287,.331]],.010);
    }
  }else if(kind==='wraith'){
    for(const s of SIDES){
      seam(DARK,[[s*.398,.507,-.439],[s*.520,.510,-.431],[s*.643,.469,-.386]],.016);
      bead(METAL,[s*.51,.515,-.631],[.067,.018,.078]);
      ring(LIGHT,[s*.528,.407,-1.246],[0,0,-1],.045,.009);
    }
  }else if(kind==='scout'){
    for(const s of SIDES){
      seam(TEAL,[[s*.795,.501,-.504],[s*.804,.503,-.314],[s*.706,.491,-.063]],.016);
      ring(BRASS,[s*.736,.363,-.848],[0,0,-1],.049,.008);
      bead(LIGHT,[s*.763,.493,-.18],[.027,.011,.079]);
    }
  }else if(kind==='valkyrie'){
    for(const s of SIDES){
      for(const x of [.783,1.055])bead(DARK,[s*x,.506,1.245],[.042,.043,.016]);
      for(let i=0;i<3;i++){
        const z=.82-i*.20, y=.691-(i===0?.032:i===1?.006:0);
        seam(DARK,[[s*.738,y+.035,z+.036],[s*.886,y+.054,z+.063],[s*1.058,y+.029,z+.026]],.011);
      }
    }
  }else if(kind==='battlecruiser'){
    for(const s of SIDES){
      seam(DARK,[[s*.250,.78,-.43],[s*.286,.717,-.21],[s*.257,.679,.045],[s*.276,.666,.52]],.019);
      for(let i=0;i<3;i++){
        const z=1.19+i*.19, y=.389-i*.018;
        seam(BRASS,[[s*.59,y+.021,z-.032],[s*.652,y+.027,z-.044],[s*.752,y+.004,z-.030]],.012);
      }
    }
    for(const x of [-.51,0,.51])ring(DARK,[x,.399,-1.653],[0,0,-1],.126,.010);
  }else if(kind==='warbringer'){
    for(const s of SIDES){
      for(const [z,w,y] of [[-.70,.75,1.20],[-.12,.85,1.27],[.47,.72,1.10]]){
        seam(TEAL,[[s*w*.38,y-.03,z+.06],[s*w*.62,y-.085,z+.134],[s*w*.82,y-.175,z+.141]],.013);
      }
    }
    ring(TEAL,[0,.45,1.513],[0,0,1],.145,.012);
  }else if(kind==='hydralisk'){
    for(const s of SIDES){
      seam(BONE,[[s*.262,1.532,.592],[s*.307,1.505,.566],[s*.340,1.471,.511]],.012);
      for(let j=0;j<4;j++){
        const y=.61+j*.127, z=.293+j*.018;
        bead(WINE,[s*.256,y+.026,z+.032],[.060,.031,.015],-s*.40);
      }
    }
  }else if(kind==='guardian'){
    for(const s of SIDES){
      seam(MOSS,[[s*.34,1.34,-.35],[s*.48,1.329,-.26],[s*.612,1.242,-.16]],.017);
      seam(WINE,[[s*.146,.35,1.281],[s*.171,.327,1.311],[s*.134,.300,1.343]],.013);
      for(let j=0;j<3;j++)bead(BONE,[s*(.203+.010*j),.367-j*.027,1.247+j*.021],[.022,.033,.013],-s*.55);
    }
  }else if(kind==='mutalisk'){
    const wing=(s,u,v)=>{
      const lead=.33+.34*Math.sin(Math.PI*u)-1.08*u*u,chord=(1-u)*(.74+.60*Math.sin(Math.PI*u)),notch=.27*Math.sin(3*Math.PI*u)**2*Math.sin(Math.PI*u);
      return [s*(.22+1.56*u),.553+.22*Math.sin(Math.PI*u)+.115*u+.10*Math.sin(Math.PI*v)*Math.sin(Math.PI*u)-.11*v*Math.sin(Math.PI*u),lead-v*(chord-notch)];
    };
    for(const s of SIDES){
      for(const [u,v] of [[.32,.30],[.45,.44],[.63,.47]]){
        seam(WINE,[[u,v],[u-.04,v+.19],[u-.055,v+.37]].map(([a,b])=>wing(s,a,b)),.011);
      }
      const [x,y,z]=wing(s,.24,.03);
      bead(BONE,[x,y+.064,z],[.046,.032,.062],s*.25);
    }
  }else if(kind==='scourge'){
    for(const s of SIDES){
      seam(WINE,[[s*.063,.604,.052],[s*.17,.577,.066],[s*.208,.525,.077]],.018);
      seam(BONE,[[s*.159,.474,.376],[s*.181,.491,.462],[s*.172,.511,.527]],.015);
      bead(MOSS,[s*.163,.520,.323],[.020,.016,.020]);
    }
  }else if(kind==='ultralisk'){
    for(const s of SIDES){
      seam(WINE,[[s*.304,1.383,-.72],[s*.424,1.358,-.755],[s*.557,1.292,-.817]],.021);
      seam(BONE,[[s*.26,.948,1.166],[s*.329,.971,1.138],[s*.417,.932,1.05]],.014);
      for(let j=0;j<3;j++)bead(BONE,[s*(.33+j*.046),.897-j*.025,1.136-j*.035],[.035,.025,.021]);
    }
  }
  return jobs;
}

const faceCount=g=>(g.index?.count??g.attributes.position.count)/3;
const read=(a,i,k)=>a.array[i*a.itemSize+k];
const positionKey=(a,i)=>{
  const p=a.array,j=i*3;
  return Math.round(p[j]*1e5)+':'+Math.round(p[j+1]*1e5)+':'+Math.round(p[j+2]*1e5);
};
const arraysMatch=(attrs,a,b)=>{
  for(const x of attrs){
    const data=x.array, n=x.itemSize, av=a*n,bv=b*n;
    for(let k=0;k<n;k++)if(data[av+k]!==data[bv+k])return false;
  }
  return true;
};
function compactAttributes(attrs,vertices){
  return Object.fromEntries(Object.entries(attrs).map(([key,a])=>{
    const sz=a.itemSize, out=new a.array.constructor(vertices.length*sz);
    for(let i=0;i<vertices.length;i++)for(let k=0;k<sz;k++)out[i*sz+k]=a.array[vertices[i]*sz+k];
    return [key,new T.BufferAttribute(out,sz,a.normalized)];
  }));
}

function halfEdge(p,n,a,b,smooth) {
  if(!smooth)return [0,0,0];
  const ax=read(n,a,0),ay=read(n,a,1),az=read(n,a,2),
        bx=read(n,b,0),by=read(n,b,1),bz=read(n,b,2);
  if(ax*bx+ay*by+az*bz<.34)return [0,0,0];
  const x=read(p,b,0)-read(p,a,0),y=read(p,b,1)-read(p,a,1),z=read(p,b,2)-read(p,a,2);
  const na=x*ax+y*ay+z*az,nb=x*bx+y*by+z*bz;
  const off=[(bx*nb-ax*na)*.106,(by*nb-ay*na)*.106,(bz*nb-az*na)*.106];
  const l=Math.hypot(...off), cap=Math.min(.020,Math.hypot(x,y,z)*.13);
  if(l>cap&&l)for(let k=0;k<3;k++)off[k]*=cap/l;
  return off;
}

async function refineGeometry(g,{smooth,relief,takeSmall,checkpoint}) {
  const index=g.index?.array,faces=faceCount(g),raw=g.attributes,rawPos=raw.position,
        attrs=Object.values(raw),positions=new Map(),edges=new Map(),topology=new Map();
  const renderIds=new Uint32Array(rawPos.count),geometricIds=[],vertices=[];
  // Parts copied from the world use flat storage (three complete vertex
  // rows per face). Share only exact rows, never across a UV, hard-normal,
  // material-color or geometry seam. Curvature consensus also models the
  // geometrical seam coordinates, separately from this compact GPU index.
  for(let i=0;i<rawPos.count;i++){
    const key=positionKey(rawPos,i);
    let site=positions.get(key);
    if(!site){site={id:positions.size,rows:[]};positions.set(key,site);}
    let slot;
    if(!index)for(const rep of site.rows){
      if(arraysMatch(attrs,i,vertices[rep])){slot=rep;break;}
    }
    if(slot===undefined){
      slot=vertices.length;
      vertices.push(i);geometricIds.push(site.id);
      if(!index)site.rows.push(slot);
    }
    renderIds[i]=slot;
    if(i%384===383){const wait=checkpoint();if(wait)await wait;}
  }
  const source=(i)=>renderIds[index?index[i]:i];
  const a=index?raw:compactAttributes(raw,vertices);
  const p=a.position,n=a.normal,v=p.count;
  const welded=geometricIds;
  // Render vertices preserve deliberately split normals / colors. Position
  // neighbors compare their edge curvature and agree on a linear seam if they
  // disagree, so planar facets do not open into cracks under a rotation.
  const keyFor=(a,b)=>Math.min(a,b)*v+Math.max(a,b);
  let next=v;
  const register=(a,b)=>{
    const renderKey=keyFor(a,b);
    if(edges.has(renderKey)) return;
    const key=keyFor(welded[a],welded[b]),delta=halfEdge(p,n,a,b,smooth);
    let shared=topology.get(key);
    if(!shared){shared={delta};topology.set(key,shared);}
    else if(shared.delta&&Math.hypot(...delta.map((x,k)=>x-shared.delta[k]))>.0001)shared.delta=null;
    edges.set(renderKey,{i:next++,a,b,shared});
  };
  for(let i=0;i<faces;i++){
    const j=i*3,A=source(j),B=source(j+1),C=source(j+2);
    register(A,B);register(B,C);register(C,A);
    if(i%128===127){const wait=checkpoint();if(wait)await wait;}
  }
  // At sharp taper tips a large curvature offset can move a midpoint
  // outside its source triangle in projection. Agree on flatter shared
  // edges there rather than fold an inside-out sliver or leave a pinhole.
  const uvSign=(a,b,c,axis)=>{
    const u=(axis+1)%3,w=(axis+2)%3;
    return (b[u]-a[u])*(c[w]-a[w])-(c[u]-a[u])*(b[w]-a[w]);
  };
  const signCross=(a,b,c)=>[uvSign(a,b,c,0),uvSign(a,b,c,1),uvSign(a,b,c,2)];
  const vtx=i=>[read(p,i,0),read(p,i,1),read(p,i,2)];
  const mid=(a,b,e)=>a.map((v,k)=>(v+b[k])*.5+(e.delta?.[k]??0));
  if(smooth) {
    let changed=true;
    while(changed) {
      changed=false;
      for(let i=0;i<faces;i++){
        const j=i*3,A=source(j),B=source(j+1),C=source(j+2);
        const e0=edges.get(keyFor(A,B)).shared,e1=edges.get(keyFor(B,C)).shared,e2=edges.get(keyFor(C,A)).shared;
        if(e0.delta||e1.delta||e2.delta){
          const a=vtx(A),b=vtx(B),c=vtx(C);
          const signs=signCross(a,b,c);
          const area=signs[0]**2+signs[1]**2+signs[2]**2;
          const axis=signs.reduce((max,v,k)=>Math.abs(v)>Math.abs(signs[max])?k:max,0), sign=signs[axis];
          if(Math.abs(sign)>1e-10){
            const ab=mid(a,b,e0),bc=mid(b,c,e1),ca=mid(c,a,e2);
            const ratio=(x,y,z)=>Math.min(uvSign(x,y,z,axis)/sign,
              signCross(x,y,z).reduce((sum,v,i)=>sum+v*signs[i],0)/area);
            if(Math.min(ratio(a,ab,ca),ratio(b,bc,ab),ratio(c,ca,bc),ratio(ab,bc,ca))<.035){
              e0.delta=e1.delta=e2.delta=null;changed=true;
            }
          }
        }
        if(i%128===127){const wait=checkpoint();if(wait)await wait;}
      }
    }
  }
  const smaller=new Uint8Array(faces);
  let small=0;
  for(let i=0;i<faces;i++)if(takeSmall()){smaller[i]=1;small++;}
  const count=next+2*faces-small;
  const outputs=Object.fromEntries(Object.entries(a).map(([k,x])=>{
    const array=new x.array.constructor(count*x.itemSize);array.set(x.array);
    return [k,new T.BufferAttribute(array,x.itemSize,x.normalized)];
  }));
  const out=new T.BufferGeometry();
  const resultIds=new (count>65535?Uint32Array:Uint16Array)((8*faces-2*small)*3);
  const columns=Object.values(outputs);
  const mixVertex=(id,a,b,c,delta)=>{
    const isEdge=c<0;
    for(const attr of columns){
      const {array,itemSize}=attr,m=itemSize*id;
      const A=a*itemSize,B=b*itemSize,C=c*itemSize;
      for(let k=0;k<itemSize;k++)
        array[m+k]=isEdge?(array[A+k]+array[B+k])/2:(array[A+k]+array[B+k]+array[C+k])/3;
    }
    const m=id*3,p=outputs.position.array,n=outputs.normal.array;
    const len=Math.hypot(n[m],n[m+1],n[m+2]);
    if(len)for(let k=0;k<3;k++)n[m+k]/=len;
    if(delta)for(let k=0;k<3;k++)p[m+k]+=delta[k];
  };
  let j=0;
  for(const {i,a,b,shared} of edges.values()){
    mixVertex(i,a,b,-1,shared.delta);
    if(j++%160===159){const wait=checkpoint();if(wait)await wait;}
  }
  let cursor=0;
  const emit=(a,b,c)=>{resultIds[cursor++]=a;resultIds[cursor++]=b;resultIds[cursor++]=c;};
  const split=(a,b,c,offset)=>{
    const center=next++;
    mixVertex(center,a,b,c,offset);
    emit(a,b,center);emit(b,c,center);emit(c,a,center);
  };
  const dist=(a,b)=>Math.hypot(read(outputs.position,a,0)-read(outputs.position,b,0),read(outputs.position,a,1)-read(outputs.position,b,1),read(outputs.position,a,2)-read(outputs.position,b,2));
  for(let i=0;i<faces;i++){
    const j=i*3,A=source(j),B=source(j+1),C=source(j+2),
      ab=edges.get(keyFor(A,B)).i,bc=edges.get(keyFor(B,C)).i,ca=edges.get(keyFor(C,A)).i;
    const abL=dist(A,B),bcL=dist(B,C),caL=dist(C,A);
    const px=(read(p,A,0)+read(p,B,0)+read(p,C,0))/3,
          py=(read(p,A,1)+read(p,B,1)+read(p,C,1))/3,
          pz=(read(p,A,2)+read(p,B,2)+read(p,C,2))/3;
    const amplitude=Math.min(.0075,Math.min(abL,bcL,caL)*.10)*relief;
    // Uneven thickness on cuticle, but keep glows and hard machined panels
    // clean. Low amplitude and no silhouette displacement on exposed edges.
    const ridge=amplitude*(.55+.45*Math.sin(29*px+41*py+53*pz));
    const pa=vtx(A),pb=vtx(B),pc=vtx(C), f=signCross(pa,pb,pc), norm=Math.hypot(...f)||1;
    const rise=ridge?f.map(v=>v*ridge/norm):null;
    const nearRise=rise?.map(v=>v*.52);
    split(ab,bc,ca,rise);
    const flank=smaller[i]?-1:abL>=bcL&&abL>=caL?0:bcL>=caL?1:2;
    const emitCorner=(which,a,b,c)=>which===flank?split(a,b,c,nearRise):emit(a,b,c);
    emitCorner(0,A,ab,ca);emitCorner(1,B,bc,ab);emitCorner(2,C,ca,bc);
    if(i%64===63){const wait=checkpoint();if(wait)await wait;}
  }
  if(next!==count||cursor!==resultIds.length)throw new Error('Portrait refinement count mismatch');
  for(const [k,data] of Object.entries(outputs))out.setAttribute(k,data);
  out.setIndex(new T.BufferAttribute(resultIds,1));
  return out;
}

function prepAccent(source,color){
  const count=source.attributes.position.count, colors=new Uint16Array(count*3);
  const rgb=new T.Color(color).toArray().map(x=>Math.round(65535*x));
  for(let i=0;i<count;i++)colors.set(rgb,i*3);
  for(const k of Object.keys(source.attributes))if(k!=='position'&&k!=='normal')source.deleteAttribute(k);
  source.setAttribute('color',new T.BufferAttribute(colors,3,true));
  return source;
}

export async function ultraDossierModelAsync(kind,base,{
  sliceMs=2.25,stale=()=>false,now=()=>performance.now(),
  yieldWork=()=>globalThis.scheduler?.yield?.()??new Promise(ok=>setTimeout(ok,0)),onSlice=null,
}={}){
  const options={sliceMs,stale,now,yieldWork,onSlice};
  const r4=await polishedDossierModelAsync(kind,base,options);
  const accents=[],own=new Set(),geometries={};
  let start=now();
  const check=()=>{if(stale())throw new Error('Portrait superseded');};
  const checkpoint=()=>{
    const ms=now()-start;
    if(ms<sliceMs)return null;
    onSlice?.(ms);
    return Promise.resolve(yieldWork()).then(()=>{check();start=now();});
  };
  try{
    check();
    for(const [color,make] of detailJobs(kind)){
      const g=prepAccent(make(),color);
      accents.push(g);own.add(g);
      const wait=checkpoint();if(wait)await wait;
    }
    const source=Object.entries(r4.geometries).filter(([id,g])=>r4.materials[id.split(':')[0]]&&g?.attributes?.position);
    const r4Triangles=source.reduce((s,[,g])=>s+faceCount(g),0),target=r4Triangles*8;
    const accentTriangles=accents.reduce((s,g)=>s+faceCount(g),0);
    if(!r4Triangles||target>DOSSIER_ULTRA_MAX_TRIANGLES||accentTriangles%2||accentTriangles>r4Triangles*2)throw new Error('Invalid dossier topology budget');
    const smallPerFull=accentTriangles/2/r4Triangles;
    let ordinal=0,small=0;
    const takeSmall=()=>{
      const goal=Math.floor(++ordinal*smallPerFull+1e-7);
      if(goal<=small)return false;
      small=goal;return true;
    };
    for(const [id,g] of source){
      const m=r4.materials[id.split(':')[0]],smooth=!m.transparent&&(!m.isMeshBasicMaterial||id==='studioLight');
      const relief=m.isMeshBasicMaterial||m.transparent?0:
        (ORGANIC.has(kind)?(id==='hull'||id==='studioDetail'?1:.25):.12);
      const refined=await refineGeometry(g,{smooth,relief,takeSmall,checkpoint});
      geometries[id]=refined;own.add(refined);
      const wait=checkpoint();if(wait)await wait;
    }
    if(accents.length) {
      const dense=geometries.studioDetail;
      if(!dense)throw new Error('Dossier model has no accent batch');
      const merged=mergeGeometries([dense,...accents]);
      if(!merged)throw new Error('Dossier accent batch merge failed');
      geometries.studioDetail=merged;own.add(merged);
      for(const g of [dense,...accents]){g.dispose();own.delete(g);}
    }
    if(Object.values(geometries).reduce((s,g)=>s+faceCount(g),0)!==target)throw new Error('Dossier triangle total mismatch');
    onSlice?.(now()-start);check();
    let disposed=false;
    return {geometries,materials:r4.materials,maxTriangles:DOSSIER_ULTRA_MAX_TRIANGLES,triangles:target,
      r4Triangles,accentTriangles,dispose(){
        if(disposed)return;disposed=true;
        for(const g of own)g.dispose();
        r4.dispose();
      }};
  }catch(e){
    for(const g of own)g.dispose();
    r4.dispose();
    throw e;
  }
}
