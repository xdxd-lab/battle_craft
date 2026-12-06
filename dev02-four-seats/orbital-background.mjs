// Presentation-only environment selection; never use the match seed or RNG.
export const ORBITS = Object.freeze(['earth','volcanic','nebula','city']);
export const ORBIT_NAMES = Object.freeze({earth:'烽火地球',volcanic:'熔岩行星',nebula:'銀河星雲',city:'星際都市'});
export function chooseOrbit(previous, random=Math.random) {
  const choices=ORBITS.filter(x=>x!==previous);
  return choices[Math.floor(random()*choices.length)];
}
export function orbitFit(w,h) {
  const ratio=w/h;
  return ratio>=1 ? [1,1/ratio,0,(1-1/ratio)*.70] : [ratio,1,(1-ratio)*.5,0];
}

// Map viewport UV to a square plate without distorting it. Inverse sampling
// makes positive camera yaw appear as a clockwise image turn on the screen.
export function orbitTurnMatrix(w,h,az){
  const [x,y,u,v]=orbitFit(w,h), c=Math.cos(az), s=Math.sin(az);
  const ex=Math.abs(c)*x+Math.abs(s)*y, ey=Math.abs(s)*x+Math.abs(c)*y;
  const fit=1/Math.max(1,ex,ey);
  const ax=c*x*fit, bx=-s*y*fit, ay=s*x*fit, by=c*y*fit;
  const rx=ex*fit/2, ry=ey*fit/2;
  const cx=Math.max(rx,Math.min(1-rx,u+x/2));
  const cy=Math.max(ry,Math.min(1-ry,v+y/2));
  return [ax,bx,cx-(ax+bx)/2,ay,by,cy-(ay+by)/2,0,0,1];
}

// The renderer and texture loader are injected, so the async selection can be tested.
export function createOrbitalPlate(scene,canvas,{fixed,load,random=Math.random,colorSpace,followCamera=false}){
  const lock=ORBITS.includes(fixed)?fixed:null;
  let wanted=lock??chooseOrbit(null,random), active=null, quality=null, map=null, serial=0, started=false, pending=null;
  let busy=false, failed=false, angle=0;
  const fit=()=>{
    if(!map||!canvas.clientWidth||!canvas.clientHeight)return;
    if(followCamera){
      map.matrixAutoUpdate=false;
      map.matrix.set(...orbitTurnMatrix(canvas.clientWidth,canvas.clientHeight,angle));
      return;
    }
    const [x,y,u,v]=orbitFit(canvas.clientWidth,canvas.clientHeight);
    map.repeat.set(x,y); map.offset.set(u,v); map.updateMatrix();
  };
  function apply(tier){
    const target=wanted;
    const key=target+':'+tier;
    if(active===target&&quality===tier){
      if(busy){++serial;busy=false;pending=null;}
      return Promise.resolve();
    }
    if(pending?.key===key)return pending.promise;
    const rev=++serial;
    busy=true;failed=false;
    // Keep the current plate while the next one loads. Standard never requests a high file.
    const promise=load(target,tier).then(next=>{
      if(rev!==serial){next.dispose();return;}
      next.colorSpace=colorSpace;
      // Already graded for the background; no lighting, texture tiling, shadows or animation.
      const old=map;
      map=next;active=target;quality=tier;
      scene.background=next;scene.backgroundIntensity=1;
      fit();old?.dispose();
    }).catch(()=>{if(rev===serial)failed=true;})
      .finally(()=>{if(rev===serial){busy=false;pending=null;}});
    pending={key,promise};
    return promise;
  }
  return {
    apply, fit,
    orient(az){
      if(!followCamera||angle===az)return;
      angle=az;fit();
    },
    match(tier){ if(started&&!lock){wanted=chooseOrbit(wanted,random);return apply(tier);} started=true; },
    info:()=>({name:ORBIT_NAMES[active]??null,id:active,wanted,tier:quality,width:map?.image.width??0,busy,failed,...(followCamera?{angle,uv:map?.matrix.toArray()??null}:{})}),
  };
}
