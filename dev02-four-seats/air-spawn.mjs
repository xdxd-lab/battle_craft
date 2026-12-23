// SPEED-like deterministic same-layer placement on the source 8 px grid.
export const SPEED_AIR_SPAWN_VERSION = 58; // 57 was used for an unpublished Scourge control.
// Reference: OpenBW 4b046d5, bwgame.h find_unit_placement; bounded +/-128 px.
// Boxes are inclusive [left,top,right,bottom] extents (pixels).
const snapDown = x => Math.floor(x / 8) * 8;
const snapUp = x => Math.ceil(x / 8) * 8;
function boxAt(x,z,[l,t,r,b]) { return {l:x-l,t:z-t,r:x+r,b:z+b}; }
function overlaps(a,b) { return a.l<=b.r&&a.r>=b.l&&a.t<=b.b&&a.b>=b.t; }

function reserveLegacyAirWave({count,extents,center=[0,0],blockers=[],bounds}) {
  const [cx,cz]=center, wave=[];
  const [l,t,r,b]=extents;
  const x0=Math.max(cx-128,bounds?.l??-Infinity), z0=Math.max(cz-128,bounds?.t??-Infinity);
  const x1=Math.min(cx+127,bounds?.r??Infinity), z1=Math.min(cz+127,bounds?.b??Infinity);
  const occupied=blockers.map(({x,z,extents})=>boxAt(x,z,extents)).filter(q=>q.r>=x0-l&&q.l<=x1+r&&q.b>=z0-t&&q.t<=z1+b);
  const fits=(x,z)=>{
    if(x<x0||z<z0||x>x1||z>z1) return false;
    const box=boxAt(x,z,extents);
    if(bounds && (box.l<bounds.l||box.r>bounds.r||box.t<bounds.t||box.b>bounds.b))return false;
    return !occupied.some(other=>overlaps(box,other));
  };
  function find() {
    if (fits(cx,cz)) return [cx,cz];
    const mid=occupied.find(box=>overlaps(boxAt(cx,cz,extents),box));
    let w=Math.max(8,mid ? l+mid.r-cx+2 : 8);
    let h=Math.max(8,mid ? t+mid.b-cz+2 : 8);
    while (cx-w>=x0 || cz-h>=z0 || cx+w<=x1 || cz+h<=z1) {
      const lx=Math.max(snapDown(cx-w),x0), lz=Math.max(snapDown(cz-h),z0);
      const hx=Math.min(snapUp(cx+w),x1), hz=Math.min(snapUp(cz+h),z1);
      const skip=w>l+r+1 ? snapUp(l+r+1):0;
      for(let x=lx+skip; x<=hx; x+=8)if(fits(x,hz))return [x,hz];
      for(let z=hz; z>=lz; z-=8)if(fits(hx,z))return [hx,z];
      for(let x=hx; x>=lx; x-=8)if(fits(x,lz))return [x,lz];
      for(let z=lz; z<=hz; z+=8)if(fits(lx,z))return [lx,z];
      w+=16; h+=16;
    }
    return null;
  }
  for(let i=0;i<count;i++){
    const p=find();
    if(!p)return null;
    wave.push(p);occupied.push(boxAt(...p,extents));
  }
  return wave;
}

// v6-70 candidate: geometry only. Preserve the full-wave transaction and
// old matches. No transfer staging, no change to repulsion or mining here.
export const SPEED_AIR_PLACEMENT_VERSION = 71;

// This measured path is only for the interior source-pixel arrivals.
// The optional general map bounds (and other inputs outside our contract)
// retain the legacy behavior rather than pretending to have calibrated edges.
const isPixel = n => Number.isSafeInteger(n) && Math.abs(n) <= 0x3fffffff;
const validExtents = e => Array.isArray(e)&&e.length===4&&e.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1024);
function sourceArrivalInput({count,extents,center=[0,0],blockers=[],bounds}) {
  return !bounds && Number.isSafeInteger(count) && count>=0 &&
    center.length===2&&center.every(isPixel)&&validExtents(extents) &&
    blockers.every(o=>isPixel(o.x)&&isPixel(o.z)&&validExtents(o.extents));
}

// Return the geometry of a successfully reservable prefix for tests and
// research. The production reservation below NEVER commits a prefix.
// OpenBW 4b046d5 bwgame.h, find_unit_placement (16501–16693).
// The native first blocker is encountered through sorted X endpoints.
// Exact native endpoint ties can depend on the preceding index history;
// preserve Web roster order for equal keys to keep this port deterministic.
export function sourceAirPrefix(options) {
  if(!sourceArrivalInput(options))throw new RangeError('requires interior integer air-placement coordinates');
  const {count,extents,center:[cx,cz]=[0,0],blockers=[]}=options;
  const wave=[],[l,t,r,b]=extents,x0=cx-128,z0=cz-128,x1=cx+127,z1=cz+127;
  const occupied=blockers.map(o=>({box:boxAt(o.x,o.z,o.extents),extents:o.extents}))
    .filter(o=>o.box.r>=x0-l&&o.box.l<=x1+r&&o.box.b>=z0-t&&o.box.t<=z1+b);
  const blockerAt=(x,z)=>{
    const box=boxAt(x,z,extents);
    let best=null,key=Infinity;
    for(const o of occupied){
      if(!overlaps(box,o.box))continue;
      const k=o.box.l>=box.l?o.box.l:o.box.r;
      if(k<key){best=o;key=k;}
    }
    return best;
  };
  // On the two decreasing sides the original rounds the *decrease*
  // upwards, not the new coordinate down to a universal 8 px grid.
  const stepBack=(v,gap)=>v-gap-((8-((v-gap)&7))&7);
  function find(){
    const middle=blockerAt(cx,cz);
    if(!middle)return [cx,cz];
    let w=Math.max(8,l+middle.extents[2]+2),h=Math.max(8,t+middle.extents[3]+2);
    while(cx-w>=x0||cz-h>=z0||cx+w<=x1||cz+h<=z1){
      const lx=Math.max(snapDown(cx-w),x0),lz=Math.max(snapDown(cz-h),z0);
      const hx=Math.min(snapUp(cx+w),x1),hz=Math.min(snapUp(cz+h),z1);
      const skip=w>l+r+1?snapUp(l+r+1):0;
      for(let x=lx+skip;x<=hx;){
        const o=blockerAt(x,hz);
        if(!o)return [x,hz];
        x=snapUp(o.box.r+1+l);
      }
      for(let z=hz;z>=lz;){
        const o=blockerAt(hx,z);
        if(!o)return [hx,z];
        z=stepBack(z,z+b-o.box.t+1);
      }
      for(let x=hx;x>=lx;){
        const o=blockerAt(x,lz);
        if(!o)return [x,lz];
        x=stepBack(x,x+r-o.box.l+1);
      }
      for(let z=lz;z<=hz;){
        const o=blockerAt(lx,z);
        if(!o)return [lx,z];
        z=snapUp(o.box.b+1+t);
      }
      w+=16;h+=16;
    }
    return null;
  }
  for(let i=0;i<count;i++){
    const q=find();
    if(!q)break;
    const p=q.map(v=>v||0); // canonicalize signed zero on reverse grid rounding
    wave.push(p);occupied.push({box:boxAt(...p,extents),extents});
  }
  return wave;
}

export function reserveAirWave(options){
  if(!(options.version>=SPEED_AIR_PLACEMENT_VERSION)||!sourceArrivalInput(options))
    return reserveLegacyAirWave(options);
  const wave=sourceAirPrefix(options);
  return wave.length===options.count?wave:null;
}
