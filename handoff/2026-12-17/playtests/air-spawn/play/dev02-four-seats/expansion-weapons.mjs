// v19 only: target-relative Halo Rockets and the Warbringer's private magazine.
// Evidence and intentional differences from the trigger map: ../research/BC-V6-4-WEAPONS.md.
import { WORLD_PER_PX as PX } from './motion.mjs';
import { curvedRocketStep } from './source-rocket-motion.mjs';
import { pointWeaponGapPx, weaponBoxFromExtents, weaponGapPx, weaponScaleFor } from './combat-reach.mjs';

export const WARBRINGER_CAPACITY = 10;
export const SCARAB_BUILD = 105; // preview: single-file refill slower than a 60-frame attack
export const HALO_OFFSETS = Object.freeze([
  [-1,-1],[-51,-31],[-7,-12],[36,52],[49,-25],[-40,46],[4,19],[-28,-50],
  [-50,15],[54,13],[-11,53],[-15,9],[19,-50],[17,-8],
].map(pair=>Object.freeze(pair)));
export const HALO_RELEASE_FRAMES = Object.freeze([0,0,10,10,20,20,30,30]);

export function refillScarab(u, frame) {
  u.scarabs ??= WARBRINGER_CAPACITY;
  if (u.scarabs >= WARBRINGER_CAPACITY) { u.scarabDue = null; return; }
  u.scarabDue ??= frame + SCARAB_BUILD;
  if (frame < u.scarabDue) return;
  u.scarabs++;
  u.scarabDue = u.scarabs < WARBRINGER_CAPACITY ? frame+SCARAB_BUILD : null;
}
export function launchScarab(u,frame) {
  if (!u.scarabs) return false;
  u.scarabs--;
  u.scarabDue ??= frame+SCARAB_BUILD;
  return true;
}

// OpenBW Scarab fighter: 25 px spawn offset (caller), first motion four
// source frames after release, a 16 px straight stride, box-gap contact
// at 10 px and five frames until damage. The web terrain resolver remains.
const SCARAB_EXTENTS=[2,2,2,2];
export function advanceSourceScarab(s,target,box,frame,clampWalk,version) {
  if(s.detonate!==undefined)return frame>=s.detonate?'explode':'fly';
  if(frame>=s.expires||!target||!box)return 'fizzle';
  if(frame<s.moveFrom)return 'fly';
  const scale=weaponScaleFor(version);
  const touching=()=>weaponGapPx(weaponBoxFromExtents(SCARAB_EXTENTS,s.x,s.z,version),box)<=10;
  if(!touching()){
    const dx=target.x-s.x,dz=target.z-s.z,n=Math.hypot(dx,dz);
    s.tx=target.x;s.tz=target.z;
    if(n){const step=Math.min(16*scale,n);[s.x,s.z]=clampWalk(s.x+dx/n*step,s.z+dz/n*step);}
  }
  if(touching())s.detonate=frame+5;
  return 'fly';
}
export function advanceScarab(s,target,box,frame,clampWalk,pixelScale=PX) {
  if (s.detonate!==undefined) return frame>=s.detonate ? 'explode' : 'fly';
  if (frame>=s.expires || !target) return 'fizzle';
  if (box && pointWeaponGapPx(box,s.x,s.z,pixelScale)<=10) {
    s.detonate=frame+5; // separate contact and blast clocks; grounded effect stays put
    return 'fly';
  }
  const n=Math.hypot(target.x-s.x,target.z-s.z);
  const radius=target.radius??0;
  if(n<=radius+10*pixelScale){s.detonate=frame+5;return 'fly';}
  const step=Math.min(16*pixelScale,n-radius);
  s.tx=target.x;s.tz=target.z;
  const x=s.x+(s.tx-s.x)/n*step,z=s.z+(s.tz-s.z)/n*step;
  [s.x,s.z]=clampWalk(x,z);
  return 'fly';
}

const HALO_ROCKET=Object.freeze({turn:13,accel:267,speed:8533});
export function advanceHalo(s,target,frame) {
  const px=s.pixelScale??PX;
  if (frame<s.releaseFrame) return false;
  if (target) {
    const [ox,oz]=HALO_OFFSETS[s.offset];
    s.tx=target.x+ox*px;s.tz=target.z+oz*px;
  }
  s.visible=true;
  if(s.pixelScale!==undefined)
    return curvedRocketStep(s,px,HALO_ROCKET) || frame>=s.expires;
  const dx=s.tx-s.x,dz=s.tz-s.z,n=Math.hypot(dx,dz),aim=Math.atan2(dz,dx);
  const err=Math.atan2(Math.sin(aim-s.heading),Math.cos(aim-s.heading)), turn=13*Math.PI/128;
  s.heading+=Math.max(-turn,Math.min(turn,err));
  // Slow at the destination when the turn is still tight: a rocket released
  // crosswise at point-blank range must not orbit its landing point.
  const speedLimit=Math.abs(err)>turn ? Math.max(267,n*256/px*turn*.55) : 8533;
  s.speed=Math.min(8533,s.speed+267,speedLimit);
  const step=s.speed*px/256;
  if (n<=step || frame>=s.expires) {
    if(n<=step){s.x=s.tx;s.z=s.tz;}
    return true;
  }
  s.x+=Math.cos(s.heading)*step;s.z+=Math.sin(s.heading)*step;
  return false;
}

export const ringDamageDivisor = (gap,rings) => {
  const r=rings.findIndex(n=>gap<=n);
  return r<0 ? 0 : 2**r;
};

// OpenBW chooses the primary if it is <=5 px away; otherwise choose one
// eligible flyer at the impact. The web-seeded selection is replay stable.
export function haloHits(shot,eligible,seed) {
  const primary=eligible.find(o=>o.unit.id===shot.target&&o.gap<=5) ??
    eligible[((Math.imul(shot.id,16807)^Math.imul(seed,48271))>>>0)%eligible.length];
  return [
    ...(primary?[{unit:primary.unit,divisor:1}]:[]),
    ...eligible.filter(o=>o.unit.id!==shot.target).map(o=>({unit:o.unit,divisor:o.gap<=50?2:4})),
  ];
}
