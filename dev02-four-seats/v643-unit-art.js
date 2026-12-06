// Original BattleCraft meshes, +Z forward. Goliath and Zergling start from the
// v6-18 reserve silhouettes. Team chips use separate, small trim surfaces.
import * as T from 'three';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';

export const TRIO_KINDS = new Set(['corsair','goliath','zergling']);

export function trioGeometry(kind, quality, finish=true) {
  if(!TRIO_KINDS.has(kind))return null;
  const high=quality==='high', n=high?10:6, stacks=high?6:4;
  const parts={hull:[],dark:[],lamp:[],seatPrimary:[],seatSecondary:[]};
  const add=(part,g,x=0,y=0,z=0)=>{
    if(g.index){const old=g;g=g.toNonIndexed();old.dispose();}
    g.deleteAttribute('uv');
    g.translate(x,y,z);parts[part].push(g);
  };
  const box=(p,w,h,d,x,y,z,rz=0)=>add(p,new T.BoxGeometry(w,h,d).rotateZ(rz),x,y,z);
  const oval=(p,w,h,d,x,y,z,rz=0)=>add(p,new T.SphereGeometry(1,n,stacks).scale(w,h,d).rotateZ(rz),x,y,z);
  const rod=(p,a,b,r0,r1)=>{
    const from=new T.Vector3(...a),to=new T.Vector3(...b),dir=to.clone().sub(from);
    const g=new T.CylinderGeometry(r1,r0,dir.length(),n,1,false);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
    add(p,g,...from.lerp(to,.5).toArray());
  };
  // A local profile along the fore/aft axis. Closed convex rings with an
  // open gap between the hull and the forward ends of the outer wings.
  const wing=(p,rows)=>{
    const angles=high?[0,.20,.50,.80,1,1.2,1.50,1.80]:[0,.5,1,1.5];
    const k=angles.length;
    const pos=rows.flatMap(([z,x,y,w,h])=>angles.map(t=>[x+Math.cos(t*Math.PI)*w,y+Math.sin(t*Math.PI)*h,z])).flat();
    const ids=[];
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<k;j++){
      const a=i*k+j,b=i*k+(j+1)%k,c=b+k,d=a+k;
      ids.push(a,b,d,b,c,d);
    }
    for(let j=1;j<k-1;j++){
      const offset=(rows.length-1)*k;
      ids.push(0,j+1,j,offset,offset+j,offset+j+1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ids);g.computeVertexNormals();add(p,g);
  };
  if(kind==='corsair'){
    wing('hull',[[-.78,0,.31,.10,.05],[-.43,0,.37,.34,.19],[.15,0,.41,.30,.22],[.74,0,.39,.15,.12],[1.13,0,.34,.044,.03]]);
    wing('dark',[[-.33,0,.52,.095,.03],[.15,0,.59,.125,.07],[.57,0,.52,.056,.032]]);
    wing('lamp',[[-.20,0,.57,.042,.015],[.16,0,.653,.057,.014],[.45,0,.579,.025,.012]]);
    for(const s of [-1,1]){
      wing('hull',[[-.58,s*.39,.35,.15,.075],[-.17,s*.64,.42,.30,.11],[.29,s*.87,.44,.34,.10],[.70,s*1.06,.41,.20,.086],[1.09,s*1.18,.36,.061,.051],[1.24,s*1.19,.36,.025,.021]]);
      wing('dark',[[-.52,s*.47,.326,.09,.053],[-.02,s*.68,.337,.22,.057],[.55,s*.97,.341,.22,.065],[1.15,s*1.18,.34,.044,.038]]);
      wing('seatPrimary',[[-.11,s*.66,.523,.21,.018],[.31,s*.88,.539,.25,.013],[.66,s*1.06,.49,.10,.020]]);
      wing('seatSecondary',[[.43,s*.70,.503,.054,.017],[.63,s*.88,.494,.062,.019],[.9,s*1.083,.452,.029,.015]]);
      rod('lamp',[s*1.069,.418,.69],[s*1.174,.38,1.20],.039,.013);
      rod('lamp',[s*.39,.32,-.52],[s*.41,.33,-.69],.048,.026);
      if(finish&&high)rod('dark',[s*.817,.55,.16],[s*1.054,.51,.66],.016,.008);
    }
  }else if(kind==='goliath'){
    // Biped with wide box launchers and a compact one-piece chassis.
    box('dark',.81,.29,.70,0,.83,-.04);
    wing('hull',[[-.55,0,1.046,.36,.19],[-.24,0,1.082,.45,.29],[.26,0,1.119,.42,.22],[.48,0,1.103,.315,.17]]);
    box('dark',.52,.145,.11,0,1.245,.423);box('lamp',.26,.055,.05,0,1.252,.491);
    box('dark',.31,.18,.28,0,.94,.46);
    rod('dark',[0,.94,.54],[0,.94,.91],.081,.054);
    rod('lamp',[0,.94,.90],[0,.94,.921],.032,.032);
    for(const s of [-1,1]){
      box('dark',.43,.16,.61,s*.35,.105,.22);
      box('hull',.37,.15,.36,s*.35,.177,.27);
      rod('dark',[s*.37,.16,.04],[s*.43,.48,.12],.11,.14);
      rod('hull',[s*.43,.47,.10],[s*.35,.79,-.10],.14,.15);
      oval('dark',.13,.145,.13,s*.43,.475,.145);
      box('seatSecondary',.14,.13,.042,s*.43,.48,.27);
      rod('hull',[s*.387,.21,.126],[s*.38,.445,.212],.035,.041);
      box('hull',.37,.30,.71,s*.65,1.17,-.085,s*-.075);
      box('dark',.31,.225,.075,s*.65,1.185,.278);
      box('seatPrimary',.23,.039,.54,s*.65,1.335,-.081);
      for(const t of [-1,1])for(const u of [-1,1]){
        rod('dark',[s*.65+t*.075,1.185+u*.051,.304],[s*.65+t*.075,1.185+u*.051,.354],.053,.049);
      }
      rod('dark',[s*.26,1.315,-.37],[s*.31,1.56,-.40],.025,.012);
      if(finish&&high){
        for(let i=0;i<3;i++)box('dark',.027,.012,.24,s*(.23+i*.052),1.352,-.12);
        box('seatSecondary',.16,.025,.195,s*.36,.243,.38);
      }
    }
  }else{
    // Long, low runner; splayed limbs, forked climbing claws, dorsal scutes.
    oval('hull',.31,.23,.49,0,.38,-.13);
    oval('hull',.24,.215,.30,0,.354,.36);
    oval('dark',.15,.086,.30,0,.262,.57);
    rod('hull',[0,.35,-.48],[0,.29,-.85],.146,.068);
    rod('dark',[0,.29,-.85],[0,.36,-1.10],.073,.015);
    for(let i=0;i<3;i++){
      const z=-.52+i*.26,y=.56+i*.017;
      rod(i===2?'seatPrimary':'hull',[0,y,z],[0,y+.19,z-.17],.109-i*.015,.015);
    }
    for(const s of [-1,1]){
      oval('lamp',.042,.036,.028,s*.145,.466,.575);
      rod('hull',[s*.19,.42,.28],[s*.38,.35,.42],.108,.072);
      rod('dark',[s*.38,.35,.42],[s*.48,.15,.66],.070,.041);
      rod('seatSecondary',[s*.48,.15,.66],[s*.48,.07,.85],.046,.012);
      rod('hull',[s*.19,.36,-.43],[s*.40,.26,-.53],.121,.085);
      rod('dark',[s*.40,.26,-.53],[s*.56,.05,-.32],.076,.038);
      rod('hull',[s*.56,.05,-.32],[s*.60,.035,-.12],.037,.012);
      rod('seatPrimary',[s*.24,.50,-.16],[s*.33,.37,-.31],.077,.032);
      rod('dark',[s*.105,.268,.71],[s*.162,.276,.87],.034,.008);
      if(finish&&high)rod('seatSecondary',[s*.16,.479,.357],[s*.194,.513,.242],.043,.015);
    }
  }
  return Object.fromEntries(Object.entries(parts).map(([p,geos])=>{
    const merged=mergeGeometries(geos);
    geos.forEach(g=>g.dispose());return [p,merged];
  }));
}
