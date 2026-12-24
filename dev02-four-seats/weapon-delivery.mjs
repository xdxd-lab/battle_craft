// Simulation 10 weapon delivery only. Raw flingy.dat positions use 1/256 px.
// Direct and homing effects outside this pass continue on their older models.
import { SHOP_TRIO_VERSION } from './new-shop-trio-stats.mjs';
import { curvedRocketStep } from './source-rocket-motion.mjs';
import { PIXEL_COHERENCE_VERSION } from './pixel-coherence.mjs';
import { WORLD_PER_PX } from './motion.mjs';
import { SOURCE_ATTACK_VERSION, EXTENDED_SOURCE_ATTACK_VERSION } from './source-attack-cadence.mjs';
import { DAT_EXTENTS as EXTENTS, UNIFIED_ATTACK_RANGE_FROM, pointWeaponGapPx, weaponBoxPx, weaponScaleFor } from './combat-reach.mjs';
const fixed = (muzzle, speed, accel) => ({ mode:'latched', muzzle, speed, accel, angle:Math.PI/8 });
const WRAITH_GROUND = fixed(45,17067,8533); // Burst Lasers, weapon 16 / flingy 149
const WRAITH_AIR = fixed(20,8533,667);      // Gemini Missiles, weapon 15 / flingy 144
const CRUISER = fixed(75,25600,8533);       // ATS/ATA, weapons 19/20 / flingy 148
const HYDRA = { mode:'atTarget', angle:Math.PI/8 };         // Needle Spines, weapon 38: no traveling damage projectile

export function deliveryFor(version,kind,air) {
  if(version<10) return null;
  if(version>=SHOP_TRIO_VERSION){
    if(kind==='corsair')return air?CORSAIR_FLARE:null;
    if(kind==='goliath')return air?GOLIATH_AIR:SCOUT_GROUND;
    if(kind==='zergling')return air?null:SCOUT_GROUND;
  }
  const source = version>=EXTENDED_SOURCE_ATTACK_VERSION;
  if(kind==='zealot'||kind==='firebat'||kind==='ultralisk') return {mode:'atTarget',angle:Math.PI/8};
  if(kind==='guardian') return source?SOURCE_GUARDIAN:GUARDIAN;
  if(kind==='hydralisk'||kind==='marine') return HYDRA;
  if(kind==='dragoon') return version>=SOURCE_ATTACK_VERSION ? SOURCE_DRAGOON : DRAGOON;
  if(kind==='mutalisk') return source?SOURCE_GLAIVE:GLAIVE;
  if(kind==='scout') return air ? (source?SOURCE_SCOUT_AIR:SCOUT_AIR) : SCOUT_GROUND;
  if(kind==='archon') return ARCHON;
  if(kind==='scourge') return SCOURGE;
  if(kind==='wraith') return air ? (source?SOURCE_WRAITH_AIR:WRAITH_AIR) : (source?SOURCE_WRAITH_GROUND:WRAITH_GROUND);
  if(kind==='battlecruiser') return source?SOURCE_CRUISER:CRUISER;
  return null;
}
export function placeFixedShot(shot,profile,fromX,fromZ,targetX,targetZ,coreRadius,air) {
  const dx=targetX-fromX,dz=targetZ-fromZ,center=Math.hypot(dx,dz);
  const nx=center?dx/center:0,nz=center?dz/center:0;
  const end=Math.max(0,center-coreRadius);
  const start=Math.min(end,profile.muzzle*(profile.pixelScale??WORLD_PER_PX));
  Object.assign(shot,{
    fixedFlight:true, airTarget:air, flightSpeed:0, length:end-start, remaining:end-start,
    x:fromX+nx*start,z:fromZ+nz*start,tx:fromX+nx*end,tz:fromZ+nz*end,
  });
}
export function advanceFixedShot(shot,profile,frames) {
  if(!frames) return false;
  shot.flightSpeed=Math.min(profile.speed,shot.flightSpeed+profile.accel);
  const v=shot.flightSpeed*(profile.pixelScale??WORLD_PER_PX)/256;
  if(shot.remaining<=v+1e-9){
    shot.x=shot.tx;shot.z=shot.tz;shot.remaining=0;return true;
  }
  const step=v/shot.remaining;
  shot.x+=(shot.tx-shot.x)*step;shot.z+=(shot.tz-shot.z)*step;shot.remaining-=v;
  return false;
}

