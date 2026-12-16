// Terran miniature atelier. +Z is forward. Art only: lengths are mesh-local.
// Broad jobs: marine = asymmetrical infantry; firebat = twin pressure suit;
// wraith = swept fork, valkyrie = transverse double magazine, BC = hammer prow.
import * as THREE from 'three';
import {mergeGeometries} from '../vendor/addons/utils/BufferGeometryUtils.js';

const B=(x,y,z,w,h,d,tilt=0,bank=0)=>new THREE.BoxGeometry(w,h,d).rotateY(tilt).rotateZ(bank).translate(x,y,z);
const D=(x,y,z,rx,ry,rz,hq)=>new THREE.SphereGeometry(1,hq?12:8,hq?7:5).scale(rx,ry,rz).translate(x,y,z);
const tube=(a,b,rA,rB,n=8)=>{
  const axis=new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a));
  const mid=new THREE.Vector3().fromArray(a).addScaledVector(axis,.5);
  const g=new THREE.CylinderGeometry(rB,rA,axis.length(),n,1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize()));
  return g.translate(mid.x,mid.y,mid.z);
};
// Eight-sided cross sections, from narrow stern to nose. Folded shoulders catch
// real lighting (unlike outlines); no per-instance texture, decals, or new calls.
// Optional eight-bit masks remove side quads known to lie wholly inside the
// neighbouring opaque solids. Never weld or move any exposed vertex.
function loft(rings,covered=[]){
  const sides=[];
  for(const [x,y,z,w,h] of rings){
    sides.push([[-.66,1],[.66,1],[1,.34],[.84,-.64],[.43,-1],[-.43,-1],[-.84,-.64],[-1,.34]].map(([u,v])=>[x+u*w,y+v*h,z]));
  }
  const p=[],tri=(a,b,c)=>p.push(...a,...b,...c);
  for(let k=1;k<sides.length;k++){
    const a=sides[k-1],b=sides[k];
    for(let i=0;i<8;i++){
      if ((covered[k-1]??0)&(1<<i)) continue;
      const j=(i+1)%8;tri(a[i],b[i],b[j]);tri(a[i],b[j],a[j]);
    }
  }
  const a=sides[0],b=sides[sides.length-1];for(let j=1;j<7;j++){tri(a[0],a[j],a[j+1]);tri(b[0],b[j+1],b[j]);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));return g;
}
// Left/right wing mirror without inverting normals (all coordinates are positive
// shell widths; each station has its own swept section center).
const mirrorMask=m=>(m&1)|((m&0x02)<<6)|((m&0x04)<<4)|((m&0x08)<<2)|(m&0x10)|((m&0x20)>>2)|((m&0x40)>>4)|((m&0x80)>>6);
const mirrored=(s,base,covered)=>loft(base.map(([x,...rest])=>[s*x,...rest]),s>0?covered:covered?.map(mirrorMask));
// For an unmasked octagonal loft, every ring pair contributes two faces
// per side (top pair first), followed by the two end caps.
function splitLoftTop(g,ringCount){
  const facesPerRingPair=8*2,totalSideFaces=(ringCount-1)*facesPerRingPair;
  const groups=[[],[]];
  for(let i=0;i<g.attributes.position.count/3;i++){
    groups[+(i<totalSideFaces&&i%facesPerRingPair<2)].push(i);
  }
  return groups.map(indices=>{
    const layer=new THREE.BufferGeometry();
    for(const [attr,src] of Object.entries(g.attributes)){
      const stride=3*src.itemSize, values=new Float32Array(indices.length*stride);
      indices.forEach((i,j)=>values.set(src.array.subarray(i*stride,(i+1)*stride),j*stride));
      layer.setAttribute(attr,new THREE.BufferAttribute(values,src.itemSize));
    }
    return layer;
  });
}
function marine(o,h){
  // Coffered sternum, tucked hips and articulated greaves instead of a torso cube.
  o.hull.push(loft([[0,1.125,-.224,.253,.185],[0,1.124,-.095,.326,.254],[0,1.125,.165,.310,.219],[0,1.165,.278,.228,.138]]));
  o.dark.push(loft([[0,.81,-.15,.198,.108],[0,.805,.094,.239,.115],[0,.83,.171,.151,.077]]),
    loft([[0,1.111,-.441,.167,.203],[0,1.122,-.309,.241,.242],[0,1.10,-.168,.209,.221]]));
  for(const s of [-1,1]){
    o.dark.push(tube([s*.181,.775,0],[s*.249,.396,-.029],.123,.106,h?9:7),
      tube([s*.24,.405,-.019],[s*.258,.13,-.036],.103,.097,h?9:7),
      tube([s*.463,1.26,.047],[s*.425,.957,.132],.126,.117,h?9:7));
    o.hull.push(loft([[s*.256,.129,-.163,.108,.102],[s*.26,.125,.009,.145,.121],[s*.263,.096,.25,.14,.092]]),
      loft([[s*.185,.599,-.08,.094,.133],[s*.208,.607,.023,.123,.146],[s*.214,.593,.118,.096,.101]]));
  }
  o.dark.push(tube([.422,.959,.13],[.221,.997,.31],.102,.081),
    tube([-.405,.964,.141],[.110,.977,.486],.099,.074),B(.195,1.015,.747,.092,.083,.468));
  o.lamp.push(B(-.145,1.211,.286,.085,.046,.016));
  // Closed round shoulder pauldrons + a high-positioned visor, low-set rifle.
  for(const s of [-1,1]){
    o.hull.push(D(s*.46,1.30,-.012,.265,.205,.27,h));
    // The lower latitude bands are completely inside the pauldron. Keep the
    // existing tessellation above that seam, including the angular edge.
    const accent=D(s*.46,1.42,-.022,.227,.102,.221,h);
    const exposedFaces=h?84:40;
    accent.setIndex(new THREE.BufferAttribute(accent.index.array.slice(0,exposedFaces*3),1));
    o.seatPrimary.push(accent);
    o.seatSecondary.push(B(s*.48,1.511,.035,.198,.026,.045,-s*.16));
    o.hull.push(loft([[s*.22,.44,-.116,.092,.09],[s*.235,.47,.08,.124,.14],[s*.245,.425,.202,.088,.10]]));
    o.dark.push(B(s*.245,.42,.204,.111,.037,.024));
  }
  o.hull.push(D(0,1.59,.015,.234,.222,.216,h));
  o.dark.push(loft([[0,1.628,.123,.205,.092],[0,1.607,.174,.206,.09],[0,1.595,.253,.168,.062]]));
  o.lamp.push(B(0,1.609,.255,.284,.052,.016));
  o.dark.push(B(.20,1.045,.52,.171,.165,.48));
  o.hull.push(B(.20,1.005,.54,.208,.099,.378));
  o.dark.push(tube([.2,1.012,.92],[.2,1.012,1.125],.073,.077,h?10:6));
  o.seatSecondary.push(B(0,1.807,-.018,.067,.015,.134));
  if(h){for(const z of [.417,.494,.571,.648])o.dark.push(B(.2,1.062,z,.218,.023,.026));o.hull.push(B(0,1.31,-.444,.335,.134,.086));}
}
function firebat(o,h){
  // Broad pressure harness supporting two discrete tanks and a sealed respirator:
  // it is a utility rig with pitched armour, not a second marine in tinted paint.
  o.dark.push(loft([[0,1.042,-.53,.275,.245],[0,1.037,-.288,.342,.268],[0,.986,.174,.322,.233],[0,.99,.32,.21,.172]]),
    loft([[0,.679,-.163,.239,.127],[0,.699,.094,.301,.167],[0,.682,.221,.223,.109]]));
  o.hull.push(loft([[0,1.143,-.263,.209,.193],[0,1.117,-.013,.35,.237],[0,1.064,.282,.342,.206],[0,1.028,.411,.225,.167]]),
    loft([[0,1.399,-.155,.162,.141],[0,1.465,.013,.265,.19],[0,1.457,.167,.258,.162],[0,1.394,.414,.214,.122]]));
  o.dark.push(loft([[0,1.438,.308,.227,.095],[0,1.43,.418,.226,.089],[0,1.41,.467,.175,.062]]),
    loft([[0,1.307,.315,.148,.107],[0,1.317,.471,.102,.098],[0,1.287,.504,.092,.066]]));
  o.lamp.push(B(0,1.44,.464,.298,.044,.024));
  for(const s of [-1,1]){
    o.dark.push(tube([s*.194,.667,-.09],[s*.314,.328,.037],.177,.155,h?10:7));
    o.hull.push(loft([[s*.292,.16,-.191,.133,.126],[s*.299,.139,.134,.194,.133],[s*.306,.103,.336,.178,.103]]),
      loft([[s*.28,.425,-.12,.14,.158],[s*.29,.443,.045,.171,.2],[s*.29,.409,.236,.158,.146]]));
    o.dark.push(tube([s*.475,1.11,-.031],[s*.593,.84,.384],.192,.19,h?10:7));
    o.hull.push(mirrored(s,[[.488,1.204,-.254,.129,.133],[.546,1.294,-.133,.239,.165],[.555,1.279,.137,.232,.145],[.58,1.222,.337,.182,.112]]));
    o.hull.push(tube([s*.56,.865,.225],[s*.6,.858,.852],.198,.171,h?12:8));
    o.dark.push(tube([s*.605,.858,.694],[s*.61,.854,1.11],.149,.164,h?12:8),
      tube([s*.61,.854,.991],[s*.611,.854,1.131],.19,.185,h?12:8));
    o.lamp.push(tube([s*.611,.854,1.129],[s*.611,.854,1.143],.132,.132,h?12:8));
    o.dark.push(tube([s*.611,.854,1.143],[s*.611,.854,1.147],.088,.084,h?12:8));
    o.hull.push(tube([s*.18,1.289,.429],[s*.228,1.289,.452],.061,.056,7));
  }
  // Tanks rise behind the shoulder line; recess between them stays clearly dark.
  for(const s of [-1,1]){
    // Splay the twin fuel bottles away from the neck; leave the hose
    // sockets fixed and place straps, caps and valves along one common axis.
    const x=s*.326;
    const tank=y=>[s*(.326+.115*(y-.77)),y,-.574-.138*(y-.77)];
    o.dark.push(tube(tank(.772),tank(1.48),.201,.219,h?12:8),tube([x,.809,-.572],[s*.517,.799,-.376],.083,.077,h?9:7),tube([s*.517,.799,-.376],[s*.573,.808,.253],.077,.072,h?9:7));
    o.hull.push(tube(tank(.911),tank(1.55),.192,.207,h?12:8),D(...tank(1.55),.204,.159,.197,h));
    o.seatSecondary.push(tube(tank(1.34),tank(1.43),.212,.215,h?12:8),tube(tank(1.69),tank(1.72),.083,.078,h?10:7));
    o.seatPrimary.push(loft([[s*.57,1.427,-.247,.095,.035],[s*.57,1.486,-.086,.178,.035],[s*.57,1.483,.161,.169,.035],[s*.58,1.432,.31,.107,.025]]));
    o.dark.push(loft([[s*.60,.962,.407,.161,.104],[s*.601,.997,.617,.168,.094],[s*.602,.974,.889,.146,.06]]));
    o.hull.push(loft([[s*.60,1.023,.445,.12,.063],[s*.601,1.056,.641,.139,.051],[s*.602,1.014,.849,.119,.041]]));
    // Two warm pilot-light rails distinguish this pressure suit from the
    // Marine's single cool visor when seen from above. Reuse each barrel's
    // trim box and the existing lamp material; tank straps retain seat color.
    o.lamp.push(B(s*.602,1.106,.643,.107,.023,.246));
    if(h){for(const z of [.50,.573,.728,.8])o.dark.push(B(s*.602,1.079,z,.21,.027,.022));}
  }
}
function wraith(o,h){
  // Cockpit stands proud of the silhouette; tandem booms carry swept fork fins.
  o.hull.push(loft([[0,.402,-.82,.14,.143],[0,.405,-.46,.255,.197],[0,.418,.002,.276,.222],[0,.415,.624,.171,.139],[0,.398,1.115,.021,.028]]));
  o.dark.push(loft([[0,.57,-.15,.093,.034],[0,.604,.105,.152,.105],[0,.536,.48,.142,.102],[0,.484,.691,.052,.034]]));
  o.lamp.push(loft([[0,.654,.043,.065,.013],[0,.678,.134,.122,.039],[0,.592,.433,.109,.03],[0,.543,.515,.052,.012]]));
  for(const s of [-1,1]){
    o.hull.push(mirrored(s,[[.53,.407,-1.2,.091,.084],[.525,.412,-.915,.135,.13],[.51,.399,-.31,.109,.087],[.498,.39,.115,.051,.054]]));
    o.dark.push(mirrored(s,[[.584,.752,-1.197,.03,.067],[.553,.65,-1.065,.049,.151],[.505,.466,-.721,.051,.061]]));
    o.seatPrimary.push(mirrored(s,[[.513,.38,-.316,.079,.021],[.712,.39,-.11,.127,.025],[.93,.381,.053,.109,.022],[1.003,.376,.141,.044,.017]]));
    o.seatSecondary.push(mirrored(s,[[.89,.401,-.021,.028,.01],[.965,.406,.046,.034,.012],[1.01,.396,.093,.016,.008]]));
    o.dark.push(tube([s*.528,.406,-1.228],[s*.528,.406,-1.189],.092,.091,h?10:7));
    o.lamp.push(tube([s*.528,.406,-1.236],[s*.528,.406,-1.229],.064,.060,h?10:7));
    if(h)for(const z of [-.76,-.65,-.54])o.dark.push(B(s*.526,.525,z,.123,.019,.033));
  }
}
function cruiser(o,h){
  // The chine inserts intersect the axial hull. Masks trim paired triangles
  // only when all 3 vertices of each triangle are inset behind an opaque skin.
  o.hull.push(loft([[0,.428,-1.43,.384,.182],[0,.433,-1.153,.52,.211],[0,.47,-.794,.348,.246],[0,.461,-.312,.272,.244],[0,.445,.56,.236,.21],[0,.467,.984,.383,.201]],[0x44,0,0x30,0x38,0x10]));
  o.dark.push(loft([[0,.262,-.918,.302,.111],[0,.263,-.41,.326,.134],[0,.274,.572,.303,.132],[0,.293,.992,.268,.106]]));
  for(const s of [-1,1]){
    o.hull.push(mirrored(s,[[.48,.397,-1.339,.22,.146],[.541,.407,-1.105,.238,.166],[.538,.424,-.696,.211,.156],[.471,.465,-.417,.128,.107]],[0xc0,0x80]),
      mirrored(s,[[.568,.494,.896,.086,.079],[.803,.505,1.064,.161,.155],[.818,.505,1.407,.18,.183],[.78,.448,1.708,.165,.139]]));
    o.dark.push(mirrored(s,[[.552,.52,-1.31,.132,.041],[.55,.55,-.866,.131,.046],[.534,.562,-.704,.111,.031]],[0xf8,0xfc]));
  }
  for(const [x,w] of [[-.51,.18],[0,.19],[.51,.18]]){
    o.dark.push(tube([x,.399,-1.626],[x,.407,-1.367],w,w*.87,h?11:7));
    o.lamp.push(tube([x,.399,-1.635],[x,.4,-1.627],w*.73,w*.69,h?11:7));
  }
  o.hull.push(loft([[0,.656,-.998,.193,.088],[0,.702,-.696,.278,.128],[0,.649,-.369,.239,.091],[0,.584,-.064,.122,.068]]));
  o.dark.push(B(0,.968,-.778,.16,.254,.166));
  // Cross-beam with chamfered tips, shadow cut behind each shoulder. No
  // projection wider than a hull-length/3 radius; unit collision is untouched.
  o.hull.push(loft([[0,.913,-.783,.18,.093],[0,.941,-.692,.392,.097],[0,.926,-.547,.38,.092],[0,.902,-.471,.243,.064]],[0x10,0x10,0x10]));
  o.dark.push(B(0,.964,-.486,.606,.045,.057));
  for(const s of [-1,1]){
    o.hull.push(mirrored(s,[[.405,.519,.835,.086,.068],[.541,.545,1.012,.148,.102],[.625,.544,1.32,.188,.123]],[0xe0,0xe0]));
    o.seatSecondary.push(mirrored(s,[[.805,.665,1.109,.048,.013],[.816,.689,1.263,.077,.016],[.821,.68,1.368,.072,.012]]));
    o.lamp.push(B(s*.268,.977,-.478,.131,.027,.018));
  }
  // Hammer prow split into two blocks by a forward central keel. Undercut bow,
  // stepped conning tower, diagonal deck paint, three broad stern fairings.
  o.hull.push(loft([[0,.473,.69,.37,.16],[0,.492,1.012,.62,.208],[0,.475,1.309,.774,.24],[0,.437,1.648,.792,.201],[0,.391,1.821,.604,.131]]));
  o.dark.push(loft([[0,.494,1.259,.093,.123],[0,.509,1.516,.111,.17],[0,.47,1.903,.082,.089]]));
  o.hull.push(loft([[0,.788,-.949,.155,.137],[0,.875,-.65,.267,.225],[0,.867,-.419,.221,.148],[0,.787,-.337,.119,.09]],[0x38,0x10,0x10]));
  o.dark.push(B(0,1.021,-.537,.399,.061,.249));
  o.lamp.push(B(0,1.023,-.402,.313,.04,.026));
  for(const s of [-1,1]){
    o.seatPrimary.push(mirrored(s,[[.348,.718,1.069,.064,.018],[.434,.744,1.267,.139,.02],[.499,.705,1.498,.14,.018],[.53,.655,1.619,.078,.017]]));
    o.seatSecondary.push(mirrored(s,[[.331,.751,1.243,.039,.015],[.375,.737,1.376,.053,.016],[.39,.72,1.439,.037,.012]]));
    o.hull.push(mirrored(s,[[.36,.416,-1.434,.151,.167],[.369,.466,-1.09,.197,.182],[.38,.473,-.631,.172,.152]],[0,0x0c]));
    o.dark.push(B(s*.657,.498,1.784,.177,.06,.052));
    if(h){for(const z of [-1.255,-1.124,-.994,-.862])o.dark.push(B(s*.362,.641,z,.20,.022,.045));for(const z of [.03,.39,.743])o.hull.push(B(s*.51,.563,z,.134,.083,.219));}
  }
}
function valkyrie(o,h){
  // In contrast to the dogfighter, the outer hulls are boxy, independent racks.
  // Hooded pod fronts frame (and do not cover) the existing 2x2 tube mouths.
  for(const s of [-1,1]){
    o.hull.push(mirrored(s,[[.94,.546,.366,.306,.114],[.95,.553,.765,.341,.102],[.946,.586,1.00,.332,.07],[.943,.584,1.196,.285,.036]]));
    o.dark.push(mirrored(s,[[1.20,.48,.58,.055,.126],[1.232,.453,1.056,.066,.171],[1.216,.417,1.195,.044,.102]]));
    // Two broad squadron panels are easier to read than a bright pinstripe
    // on ivory. Reassign the panel's existing faceted edges to graphite;
    // the original top triangles still take primary/secondary seat colors.
    const profile=[[.908,.728,-.609,.105,.023],[.926,.755,-.429,.218,.026],[.954,.745,-.017,.218,.019],[.953,.725,.238,.132,.022]];
    const patch=mirrored(s,profile),[graphite,paint]=splitLoftTop(patch,profile.length);
    o.dark.push(graphite);o.seatPrimary.push(paint);patch.dispose();
    o.seatSecondary.push(B(s*.952,.767,.052,.180,.015,.062));
    o.hull.push(mirrored(s,[[1.10,.63,-.997,.039,.169],[1.06,.65,-.778,.062,.226],[1.022,.523,-.536,.071,.115]]));
    if(h)for(const z of [.446,.568,.69])o.dark.push(B(s*.943,.667,z,.395,.025,.029));
  }
  o.dark.push(loft([[0,.848,-.636,.194,.10],[0,.936,-.39,.247,.135],[0,.89,-.178,.222,.072],[0,.837,-.062,.149,.044]]));
  o.lamp.push(loft([[0,.987,-.426,.134,.019],[0,.992,-.36,.198,.035],[0,.921,-.201,.164,.031],[0,.904,-.172,.137,.016]]));
}
const forms={marine,firebat,wraith,battlecruiser:cruiser,valkyrie};
function prepare(g,colored){
  const out=g.index?g.toNonIndexed():g.clone();
  if(colored&&!out.getAttribute('color')){
    const a=out.getAttribute('normal'),v=new Float32Array(a.count*3);
    for(let i=0;i<a.count;i++){const shade=.78+.22*Math.max(0,a.getY(i));v[i*3]=v[i*3+1]=v[i*3+2]=shade;}
    out.setAttribute('color',new THREE.BufferAttribute(v,3));
  }else if(!colored&&out.getAttribute('color'))out.deleteAttribute('color');
  return out;
}
export function terranPolish(kind,quality,base){
  if(!forms[kind])return base;
  const additions={hull:[],dark:[],lamp:[],seatPrimary:[],seatSecondary:[]};
  forms[kind](additions,quality==='high');
  const result={hull:base.hull,...base};
  for(const [key,parts] of Object.entries(additions)){
    if(!parts.length)continue;
    const original=base[key],replace=kind==='marine'||kind==='firebat'||kind==='battlecruiser',colored=!!original?.getAttribute('color');
    const staged=(original&&!replace?[original,...parts]:parts).map(g=>prepare(g,colored));
    try{result[key]=mergeGeometries(staged,false);}finally{for(const temporary of [...staged,...parts])temporary.dispose();}
  }return result;
}
