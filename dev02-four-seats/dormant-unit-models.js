// Original diagnostic meshes: silhouettes are designed for the field camera.
// The four seat colors are trim, not skin or body plating.
import * as T from 'three';
import {mergeGeometries} from '../vendor/addons/utils/BufferGeometryUtils.js';
function builder(quality){
 const groups={hull:[],dark:[],lamp:[],seatPrimary:[],seatSecondary:[]};
 const radial=quality==='high'?10:6;
 const part=(key,g,x,y,z,rx=0,ry=0,rz=0)=>{
   g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
   if(g.index){const old=g;g=g.toNonIndexed();old.dispose();}
   groups[key].push(g);
 };
 const box=(k,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>part(k,new T.BoxGeometry(w,h,d),x,y,z,rx,ry,rz);
 const oval=(k,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>part(k,new T.SphereGeometry(1,radial,quality==='high'?7:4).scale(w,h,d),x,y,z,rx,ry,rz);
 const limb=(k,a,b,root,tip)=>{
   const A=new T.Vector3(...a), B=new T.Vector3(...b), v=B.clone().sub(A);
   const geo=new T.CylinderGeometry(tip,root,v.length(),radial,1);
   geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));
   part(k,geo,...A.add(B).multiplyScalar(.5).toArray());
 };
 return {box,oval,limb,merge:()=>Object.fromEntries(Object.entries(groups).filter(([,g])=>g.length).map(([k,g])=>{
   const m=mergeGeometries(g);g.forEach(x=>x.dispose());return [k,m];
 }))};
}
export function dormantGeometry(kind,quality){
 const {box,oval,limb,merge}=builder(quality);
 if(kind==='zergling'){
   oval('hull',0,.38,-.14,.3,.27,.59,-.16);
   oval('dark',0,.22,.01,.24,.15,.43);
   oval('hull',0,.32,.48,.23,.21,.28,.2);
   limb('hull',[0,.33,-.52],[0,.29,-.85],.14,.08);
   limb('dark',[0,.29,-.85],[.14,.41,-1.01],.08,.015);
   for(const s of [-1,1]){
     for(const z of [-.36,.26]){
       limb('dark',[s*.2,.35,z],[s*.42,.24,z-.08],.102,.08);
       limb('hull',[s*.42,.24,z-.08],[s*.49,.06,z+.12],.08,.04);
     }
     limb('lamp',[s*.13,.33,.61],[s*.18,.22,.84],.074,0);
     limb('dark',[s*.21,.43,-.34],[s*.30,.58,-.18],.085,.02);
     oval('seatPrimary',s*.19,.49,-.28,.09,.052,.26);
     oval('seatSecondary',s*.17,.42,.60,.038,.038,.053);
   }
 }else if(kind==='goliath'){
   box('hull',0,1.02,-.05,.71,.48,.63);
   box('dark',0,1.25,.18,.49,.23,.37,-.17);
   box('lamp',0,1.245,.383,.33,.07,.045);
   for(const s of [-1,1]){
     box('hull',s*.61,1.14,-.19,.35,.34,.57,.2);
     box('seatPrimary',s*.61,1.32,-.15,.24,.035,.40,.2);
     box('seatSecondary',s*.56,1.04,.126,.16,.05,.04);
     for(const x of [.52,.68])limb('dark',[s*x,1.17,.025],[s*x,1.33,.388],.047,.047);
     limb('dark',[s*.26,.87,-.07],[s*.39,.54,.07],.14,.14);
     box('hull',s*.39,.47,.13,.29,.33,.27,-.10);
     limb('dark',[s*.39,.45,.13],[s*.35,.14,-.11],.12,.105);
     box('hull',s*.35,.09,.01,.31,.15,.48);
     limb('dark',[s*.29,.95,.225],[s*.29,.91,.77],.084,.061);
   }
 }else if(kind==='vulture'){
   oval('hull',0,.36,-.23,.31,.18,.61);
   oval('dark',0,.59,-.13,.15,.24,.17,-.30);
   oval('hull',0,.76,-.035,.122,.13,.119);
   box('lamp',0,.76,.071,.155,.048,.026);
   for(const s of [-1,1]){
     limb('hull',[s*.24,.35,-.42],[s*.30,.31,.18],.16,.11);
     limb('dark',[s*.30,.31,.18],[s*.23,.30,1.03],.11,.015);
     box('seatPrimary',s*.278,.465,-.25,.15,.055,.36,.10);
     box('seatSecondary',s*.33,.348,-.65,.09,.075,.03);
     oval('lamp',s*.235,.333,-.64,.088,.094,.024);
   }
 }else throw new RangeError('Unknown test model: '+kind);
 return merge();
}
export function dormantMaterials(kind,primary,secondary){
 const color={zergling:[0x85484b,0x392533,0xf9dfac],goliath:[0x566473,0x27343d,0x8fe8f3],vulture:[0x787883,0x312d36,0xffb764]}[kind];
 if(!color)return null;
 return Object.fromEntries(['hull','dark','lamp','seatPrimary','seatSecondary'].map((key,i)=>[key,new T.MeshStandardMaterial({
   color:[...color,primary,secondary][i],metalness:i<2&&kind!=='zergling'?.44:.03,roughness:.56,
 })]));
}