// Historical v10 delivery geometry (not the v17 firing-range metric).
const box = (u,q=1,scale=WORLD_PER_PX) => {
  const [l,t,r,b]=EXTENTS[u.kind], k=q*scale;
  return [u.x-l*k,u.z-t*k,u.x+r*k,u.z+b*k];
};
const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
export function unitGap(a,b) {
  const [l,t,r,d]=box(a),[bl,bt,br,bd]=box(b);
  return Math.hypot(Math.max(0,l-br,bl-r),Math.max(0,t-bd,bt-d));
}
export function hitboxDistance(u,x,z) {
  const [l,t,r,b]=box(u);
  return Math.hypot(x-clamp(x,l,r),z-clamp(z,t,b));
}
export function targetPoint(shooter,target,version=0) {
  const [l,t,r,b]=box(target,.5,version>=PIXEL_COHERENCE_VERSION?weaponScaleFor(version):WORLD_PER_PX);
  return [clamp(shooter.x,l,r),clamp(shooter.z,t,b)];
}
// OpenBW get_bullet_appear_at_target_pos clips a line from the middle of
// the inner DAT bounds to the shooter; shrink those bounds by integer quarters.
export function sourceAtTargetPoint(shooter,target,version){
  const scale=weaponScaleFor(version), bounds=weaponBoxPx(target.kind,target.x,target.z,version);
  return sourceAtBoxPoint(shooter,bounds,scale);
}
export function sourceAtBoxPoint(shooter,bounds,scale){
  const {l,t}=bounds, r=bounds.r-1,b=bounds.b-1;
  const mx=Math.floor((r-l)/4),mz=Math.floor((b-t)/4);
  const x0=l+Math.floor((r-l)/2),z0=t+Math.floor((b-t)/2);
  let x=Math.floor(shooter.x/scale+1e-10), z=Math.floor(shooter.z/scale+1e-10);
  while(true){
    if(z<t+mz||z>b-mz){
      const edge=z<t+mz?t+mz:b-mz;
      x=x0+Math.trunc((edge-z0)*(x-x0)/(z-z0)); z=edge;
    }else if(x<l+mx||x>r-mx){
      const edge=x<l+mx?l+mx:r-mx;
      z=z0+Math.trunc((edge-x0)*(z-z0)/(x-x0)); x=edge;
    }else return [x*scale,z*scale];
  }
}
// Version-gated original-pixel displacement after the rare miss roll.
export const CORSAIR_FIXED_OFFSET_VERSION=76;
// Negative of the pinned OpenBW direction table multiplied by 30 px and
// converted to integer XY; index 0 points north, 64 east. This is not a
// different miss chance, angle, target point, or splash radius.
const CORSAIR_MISS_OFFSET=Int8Array.of(
    0, 30,   0, 30,  -1, 30,  -2, 30,  -2, 30,  -3, 30,  -4, 30,  -5, 30,
   -5, 30,  -6, 30,  -7, 30,  -7, 29,  -8, 29,  -9, 29, -10, 29, -10, 29,
  -11, 28, -12, 28, -12, 28, -13, 27, -14, 27, -14, 27, -15, 26, -16, 26,
  -16, 25, -17, 25, -17, 25, -18, 24, -18, 24, -19, 23, -20, 23, -20, 22,
  -21, 22, -21, 21, -22, 21, -22, 20, -23, 19, -23, 19, -24, 18, -24, 18,
  -24, 17, -25, 17, -25, 16, -26, 15, -26, 15, -26, 14, -27, 13, -27, 13,
  -27, 12, -28, 11, -28, 11, -28, 10, -28,  9, -28,  8, -29,  8, -29,  7,
  -29,  6, -29,  6, -29,  5, -29,  4, -29,  3, -29,  3, -30,  2, -30,  1,
  -30,  0, -30,  0, -30, -1, -29, -2, -29, -2, -29, -3, -29, -4, -29, -5,
  -29, -5, -29, -6, -29, -7, -28, -7, -28, -8, -28, -9, -28,-10, -28,-10,
  -27,-11, -27,-12, -27,-12, -26,-13, -26,-14, -26,-14, -25,-15, -25,-16,
  -24,-16, -24,-17, -24,-17, -23,-18, -23,-18, -22,-19, -22,-20, -21,-20,
  -21,-21, -20,-21, -20,-22, -19,-22, -18,-23, -18,-23, -17,-24, -17,-24,
  -16,-24, -16,-25, -15,-25, -14,-26, -14,-26, -13,-26, -12,-27, -12,-27,
  -11,-27, -10,-28, -10,-28,  -9,-28,  -8,-28,  -7,-28,  -7,-29,  -6,-29,
   -5,-29,  -5,-29,  -4,-29,  -3,-29,  -2,-29,  -2,-29,  -1,-30,   0,-30,
    0,-30,   1,-30,   2,-30,   3,-29,   3,-29,   4,-29,   5,-29,   6,-29,
    6,-29,   7,-29,   8,-29,   8,-28,   9,-28,  10,-28,  11,-28,  11,-28,
   12,-27,  13,-27,  13,-27,  14,-26,  15,-26,  15,-26,  16,-25,  17,-25,
   17,-24,  18,-24,  18,-24,  19,-23,  19,-23,  20,-22,  21,-22,  21,-21,
   22,-21,  22,-20,  23,-20,  23,-19,  24,-18,  24,-18,  25,-17,  25,-17,
   25,-16,  26,-16,  26,-15,  27,-14,  27,-14,  27,-13,  28,-12,  28,-12,
   28,-11,  29,-10,  29,-10,  29, -9,  29, -8,  29, -7,  30, -7,  30, -6,
   30, -5,  30, -5,  30, -4,  30, -3,  30, -2,  30, -2,  30, -1,  30,  0,
   30,  0,  30,  1,  30,  2,  30,  3,  30,  3,  30,  4,  30,  5,  30,  6,
   30,  6,  30,  7,  30,  8,  29,  8,  29,  9,  29, 10,  29, 11,  29, 11,
   28, 12,  28, 13,  28, 13,  27, 14,  27, 15,  27, 15,  26, 16,  26, 17,
   25, 17,  25, 18,  25, 18,  24, 19,  24, 19,  23, 20,  23, 21,  22, 21,
   22, 22,  21, 22,  21, 23,  20, 23,  19, 24,  19, 24,  18, 25,  18, 25,
   17, 25,  17, 26,  16, 26,  15, 27,  15, 27,  14, 27,  13, 28,  13, 28,
   12, 28,  11, 29,  11, 29,  10, 29,   9, 29,   8, 29,   8, 30,   7, 30,
    6, 30,   6, 30,   5, 30,   4, 30,   3, 30,   3, 30,   2, 30,   1, 30
);
// Independent deterministic rolls for Corsair only. OpenBW draws from a
// shared RNG; retaining that global sequence is outside the web sim.
export function corsairFlareRoll(seed,shot,stream) {
  let n=Math.imul(seed^Math.imul(shot,0x9e3779b9)^stream,0x85ebca6b);
  n=Math.imul(n^(n>>>13),0xc2b2ae35);
  return (n^(n>>>16))>>>0;
}
export function corsairFlarePoint(shooter,target,version,seed,shot) {
  const [x,z]=sourceAtTargetPoint(shooter,target,version);
  // Air dodge chance is zero, but Brood War uses an inclusive byte comparison.
  if((corsairFlareRoll(seed,shot,1)&255)!==0)return [x,z];
  const facing=shooter.motion?.heading??((shooter.dx||shooter.dz)?Math.atan2(shooter.dz,shooter.dx):Math.atan2(target.z-shooter.z,target.x-shooter.x));
  if(version>=CORSAIR_FIXED_OFFSET_VERSION){
    const i=((Math.round(facing*128/Math.PI)+64)%256+256)%256, px=weaponScaleFor(version);
    return [x+CORSAIR_MISS_OFFSET[2*i]*px,z+CORSAIR_MISS_OFFSET[2*i+1]*px];
  }
  const h=Math.round(facing*128/Math.PI)*Math.PI/128, px=weaponScaleFor(version);
  return [x-Math.floor(Math.cos(h)*30+1e-8)*px,z-Math.floor(Math.sin(h)*30+1e-8)*px];
}
export const SCOURGE_CONTACT = 3*WORLD_PER_PX;
const ARCHON_RINGS = [3,15,30].map(px=>px*WORLD_PER_PX);
export function shockwaveRing(u,x,z,version=10) {
  if (version < UNIFIED_ATTACK_RANGE_FROM) return ARCHON_RINGS.findIndex(r=>hitboxDistance(u,x,z)<=r+1e-9);
  const scaled=version>=PIXEL_COHERENCE_VERSION;
  const gap=pointWeaponGapPx(weaponBoxPx(u.kind,u.x,u.z,scaled?version:undefined),x,z,scaled?weaponScaleFor(version):undefined);
  return gap<=3 ? 0 : gap<=15 ? 1 : gap<=30 ? 2 : -1;
}

