// Original meshes. +z is forward; y=0 is ground. Three batches per model
// (hull/dark/lamp); visual proportions do not alter movement or attack boxes.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
import { armor, hex, oct } from './detail-models.js';

const vec=a=>new THREE.Vector3(...a);
const box=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z);
const orb=(n,x,y,z,w,h,d)=>new THREE.SphereGeometry(1,n,Math.max(3,n>>1)).scale(w,h,d).translate(x,y,z);
const diamond=(x,y,z,w,h,d)=>new THREE.OctahedronGeometry(1).scale(w,h,d).translate(x,y,z);
const plate=(x,y,z,w,d,h,b)=>armor(oct,x,y,z,w,d,h,b);
const between=(a,b,r0,r1,n=7)=> {
  const p=vec(a), q=vec(b), axis=q.clone().sub(p);
  const g=new THREE.CylinderGeometry(r1,r0,axis.length(),n);
  return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize())).translate(...p.lerp(q,.5));
};
const loop=(x,y,z,r,thickness,n)=>new THREE.TorusGeometry(r,thickness,4,n).translate(x,y,z);
const join=gs=> {
  const parts=gs.map(g=>g.index?g.toNonIndexed():g);
  const merged=mergeGeometries(parts);
  for(const g of new Set([...gs,...parts]))g.dispose();
  return merged;
};
const finish=(hull,dark,lamp)=>({hull:join(hull),dark:join(dark),lamp:join(lamp)});

