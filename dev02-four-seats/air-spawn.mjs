// SPEED-like deterministic same-layer placement on the source 8 px grid.
export const SPEED_AIR_SPAWN_VERSION = 58; // 57 was used for an unpublished Scourge control.
// Reference: OpenBW 4b046d5, bwgame.h find_unit_placement; bounded +/-128 px.
// Boxes are inclusive [left,top,right,bottom] extents (pixels).
const snapDown = x => Math.floor(x / 8) * 8;
const snapUp = x => Math.ceil(x / 8) * 8;
function boxAt(x,z,[l,t,r,b]) { return {l:x-l,t:z-t,r:x+r,b:z+b}; }
function overlaps(a,b) { return a.l<=b.r&&a.r>=b.l&&a.t<=b.b&&a.b>=b.t; }

export function reserveAirWave({count,extents,center=[0,0],blockers=[],bounds}) {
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