// Weapon 71: source finder uses the inner sprite rectangle, then damage
// tests the outer DAT box. A 30-px right/bottom gap and left/top gap can differ.
export function sourceShockwaveDivisor(box,x,z,scale) {
  const ix=Math.floor(x/scale+1e-10), iz=Math.floor(z/scale+1e-10);
  if(box.l>ix+30||box.r-1<ix-30||box.t>iz+30||box.b-1<iz-30)return 0;
  const gap=pointWeaponGapPx(box,x,z,scale);
  return gap<=3?1:gap<=15?2:gap<=30?4:0;
}

const seeking = (mode, muzzle,speed,accel,turn, lifetime,offset=0) => ({mode,muzzle,speed,accel,turn:turn*Math.PI/128,lifetime,offset,angle: mode==='bounce'?Math.PI/8:offset?Math.PI/4:Math.PI});
const GUARDIAN = {...seeking('home',0,8533,667,40,255),angle:Math.PI/8};
const DRAGOON = seeking('home',0,17067,850,127,255);
const SOURCE_DRAGOON = {...DRAGOON,pixelScale:weaponScaleFor(SOURCE_ATTACK_VERSION)};
const GLAIVE = seeking('bounce',5,8533,667,127,Infinity);
const SCOUT_AIR = seeking('home',5,8533,267,13,30,Math.PI/2);
const ARCHON = {mode:'effect',delay:3,angle:Math.PI/8};
const SCOURGE = {mode:'suicide',delay:5,angle:Math.PI};
const SCOUT_GROUND = {mode:'atTarget',angle:Math.PI/8};
const onSourceScale = p => Object.freeze({...p,pixelScale:weaponScaleFor(EXTENDED_SOURCE_ATTACK_VERSION)});
const SOURCE_GUARDIAN=onSourceScale(GUARDIAN), SOURCE_GLAIVE=onSourceScale(GLAIVE);
const SOURCE_SCOUT_AIR=onSourceScale({...SCOUT_AIR,rocketCurve:true});
const GOLIATH_AIR=Object.freeze({...SOURCE_SCOUT_AIR,fizzleOnExpiry:true});
const CORSAIR_FLARE=Object.freeze({mode:'corsair-flare',angle:Math.PI/8});
const SOURCE_WRAITH_AIR=onSourceScale(WRAITH_AIR), SOURCE_WRAITH_GROUND=onSourceScale(WRAITH_GROUND);
const SOURCE_CRUISER=onSourceScale(CRUISER);
const SCOUT_ROCKET=Object.freeze({turn:13,accel:SCOUT_AIR.accel,speed:SCOUT_AIR.speed});

