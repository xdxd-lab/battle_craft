// New, original living-surface details. All coordinates are in model space,
// +Z faces the target. Keep wing keys hinged; no per-unit material allocation.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
const V=a=>new THREE.Vector3(...a);
const egg=(p,dim,n=7,tilt=0,turn=0)=>new THREE.SphereGeometry(1,n,Math.max(4,Math.floor(n*.64))).scale(...dim).rotateZ(tilt).rotateY(turn).translate(...p);
// Cambered shield-shaped cuticle with a curved midrib. Closed so flanks are
// visible even when turning. Sign order remains outward under mirroring.
function leaf(p,w,d,h,sweep=0,tip=.23,tilt=0,turn=0) {
  const outline=[[0,1],[.64,.68],[.97,.20],[.92,-.28],[.60,-.63],[tip,-1],[-.42,-.70],[-.82,-.35],[-1,.16],[-.63,.72]];
  const pos=[],tri=[],N=outline.length;
  for(const [x,z] of outline)pos.push(w*x+sweep*(1-z)/2,0,d*z);
  pos.push(sweep*.3,h,d*.16,sweep*.35,-h*.28,0);
  for(let i=0;i<N;i++){const j=(i+1)%N;tri.push(i,j,N,i,N+1,j);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(tri);g.computeVertexNormals();
  return g.rotateZ(tilt).rotateY(turn).translate(...p);
}
function spine(points,radii,segments,sides=5){
  const curve=new THREE.CatmullRomCurve3(points.map(V)),frames=curve.computeFrenetFrames(segments,false),pos=[],idx=[];
  for(let i=0;i<=segments;i++){let t=i/segments,k=t*(radii.length-1),j=Math.min(radii.length-2,Math.floor(k)),r=THREE.MathUtils.lerp(radii[j],radii[j+1],k-j);
    const c=curve.getPointAt(t);for(let a=0;a<sides;a++){let u=2*Math.PI*a/sides;
      const q=c.clone().addScaledVector(frames.normals[i],r*Math.cos(u)).addScaledVector(frames.binormals[i],r*Math.sin(u));pos.push(q.x,q.y,q.z);
      if(i){let b=(i-1)*sides+a,bn=(i-1)*sides+(a+1)%sides;idx.push(b,bn,bn+sides,b,bn+sides,b+sides);}
    }}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
// Preserve per-vertex bevel shading on any previous mesh when merging added
// smooth elements. These meshes do not sample textures, but keep UV uniform.
function join(parts){
  const colors=parts.some(g=>g.hasAttribute('color'));
  const list=parts.map(original=>{const g=original.index?original.toNonIndexed():original.clone();const n=g.attributes.position.count;
    if(!g.hasAttribute('uv'))g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(n*2),2));
    if(colors&&!g.hasAttribute('color'))g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(n*3).fill(1),3));
    return g;
  });
  const merged=mergeGeometries(list,false);
  for(const g of list)g.dispose();
  return merged;
}
// One thin pattern over the actual surface, not a floating team-coloured shell.
// Project a few rows per tapered strip onto the finished armor. The short ray
// distance makes sure separated parts (mandibles, claws) don't capture markings.
function surfaceY(meshes,x,z) {
  let top=-Infinity;
  for(const m of meshes){
    const p=m.attributes.position,idx=m.index;const n=idx?.count??p.count;
    for(let j=0;j<n;j+=3){
      const a=idx?idx.getX(j):j,b=idx?idx.getX(j+1):j+1,c=idx?idx.getX(j+2):j+2;
      const x0=p.getX(a),z0=p.getZ(a),bx=p.getX(b)-x0,bz=p.getZ(b)-z0,cx=p.getX(c)-x0,cz=p.getZ(c)-z0,dx=x-x0,dz=z-z0;
      const det=bx*cz-cx*bz;
      if(Math.abs(det)<1e-8)continue;
      const v=(dx*cz-cx*dz)/det,w=(bx*dz-dx*bz)/det;
      if(v>=-.00001&&w>=-.00001&&v+w<=1.00001)top=Math.max(top,p.getY(a)*(1-v-w)+p.getY(b)*v+p.getY(c)*w);
    }
  }
  return top;
}
function marking(meshes,points,width,lift=.014,segs=7){
  const curve=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,0,z)));
  const pos=[],idx=[];
  for(let i=0;i<=segs;i++){
    const t=i/segs,c=curve.getPoint(t),v=curve.getTangent(t),w=width*(.36+.64*Math.sin(Math.PI*t)**.62);
    for(let j=-1;j<=1;j++){
      const x=c.x-v.z*w*j,z=c.z+v.x*w*j;
      const y=surfaceY(meshes,x,z);
      pos.push(x,Number.isFinite(y)?y+lift:-1,z);
      if(i&&j>-1){const k=i*3+j+1;
        if([k,k-1,k-4,k-3].every(k=>pos[k*3+1]>0))idx.push(k,k-1,k-4,k,k-4,k-3);
      }
    }
  }
  if(!idx.length)return null;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