// Tapered sweeping horn with a flat cut at the root (hidden in the jaw).
// A narrowed profile and oriented cross section keep the tips from reading
// as two straight rods when seen from the top-down gameplay view.
function horn(points,radii,steps,sides) {
  const curve=new THREE.CatmullRomCurve3(points.map(vec));
  const frames=curve.computeFrenetFrames(steps,false),positions=[],uv=[],tris=[];
  for(let i=0;i<=steps;i++){
    const t=i/steps, f=t*(radii.length-1), j=Math.min(Math.floor(f),radii.length-2);
    const r=THREE.MathUtils.lerp(radii[j],radii[j+1],f-j), p=curve.getPointAt(t);
    for(let k=0;k<=sides;k++){
      const a=k*2*Math.PI/sides, v=p.clone()
        .addScaledVector(frames.normals[i],Math.cos(a)*r)
        .addScaledVector(frames.binormals[i],Math.sin(a)*r*.68);
      positions.push(v.x,v.y,v.z);uv.push(k/sides,t);
      if(i&&k){
        const d=i*(sides+1)+k, c=d-1, b=d-sides-1, a=b-1;
        tris.push(a,b,d,a,d,c);
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(tris);g.computeVertexNormals();
  const normal=g.getAttribute('normal'), a=new THREE.Vector3(),b=new THREE.Vector3();
  for(let i=0;i<=steps;i++){
    const j=i*(sides+1);
    a.fromBufferAttribute(normal,j).add(b.fromBufferAttribute(normal,j+sides)).normalize();
    for(const k of [j,j+sides])normal.setXYZ(k,a.x,a.y,a.z);
  }
  return g;
}

// Bright and deliberately broad: the two crystal energy edges stay legible at
// the game camera distance, with a dark gauntlet gap separating them.
function blade(s,high) {
  const profile=[[0,-.13],[.13,.08],[.17,.64],[.040,1.14],[-.085,.93],[-.115,.22]];
  const outline=s>0?profile:profile.map(([x,z])=>[-x,z]).reverse();
  const g=armor(outline,0,0,0,1,.98,high?.074:.059,high?.028:.018);
  return g.rotateX(-.21).rotateY(s*.24).translate(s*.52,.85,.47);
}

function zealot(high) {
  const n=high?10:7;
  const hull=[
    plate(0,.92,0,.48,.42,.47,.044),
    plate(0,1.282,.063,.395,.49,.18,.026),
  ];
  const dark=[orb(n,0,.77,0,.325,.19,.266),orb(n,0,1.55,.045,.225,.3,.22),
    orb(n,0,.99,-.26,.31,.40,.14)];
  const lamp=[diamond(0,1.16,.346,.128,.150,.069),
    box(.274,.057,.065,0,1.571,.239)];
  for(const s of [-1,1]){
    hull.push(plate(s*.46,1.20,-.035,.29,.62,.25,.034).rotateZ(s*.075),
      plate(s*.27,.035,.13,.27,.57,.13,.025),
      between([s*.2,.77,-.04],[s*.27,.44,.13],.14,.12,n),
      between([s*.27,.40,.12],[s*.27,.16,.09],.15,.134,n),
      between([s*.48,1.23,.02],[s*.52,.91,.43],.15,.18,n));
    dark.push(orb(n,s*.273,.421,.112,.132,.128,.139),
      between([s*.51,.918,-.04],[s*.52,.825,.52],.13,.15,n),
      between([s*.105,1.66,-.084],[s*.195,1.93,-.151],.066,.041,n));
    dark.push(between([s*.083,1.001,.286],[s*.224,1.235,.280],.068,.083,n));
    lamp.push(blade(s,high),diamond(s*.466,1.411,.081,.062,.044,.108));
    if(high){
      hull.push(plate(s*.48,1.437,-.025,.232,.43,.061,.025),
        plate(s*.26,.23,.108,.202,.31,.07,.022),
        plate(s*.19,1.485,.079,.116,.35,.095,.015));
      dark.push(box(.105,.077,.12,s*.53,.89,.62));
      lamp.push(box(.054,.092,.129,s*.232,.45,.217));
    }
  }
  return finish(hull,dark,lamp);
}

// The Firebat makes a much wider, lower silhouette than the existing Marine.
// Paired nozzles run alongside its arms; rear fuel tanks silhouette from side
// and warm luminous apertures reinforce the role without any flame billboards.
function firebat(high) {
  const n=high?12:8;
  const hull=[plate(0,.77,.008,.70,.67,.62,.065),
    plate(0,1.329,.111,.438,.46,.32,.039)];
  const dark=[plate(0,.62,-.06,.47,.53,.25,.039),box(.493,.15,.065,0,1.461,.445),
    box(.61,.49,.26,0,1.06,-.31),plate(0,.912,.32,.276,.57,.28,.028)];
  const lamp=[box(.362,.077,.042,0,1.468,.484),box(.198,.097,.063,0,1.074,.515)];
  for(const s of [-1,1]){
    hull.push(plate(s*.56,1.056,.005,.49,.73,.35,.063),
      plate(s*.31,.044,.143,.356,.625,.185,.033),
      between([s*.293,.697,0],[s*.316,.26,.097],.196,.177,n),
      between([s*.41,.722,.206],[s*.63,.818,.669],.2,.192,n),
      between([s*.24,.66,-.401],[s*.24,1.39,-.436],.149,.149,n));
    dark.push(
      between([s*.585,.865,.405],[s*.602,.85,1.047],.14,.15,n),
      between([s*.602,.85,.956],[s*.602,.852,1.146],.195,.195,n),
      between([s*.24,.674,-.402],[s*.43,.70,-.21],.084,.079,n),
      between([s*.43,.70,-.21],[s*.53,.762,.287],.076,.061,n),
      between([s*.24,1.364,-.433],[s*.24,1.465,-.44],.115,.071,n));
    lamp.push(loop(s*.602,.852,1.158,.113,.030,n),orb(n,s*.602,.852,1.151,.078,.078,.026),
      box(.144,.047,.064,s*.58,1.242,.551));
    if(high){
      dark.push(
        between([s*.24,.81,-.41],[s*.24,.893,-.416],.164,.164,n),
        between([s*.24,1.185,-.424],[s*.24,1.26,-.429],.165,.165,n),
        loop(s*.6,.852,.972,.177,.022,n));
      hull.push(plate(s*.58,1.407,-.006,.37,.53,.081,.032));
      lamp.push(box(.061,.16,.048,s*.24,1.06,-.58));
    }
  }
  return finish(hull,dark,lamp);
}

// Heavy four-legged insectoid. Broad scarab plates and forward-slung legs
// make this read as ground armour even when the pale jaws are partly hidden.
function ultralisk(high) {
  const n=high?12:8;
  const hull=[orb(n,0,.93,-.28,.92,.60,1.0),orb(n,0,1.02,.48,.83,.52,.73),
    orb(n,0,.67,.963,.56,.375,.546)];
  const dark=[orb(n,0,.63,-.21,.7,.35,1.06),orb(n,0,.49,1.295,.382,.166,.412),
    horn([[0,.87,-.93],[0,.57,-1.34],[0,.35,-1.61],[0,.32,-1.82]],[.27,.16,.061,.014],high?9:6,high?7:5)];
  const lamp=[diamond(0,.635,1.728,.068,.041,.04)];
  for(const s of [-1,1]){
    // Ivory tusks start below the face and sweep out, forward, then inward.
    lamp.push(horn([[s*.41,.554,1.116],[s*.69,.52,1.29],[s*.913,.48,1.685],[s*.866,.62,2.096],[s*.64,.825,2.348]],
      [.255,.207,.15,.061,.006],high?14:9,high?10:6),
      diamond(s*.32,.883,1.365,.091,.054,.059));
    for(const z of [-.7,.43]){
      const fore=z>0, inner=[s*.56,.83,z], knee=[s*1.046,fore?.54:.49,z+(fore?.46:-.37)];
      const paw=[s*1.16,.17,z+(fore?.51:-.49)];
      dark.push(between(inner,knee,fore?.244:.225,.178,n),between(knee,paw,.194,.157,n),
        orb(n,paw[0],.14,paw[2]+.065,.246,.138,.309));
      hull.push(orb(n,knee[0]*.834,knee[1]+.17,knee[2],.309,.277,.346));
      for(const t of high?[-1,0,1]:[-1,1]){
        const x=paw[0]+.121*t;
        dark.push(between([x,.13,paw[2]+.215],[x,.054,paw[2]+.410],.063,.009,5));
      }
    }
    for(const [z,y,w,h,d] of [[-.84,1.198,.40,.21,.388],[-.33,1.341,.45,.241,.37],[.19,1.373,.444,.197,.398],[.64,1.268,.405,.174,.345]]){
      const outline=[[0,-1],[.62,-.84],[1,-.34],[.84,.45],[.38,1],[-.41,.86],[-.69,-.29]];
      const leaf=s>0?outline:outline.map(([x,z])=>[-x,z]).reverse();
      hull.push(armor(leaf,0,0,0,w,d,h,.046).rotateZ(-s*.25).translate(s*.407,y-.12,z));
      dark.push(horn([[s*.266,y+h*.51,z-.175],[s*.474,y+h*.45,z-.104],[s*.747,y+h*.13,z+.06]],[.025,.035,.009],high?7:5,5));
    }
    if(high){
      for(const z of [-.71,-.31,.09,.46]){
        const t=z+.36;
        hull.push(between([s*.77,1.12,z],[s*(.96+.04*t),1.29,z-.234],.133,.013,6));
      }
      dark.push(orb(n,s*.45,.69,1.32,.181,.204,.234));
    }
  }
  const body=finish(hull,dark,lamp);
  for(const g of Object.values(body))g.scale(.88,.99,.90);
  return body;
}

export const v615UnitModels={
  std:{zealot:()=>zealot(false),firebat:()=>firebat(false),ultralisk:()=>ultralisk(false)},
  high:{zealot:()=>zealot(true),firebat:()=>firebat(true),ultralisk:()=>ultralisk(true)},
};

const art={
  zealot:{hull:[0xe5b858,.29],dark:[0x303a57,.16],lamp:[0x64edff,.09],roughness:.44,metalness:.35},
  firebat:{hull:[0x9f4030,.48],dark:[0x313545,.19],lamp:[0xffa831,.08],roughness:.50,metalness:.40},
  ultralisk:{hull:[0x8a523e,.29],dark:[0x482866,.16],lamp:[0xf6dfae,.11],roughness:.72,metalness:.03},
};
const materialCache=new Map();
export function v615UnitMaterials(kind,teamColor='#2d73cb'){
  const p=art[kind];
  if(!p)return null;
  const key=kind+':'+teamColor;
  if(!materialCache.has(key)){
    const team=new THREE.Color(teamColor),color=([base,weight])=>new THREE.Color(base).lerp(team,weight);
    const solid=k=>new THREE.MeshStandardMaterial({color:color(p[k]),roughness:p.roughness,metalness:p.metalness});
    materialCache.set(key,{hull:solid('hull'),dark:solid('dark'),
      lamp:new THREE.MeshBasicMaterial({color:color(p.lamp),toneMapped:false})});
  }
  return materialCache.get(key);
}
