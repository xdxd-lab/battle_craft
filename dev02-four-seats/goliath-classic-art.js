// Original mesh; the Brood War/2009 Alan Schezar shape is visual reference only.
// Coordinates are +Z forward, Y up. Five material batches in both qualities.
import * as T from 'three';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';

export function classicGoliathGeometry(quality) {
  const high=quality==='high';
  const parts={hull:[],dark:[],lamp:[],seatPrimary:[],seatSecondary:[]};
  function add(p,g,x=0,y=0,z=0){
    if(g.index){const i=g;g=i.toNonIndexed();i.dispose();}
    g.deleteAttribute('uv');g.translate(x,y,z);parts[p].push(g);
  }
  // Chamfered horizontal cross sections, given bottom to top. Broad facets
  // remain deliberate at battlefield size instead of micro-beveling everything.
  function armor(p,levels,yaw=0){
    const pts=levels.map(([x,y,z,w,d,c])=>[
      [-w+c,-d],[w-c,-d],[w,-d+c],[w,d-c],[w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c]
    ].map(([u,v])=>[x+u*Math.cos(yaw)+v*Math.sin(yaw),y,z-u*Math.sin(yaw)+v*Math.cos(yaw)])).flat(2);
    const idx=[];
    for(let r=0;r<levels.length-1;r++)for(let j=0;j<8;j++){
      const a=r*8+j,b=r*8+(j+1)%8;idx.push(a,a+8,b,a+8,b+8,b);
    }
    for(let i=1;i<7;i++){
      const s=(levels.length-1)*8;idx.push(0,i,i+1,s,s+i+1,s+i);
    }
    let g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);
    const flat=g.toNonIndexed();g.dispose();g=flat;g.computeVertexNormals();add(p,g);
  }
  function block(p,w,h,d,x,y,z,yaw=0,tilt=0){
    add(p,new T.BoxGeometry(w,h,d).rotateX(tilt).rotateY(yaw),x,y,z);
  }
  function beam(p,a,b,w,d) {
    const v=new T.Vector3(...a),t=new T.Vector3(...b),dir=t.clone().sub(v);
    add(p,new T.BoxGeometry(w,dir.length(),d).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())),...v.lerp(t,.5).toArray());
  }
  function tube(p,a,b,r0,r1,n=high?8:6,open=false){
    const v=new T.Vector3(...a),t=new T.Vector3(...b),dir=t.clone().sub(v);
    add(p,new T.CylinderGeometry(r1,r0,dir.length(),n,1,open).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())),...v.lerp(t,.5).toArray());
  }
  function zRing(p,x,y,z,r,i,n=high?8:6){
    const a=[],idx=[];
    for(let k=0;k<n;k++){
      const c=Math.cos(k/n*Math.PI*2),s=Math.sin(k/n*Math.PI*2);
      a.push(x+r*c,y+r*s,z,x+i*c,y+i*s,z);
      const l=k*2,j=(l+2)%(n*2);idx.push(l,j,l+1,j,j+1,l+1);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setIndex(idx);g.computeVertexNormals();add(p,g);
  }
  // Low dark belly with a sloped cockpit, based on the classic firing silhouette.
  block('dark',.55,.20,.50,0,.80,-.16);
  armor('hull',[[0,.92,-.12,.324,.38,.095],[0,1.20,-.15,.397,.49,.095],[0,1.45,-.225,.318,.32,.089]]);
  // Make the canopy read from above rather than as a thin yellow face slit.
  armor('dark',[[0,1.15,.257,.242,.11,.041],[0,1.28,.224,.266,.17,.064],[0,1.428,.026,.214,.14,.053]]);
  const panes=high?[-.069,.069]:[0];
  for(const x of panes)block('lamp',high?.108:.233,.013,.182,x,1.331,.329,0,.645);
  block('seatSecondary',.19,.030,.059,0,1.448,-.105);
  for(const s of [-1,1]){
    // Wide hips feeding a backwards knee and a forward, splayed shoe.
    beam('dark',[s*.27,.84,-.20],[s*.50,.60,-.28],.25,.26);
    beam('hull',[s*.36,.76,-.20],[s*.50,.51,-.36],.24,.29);
    beam('dark',[s*.50,.54,-.30],[s*.50,.21,.17],.18,.26);
    beam('hull',[s*.53,.46,-.21],[s*.52,.18,.24],.22,.25);
    block('seatSecondary',.15,.082,.14,s*.54,.39,-.102,0,-.27);
    const toe=s*.49;
    armor('dark',[[toe,.022,.245,.237,.36,.071],[toe,.149,.245,.247,.37,.071]],s*.17);
    armor('hull',[[toe,.145,.22,.193,.36,.084],[toe,.265,.143,.161,.217,.047]],s*.20);
    if(high){
      block('dark',.024,.022,.196,toe,.251,.350,s*.17);
      beam('seatSecondary',[s*.58,.25,.17],[s*.595,.247,.379],.062,.022);
      beam('hull',[s*.416,.24,.045],[s*.48,.465,-.25],.025,.035);
      block('dark',.025,.11,.11,s*.608,.517,-.261);
    }
    // Both shoulders have the outer missile pack and a distinct inner gun.
    // No centre chin gun; negative space makes the pair legible.
    block('dark',.31,.23,.34,s*.468,1.15,-.09);
    armor('hull',[[s*.64,1.055,-.215,.137,.257,.061],[s*.668,1.282,-.194,.188,.306,.076],[s*.631,1.471,-.255,.148,.206,.058]]);
    armor('seatPrimary',[[s*.646,1.456,-.236,.135,.171,.047],[s*.636,1.502,-.250,.111,.151,.040]]);
    block('dark',.258,.157,.058,s*.664,1.269,.126,0,.145);
    if(high){
      for(const t of [-1,1]){
        const x=s*.676+t*.054;
        zRing('seatSecondary',x,1.282,.158,.043,.031,6);
      }
      for(const z of [-.31,-.244,-.178])block('dark',.025,.055,.033,s*.845,1.355,z);
      block('seatSecondary',.095,.016,.058,s*.639,1.509,-.280);
    }else block('seatSecondary',.128,.020,.017,s*.676,1.304,.158);
    const gunX=s*.455,gunY=1.207;
    tube('hull',[gunX,gunY,.155],[gunX,gunY,.401],.112,.094,high?6:4);
    tube('dark',[gunX,gunY,.34],[gunX,gunY,.883],.071,.066,high?8:6,true);
    tube('hull',[gunX,gunY,.772],[gunX,gunY,.918],.093,.086,high?8:6,true);
    zRing('hull',gunX,gunY,.919,.086,.051);
    tube('dark',[gunX,gunY,.87],[gunX,gunY,.908],.050,.050,high?8:6);
    if(high){
      tube('hull',[gunX,gunY,.498],[gunX,gunY,.546],.079,.079,8,true);
      block('dark',.109,.016,.155,s*.217,1.452,-.342);
    }
  }
  if(high){
    // Field-sized maintenance details. No extra textures or new batches.
    for(const z of [-.40,-.34,-.28])block('dark',.195,.012,.025,0,1.456,z);
    // Optional close-up cue from the licensed modern miniature: paired short
    // aerials. The classic JPEG does not resolve an antenna count.
    for(const s of [-1,1]){
      tube('hull',[s*.193,1.435,-.371],[s*.197,1.484,-.379],.043,.026,5);
      tube('dark',[s*.197,1.476,-.380],[s*.224,1.618,-.437],.021,.012,5);
    }
  }
  return Object.fromEntries(Object.entries(parts).map(([p,geos])=>{
    const mesh=mergeGeometries(geos);geos.forEach(g=>g.dispose());return [p,mesh];
  }));
}