// Replace the Guardian's shell instead of layering plates over a second bulb.
// Three overlapping shell growth bands are part of the mantle's continuous
// profile, and the living team pigment is assigned to a subset of those faces.
function mantle(hi){
  const rings=[
    [-1.13,.56,.13,.12,'hull'],[-.92,.73,.55,.34,'hull'],
    [-.72,.80,.744,.48,'hull'],[-.64,.81,.826,.526,'seatPrimary'],
    [-.57,.82,.825,.50,'dark'],[-.49,.84,.87,.52,'hull'],
    [-.23,.84,.92,.56,'hull'],[-.12,.84,.943,.596,'seatPrimary'],
    [-.065,.84,.930,.562,'seatSecondary'],[.06,.84,.95,.6,'hull'],
    [.285,.79,.817,.558,'hull'],[.35,.77,.804,.548,'seatPrimary'],
    [.406,.755,.757,.492,'dark'],[.56,.71,.64,.43,'hull'],
    [.85,.59,.28,.23,'hull'],[.98,.52,.15,.12,'hull'],
  ];
  const n=hi?24:16,pos=[],ix={hull:[],dark:[],seatPrimary:[],seatSecondary:[]};
  for(let i=0;i<rings.length;i++){
    const [z,y,w,h,k]=rings[i];
    for(let j=0;j<n;j++){
      const a=j*Math.PI*2/n,s=Math.sin(a),c=Math.cos(a);
      // Serrated lips slope farther forward out at the shoulders, a softer
      // shape than straight rectangular badges. Slightly vary the three lips.
      const shoulder=Math.abs(s), upper=Math.max(0,c);
      const lip=k==='seatPrimary'?1:k==='hull'?0:.42;
      const sweep=upper*(.095*s*s+lip*(.047*shoulder-.035*Math.cos(shoulder*7)));
      const rim=lip*.014*upper*Math.sin(shoulder*8);
      // Sweep entire ring sectors together: nested shields with a lifted
      // dorsal keel, without intersecting lips or changing flank width.
      const arch=Math.sin(Math.PI*i/(rings.length-1));
      const shield=arch*upper*upper;
      pos.push(w*s,y+c*(h+rim)+.105*shield**2,z+sweep+.21*shield);
      if(!i)continue;
      const mid=(j+.5)*2*Math.PI/n;
      const dorsal=Math.cos(mid),flank=Math.abs(Math.sin(mid));
      const tint=k!== 'hull' && dorsal>.23 && flank>.25;
      const at=i*n+j,after=i*n+(j+1)%n,before=at-n,next=after-n;
      ix[tint?k:'hull'].push(before,at,after,before,after,next);
    }
  }
  const end=(rings.length-1)*n;
  for(let j=1;j<n-1;j++)ix.hull.push(0,j,j+1,end,end+j+1,end+j);
  const mesh=new THREE.BufferGeometry();
  mesh.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  mesh.setIndex(Object.values(ix).flat());mesh.computeVertexNormals();
  const out={};
  for(const [k,f] of Object.entries(ix)){const g=new THREE.BufferGeometry();
    g.setAttribute('position',mesh.attributes.position);g.setAttribute('normal',mesh.attributes.normal);
    g.setIndex(f);out[k]=g;
  }
  mesh.dispose();
  return out;
}
function makeWeb(s,f,hi,nu=hi?24:12,nv=hi?4:2){
  const pos=[],idx=[];
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
    pos.push(...f(s,i/nu,j/nv));if(i&&j){let a=i*(nv+1)+j,b=a-nv-1;
      idx.push(...(s>0?[a,b,b-1,a,b-1,a-1]:[a,b-1,b,a,a-1,b-1]));
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
// Outer elbow ahead of the thorax, then the longest finger swept sharply back.
// Sinusoidal cut-outs between the rear tips leave a bat-like flight silhouette.
function wing(s,u,v) {
  const x=.22+1.56*u, lead=.33+.48*Math.sin(Math.PI*u)-1.28*u*u;
  const chord=(1-u)*(.74+.60*Math.sin(Math.PI*u));
  // Crescent bays between the existing radial wing fingers; both the
  // ribs and membrane sample this definition, so the hinge remains intact.
  const notch=chord*.54*Math.sin(3*Math.PI*u)**2*Math.sin(Math.PI*u);
  return [s*x,.55+.22*Math.sin(Math.PI*u)+.115*u+.10*Math.sin(Math.PI*v)*Math.sin(Math.PI*u)-.11*v*Math.sin(Math.PI*u),
    lead-v*(chord-notch)];
}
function shortWing(s,u,v){
  const nose=.18+.14*Math.sin(Math.PI*u)-.33*u;
  return [s*(.18+.60*u),.50+.14*Math.sin(Math.PI*u)+.035*u-.10*v*Math.sin(Math.PI*u),nose-v*(1-u)*(.39+.26*u)];
}
// Hydralisk: concentrate detail along silhouette. Fine scale caps inside
// the shell and redundant cylinders are not individually tessellated.
function scaledHydra(high,add){
  const radial=high?7:5,long=high?14:10,legs=high?9:6,n=high?10:8;
  const orb=(p,a,x=0,z=0,facet=false)=>{const u=facet?n-2:n;
    return new THREE.SphereGeometry(1,u,high?(facet?4:6):4)
      .scale(...a).rotateZ(z).rotateX(x).translate(...p);
  };
  const S=(p,r,k=long,side=radial)=>spine(p,r,k,side);
  add('hull',
    S([[.6,.13,-1.19],[.39,.14,-1.04],[.08,.22,-.81],[-.12,.29,-.45],[0,.39,-.20],[0,.78,.02],[0,1.22,.22]],
      [.009,.13,.23,.32,.39,.35,.24]),
    orb([0,.90,.07],[.398,.51,.33],.22),orb([0,1.34,.31],[.299,.33,.39],.25),
    orb([0,1.49,.33],[.412,.31,.353],.11));
  add('dark',orb([0,.91,.30],[.25,.43,.145],.22),
    orb([0,1.296,.63],[.24,.11,.25],0,0,true),orb([0,1.51,.61],[.22,.11,.27],0,0,true));
  for(const s of [-1,1]){
    add('hull',orb([s*.27,1.28,.20],[.235,.223,.264],0,-s*.36),
      S([[s*.22,1.40,.28],[s*.375,1.55,.14],[s*.466,1.72,-.11],[s*.40,1.76,-.29]],
        [.18,.158,.096,.004],legs));
    add('dark',S([[s*.31,1.28,.26],[s*.57,1.09,.47],[s*.65,.96,.63],[s*.55,.88,.80]],
        [.14,.105,.084,.035],legs),orb([s*.183,1.47,.625],[.100,.055,.124],0,s*.26,true));
    add('lamp',orb([s*.211,1.471,.698],[.059,.020,.059],0,s*.30,true));
    add('bone',
      S([[s*.65,.96,.63],[s*.63,.88,.84],[s*.50,.93,1.015],[s*.36,1.18,1.14]],[.078,.068,.04,.002],legs),
      S([[s*.38,1.48,.19],[s*.53,1.62,.095],[s*.54,1.72,-.097]],[.077,.046,.002],legs,5));
    for(let i=0;i<(high?3:2);i++)add('bone',S(
      [[s*(.125+i*.03),1.33,.79-i*.05],[s*(.13+i*.031),1.261,.81-i*.05]],
      [.026,.002],2,4));
  }
  const crest=[[.28,.28,-.92],[.04,.43,-.68],[-.07,.49,-.42],[0,.75,-.26],[0,1.02,-.14],[0,1.23,-.01],[0,1.58,.05]];
  for(let i=0;i<crest.length;i++){
    if(!high&&i%2===0&&i!==6)continue;
    const [x,y,z]=crest[i],w=.14+i*.009;
    add('hull',leaf([x,y+.035,z],w,.15,.069,0,0,0));
    add('bone',S([[x,y+.035,z],[x,y+.13,z-.085],[x,y+.12+(i/7)*.07,z-.24]],
      [w*.37,.044,.003],high?6:4,5));
  }
  for(const j of (high?[0,1,2,3]:[0,2]))
    add('hull',orb([0,.65+j*.12,.358+j*.015],[.246-j*.017,.047,.089],.18,0,true));
}
export function zergPolish(kind,quality,base) {
  if(!['hydralisk','mutalisk','scourge','guardian','ultralisk'].includes(kind))return base;
  const hi=quality==='high',n=hi?9:6,q=hi?8:5,acc={};
  const add=(k,...g)=>(acc[k]??=[]).push(...g);
  const override=new Set();
  if(kind==='hydralisk'){
    for(const key of ['hull','dark','lamp','bone'])override.add(key);
    scaledHydra(hi,add);
  }else if(kind==='guardian'){
    for(const [key,g] of Object.entries(mantle(hi)))add(key,g);
    override.add('hull');override.add('dark');
    add('dark',egg([0,.42,-.14],[.65,.31,.8],n),egg([0,.42,.83],[.35,.19,.34],n),egg([0,.33,1.06],[.23,.16,.19],n));
  }
  for(const s of [-1,1]){
    const tag=s<0?'L':'R';
    if(kind==='hydralisk'){
      // A hood fanning away from a narrow muzzle. Rounded facets and scalloped
      // margins rather than a pair of steel pauldrons on humanoid shoulders.
      add('hull',leaf([s*.36,1.49,.28],.23,.39,.135,s*.16,s*.14,-s*.25,s*.16));
      add('bone',spine([[s*.43,1.53,.19],[s*.589,1.58,-.033],[s*.62,1.62,-.26]], [.072,.046,.004],q));
      add('dark',spine([[s*.24,1.42,.73],[s*.30,1.34,.71],[s*.28,1.28,.61]],[.041,.035,.009],q));
      for(const [i,z] of [[0,-.83],[1,-.66],[2,-.46]]){
        const x=[.19,.01,-.07][i];add('hull',leaf([x+s*.123,.30+i*.07,z],.085,.115,.064,s*.05,0,-s*.35));}
    }else if(kind==='mutalisk'){
      for(const key of ['hull','membrane','bone'])override.add(key+':'+tag);
      const points=(fn,ts)=>ts.map(t=>fn(t));
      add('membrane:'+tag,makeWeb(s,wing,hi));
      add('hull:'+tag,spine(points(t=>wing(s,t,0),[0,.25,.45,.65,.85,1]),[.112,.09,.052,.039,.025,.002],hi?14:9));
      for(const tip of [.33,.666,.975]){
        const from=tip<.4?.09:tip<.8?.32:.49;
        add('bone:'+tag,spine(points(t=>wing(s,from+(tip-from)*t,t),[0,.33,.67,1]),[.035,.027,.016,.004],q));}
      add('hull',spine([[s*.21,.60,-.55],[s*.33,.51,-.79],[s*.38,.45,-.91]],[.088,.047,.004],q));
    }else if(kind==='scourge'){
      // Replace former box lights, planar fins and cone nose with a compact
      // two-pronged living ram; a ventral charge bladder sits behind the fork.
      for(const key of ['hull','dark','lamp']){override.add(key);override.add(key+':'+tag);}
      if(s<0){add('hull',egg([0,.46,-.065],[.283,.245,.34],n),egg([0,.46,.19],[.215,.18,.17],n));
        add('dark',spine([[0,.45,-.21],[.01,.43,-.43],[.025,.37,-.55],[.05,.40,-.69]],
          [.16,.096,.041,.002],hi?6:4,4));
        add('lamp',new THREE.OctahedronGeometry(1).scale(.066,.04,.017).translate(0,.48,.348));}
      add('dark',spine([[s*.12,.45,.17],[s*.17,.46,.31],[s*.185,.49,.49],[s*.133,.53,.637]],
        [.072,.078,.046,.003],hi?6:4,4));
      // This short, ruled sail is linear through its chord: the extra
      // rows used to camber a Mutalisk wing are unnecessary here. Preserve
      // the same local hinge and the six animated material-role meshes.
      add('hull:'+tag,makeWeb(s,shortWing,hi,hi?12:8,1));
      add('dark:'+tag,spine([0,.3,.62,1].map(t=>shortWing(s,t,0)),[.056,.040,.026,.003],hi?5:4,4));
      add('lamp:'+tag,spine([[s*.25,.565,.11],[s*.41,.631,.145],[s*.53,.636,.105]],[.020,.013,.003],hi?4:3,3));
    }else if(kind==='guardian'){
      // Swing limbs, spore cradle and under-mantle feelers. Leave the upper
      // surface to the smoothly joined, layered shell.
      add('hull',spine([[s*.68,.80,-.63],[s*1.03,.53,-.59],[s*1.13,.42,-.06],[s*.98,.40,.46],[s*.66,.46,.73]],[.21,.20,.13,.045],hi?10:7,hi?7:5),
        egg([s*.23,.61,.86],[.18,.13,.16],n));
      add('dark',spine([[s*.50,.46,.53],[s*.69,.28,.84],[s*.53,.18,1.13],[s*.32,.25,1.47]],[.165,.14,.09,.006],q),
        spine([[s*.72,.45,-.20],[s*.83,.25,-.10],[s*.69,.12,.22],[s*.42,.16,.36]],[.14,.13,.082,.012],q));
    }else {
      // Torrasque's paired elytra: interlocking armor over the thorax with a
      // separate saddle ridge. The four feet and existing ivory tusks stay bare.
      add('dark',spine([[s*.38,.60,1.05],[s*.48,.70,1.12],[s*.56,.64,1.21]],[.087,.073,.032],q));
      add('hull',leaf([s*.61,1.14,.65],.154,.29,.117,s*.083,0,-s*.59,s*.14));
    }
  }
  const surface=[...(!override.has('hull')&&base.hull?[base.hull]:[]),...(acc.hull??[])];
  const paint=(k,points,w,lift)=>{const g=marking(surface,points,w,lift,hi?10:7);if(g)add(k,g);};
  for(const side of [-1,1]){
    const p=points=>points.map(([x,z])=>[side*x,z]);
    if(kind==='hydralisk'){
      // Long uneven stripe riding the curved hood; the narrow companion
      // stripe sits on a different ridge instead of putting an eye at the tip.
      paint('seatPrimary',p([[.28,.49],[.39,.26],[.39,.03],[.36,-.15]]),.065,.027);
      paint('seatSecondary',p([[.45,.31],[.485,.14],[.467,-.03]]),.03,.029);
    }else if(kind==='ultralisk'){
      // Barred markings cross the overlapping chitin segments. Distinct from
      // the nested eye-like pattern and readable as two broken dashed bands.
      paint('seatPrimary',p([[.06,.49],[.29,.41],[.54,.23],[.65,.03]]),.112,.04);
      paint('seatPrimary',p([[.06,-.10],[.29,-.20],[.53,-.38],[.64,-.59]]),.104,.039);
      paint('seatSecondary',p([[.13,-.66],[.34,-.75],[.55,-.90]]),.078,.044);
    }else if(kind==='mutalisk'){
      // Broad central stripe in the top-view saddle, rim picked out
      // by the seat accent. Keep the color off the transparent wings.
      paint('seatPrimary',p([[.035,.52],[.126,.35],[.116,.095],[.067,-.25]]),.086,.033);
      paint('seatSecondary',p([[.16,.415],[.211,.25],[.209,.052],[.148,-.14]]),.051,.036);
    }
  }
  if(kind==='scourge'){
    paint('seatPrimary',[[0,.145],[.06,.065],[.022,-.095],[.005,-.255]],.106,.027);
    paint('seatSecondary',[[-.105,.147],[-.092,.016],[-.080,-.12]],.040,.031);
  }
  const result={...base};
  for(const [k,arr] of Object.entries(acc)){
    result[k]=join(base[k]&&!override.has(k)?[base[k],...arr]:arr);
    for(const g of arr)g.dispose();
  }
  return result;
}
