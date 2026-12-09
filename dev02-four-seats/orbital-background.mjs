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

// Each period is foreground, unpaused presentation time, not the match clock.
export const ORBIT_PERIOD_SECONDS = Object.freeze({earth:240, volcanic:240, city:240, nebula:720});

const SLOW_GROUND_PERIOD_SECONDS=Object.freeze({...ORBIT_PERIOD_SECONDS,earth:480,volcanic:480,city:480});

export function orbitBeltMatrix(w,h,az,span,phase){
  const uv=orbitTurnMatrix(w,h,az);
  // Apply screen/camera rotation in the original square view first. Then place
  // that square at a longitude on the belt. V stays clamped; only U repeats.
  uv[0]*=span;uv[1]*=span;
  uv[2]=uv[2]*span+(1-span)*.5+phase;
  return uv;
}

// Look slightly farther down at the surface. Trim an equal fraction on
// both axes for overscan, then pan up in screen coordinates, independent
// of seat rotation. The whole sample stays inside the previous crop.
export function fitOrbitalPitch(uv,id,blend){
  if(id==='nebula'||!Number.isFinite(blend)||blend<=0)return uv;
  const inset=.025*Math.min(1,blend), scale=1-2*inset;
  const x=inset, y=inset*.08; // 2.3% screen-height lift at full pitch.
  const [a,b,c,d,e,f]=uv;
  uv[0]=a*scale; uv[1]=b*scale; uv[2]=c+a*x+b*y;
  uv[3]=d*scale; uv[4]=e*scale; uv[5]=f+d*x+e*y;
  return uv;
}

// The renderer and texture loaders are injected, so selection and wrap can be tested.
export function createOrbitalPlate(scene,canvas,{fixed,load,loadLoop,repeatWrap,random=Math.random,colorSpace,followCamera=false,slowGround=false}){
  const periods=slowGround?SLOW_GROUND_PERIOD_SECONDS:ORBIT_PERIOD_SECONDS;
  const lock=ORBITS.includes(fixed)?fixed:null;
  let wanted=lock??chooseOrbit(null,random), active=null, quality=null, map=null, serial=0, started=false, pending=null;
  let busy=false, failed=false, angle=0, phase=0, panoramic=false, anchor=0, pitch=0;
  const fit=()=>{
    if(!map||!canvas.clientWidth||!canvas.clientHeight)return;
    if(panoramic){
      map.matrixAutoUpdate=false;
      const span=map.image.height/map.image.width;
      const uv=fitOrbitalPitch(orbitBeltMatrix(canvas.clientWidth,canvas.clientHeight,followCamera?angle:0,span,0),active,pitch);
      anchor=uv[2];uv[2]+=phase;
      map.matrix.set(...uv);
      return;
    }
    if(followCamera){
      map.matrixAutoUpdate=false;
      map.matrix.set(...fitOrbitalPitch(orbitTurnMatrix(canvas.clientWidth,canvas.clientHeight,angle),active,pitch));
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
    const still=()=>load(target,tier).then(next=>({next,panorama:false}));
    const loadTarget=loadLoop
      ? loadLoop(target,tier).then(next=>({next,panorama:true})).catch(error=>{
        if(rev!==serial)throw error;
        return still();
      })
      : still();
    const promise=loadTarget.then(({next,panorama})=>{
      if(rev!==serial){next.dispose();return;}
      next.colorSpace=colorSpace;
      // Reuse the existing background draw and sampler. Changing longitude
      // only updates the matrix; no per-frame upload, allocation or mesh.
      if(panorama) next.wrapS=repeatWrap;
      if(active!==target) phase=0;
      panoramic=panorama;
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
    advance(seconds){
      if(!panoramic||!Number.isFinite(seconds)||seconds<=0)return;
      phase=(phase+seconds/periods[active])%1;
      map.matrix.elements[6]=anchor+phase;
    },
    orient(az,tilt=0){
      if(!followCamera||(angle===az&&pitch===tilt))return;
      angle=az;pitch=tilt;fit();
    },
    match(tier){ if(started&&!lock){wanted=chooseOrbit(wanted,random);return apply(tier);} started=true; },
    info:()=>({name:ORBIT_NAMES[active]??null,id:active,wanted,tier:quality,width:map?.image.width??0,busy,failed,...(loadLoop?{panoramic,phase,period:periods[active]??null}:{}),...(followCamera?{angle,uv:map?.matrix.toArray()??null}:{})}),
  };
}