export function placeSeekingShot(shot,profile,u,x,z,coreRadius,side=0){
  const aim=Math.atan2(z-u.z,x-u.x);
  const ox=Math.cos(aim)*profile.muzzle*(profile.pixelScale??WORLD_PER_PX), oz=Math.sin(aim)*profile.muzzle*(profile.pixelScale??WORLD_PER_PX);
  const d=Math.hypot(x-u.x,z-u.z), r=Math.min(d,coreRadius);
  Object.assign(shot,{ seekingFlight:profile.mode, flightSpeed:0, turns:aim+side*profile.offset, age:0, x:u.x+ox,z:u.z+oz,tx:x-Math.cos(aim)*r,tz:z-Math.sin(aim)*r });
}
export function advanceSeekingShot(shot,profile,frames){
  if(!frames)return false;
  shot.age++;
  if(profile.rocketCurve){
    if(curvedRocketStep(shot,profile.pixelScale,SCOUT_ROCKET))return true;
    if(shot.age<=profile.lifetime)return false;
    if(profile.fizzleOnExpiry)shot.expired=true;
    return true;
  }
  const dx=shot.tx-shot.x,dz=shot.tz-shot.z,n=Math.hypot(dx,dz);
  const aimed=Math.atan2(dz,dx);
  const error=Math.atan2(Math.sin(aimed-shot.turns),Math.cos(aimed-shot.turns));
  shot.turns+=clamp(error,-profile.turn,profile.turn);
  shot.flightSpeed=Math.min(profile.speed,shot.flightSpeed+profile.accel);
  const d=shot.flightSpeed*(profile.pixelScale??WORLD_PER_PX)/256;
  if(n<1e-8||(n<=d&&Math.abs(error)<=profile.turn+.01)) {shot.x=shot.tx;shot.z=shot.tz;return true;}
  if(shot.age>profile.lifetime) return true; // leave visual at its achieved location
  shot.x+=Math.cos(shot.turns)*d;shot.z+=Math.sin(shot.turns)*d;
  return false;
}
function innerBoxPx(u,version){
  const {l,t,r,b}=weaponBoxPx(u.kind,u.x,u.z,version);
  return [l,t,r-1,b-1]; // unit_finder's inner bounds, not firing-range outer bounds
}
export function firstBounceTarget(units,shot,eligible,version=0){
  const accurate=version>=PIXEL_COHERENCE_VERSION, scale=accurate?weaponScaleFor(version):WORLD_PER_PX;
  const r=accurate?96:96*scale;
  const at=accurate?Math.floor(shot.x/scale+1e-10):shot.x, az=accurate?Math.floor(shot.z/scale+1e-10):shot.z;
  const left=at-r,right=at+r;
  let first=null,least=Infinity;
  for(const u of units){
    if(!eligible(u)) continue;
    let [l,t,rEdge,b]=accurate?innerBoxPx(u,version):box(u);
    const entry=l>=left&&l<right ? l : rEdge>=left&&rEdge<right ? rEdge : Infinity;
    if(!Number.isFinite(entry)||t>=az+r||b<az-r) continue;
    if(entry<least||(entry===least&&u.id<first.id)) {least=entry;first=u;}
  }
  return first;
}
