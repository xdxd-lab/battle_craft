// Scarab pursuit arithmetic ported from OpenBW 4b046d5's
// crappy_move_to_target / order_ScarabAttack. No target selection here.
import { weaponBoxFromExtents, weaponGapPx, weaponScaleFor } from './combat-reach.mjs';
import { brakingDistance, motionFor } from './motion.mjs';

export const SCARAB_PREDICTION_VERSION = 55;

// Effective top speed in 1/256 source pixels per frame, read from
// initialized OpenBW units on SPEED (incl. iscript walking averages).
// Only ground targets can use this predictor.
const FLINGY = {
  marine:1024, dragoon:1344, hydralisk:2884, archon:1280,
  zealot:3072, firebat:1024, ultralisk:1360, warbringer:416,
};
const EXTENTS = [2,2,2,2];
const SCARAB_INITIAL_TOP = 4096; // 16 px/frame at initialization
const SCARAB_WALKING_TOP = 2048; // walking iscript changes the predictor input to 8 px/frame
const DIRS = Array.from({length:256},(_,i)=>[
  Math.round(Math.sin(i*Math.PI/128)*256), Math.round(-Math.cos(i*Math.PI/128)*256),
]);
const div = (a,b) => Math.floor(a/b);
const pixel = (x,px) => Math.floor(x/px+1e-10);

export function sourceScarabIntercept(from, target, scarabTop=SCARAB_WALKING_TOP) {
  if (target.x===target.destX && target.z===target.destZ) return [target.x,target.z];
  if (target.braking) return [target.destX,target.destZ];
  const dx=Math.abs(target.x-from[0]), dz=Math.abs(target.z-from[1]);
  const hi=Math.max(dx,dz), lo=Math.min(dx,dz);
  const d=div(hi,4)<lo
    ? hi+div(lo*3,8)+div(lo*3,64)-div(hi,128)+div(lo*3,256)
    : hi+div(hi,32)+div(lo*3,256);
  const t=div(d,div(scarabTop*2,256));
  // Scarab uses movement type 2, so OpenBW takes the target's *top* speed,
  // not its present walking stride, nor the other movement types' acceleration.
  const [vx,vz]=DIRS[target.dir&255], n=target.top*t;
  return [target.x+div(vx*n,65536),target.z+div(vz*n,65536)];
}

export function scarabTargetMotion(unit, plan, version) {
  const top=FLINGY[unit.kind], m=unit.motion;
  if (!top || !m || !(m.speed>0) || !plan) return null;
  const px=weaponScaleFor(version), profile=motionFor(unit.kind,version);
  const braking=plan.mx===0 && plan.mz===0;
  if (braking && profile.stride) return null;
  // Web analogue for the original 'stopping with inertia' flag. Keep
  // using our locomotion state, without modifying the target's movement.
  const halt=braking ? brakingDistance(profile,m.speed)*px : 0;
  return {
    x:pixel(unit.x,px), z:pixel(unit.z,px), top, braking,
    destX:pixel(unit.x+(braking?halt*Math.cos(m.direction):plan.mx),px),
    destZ:pixel(unit.z+(braking?halt*Math.sin(m.direction):plan.mz),px),
    dir:Math.round(m.direction*128/Math.PI+64)&255,
  };
}

export function predictedScarabGoal(s, box, version, target, frame=0) {
  if (!target || weaponGapPx(weaponBoxFromExtents(EXTENTS,s.x,s.z,version),box)>256) return null;
  const px=weaponScaleFor(version);
  // Release+3 has the walking iscript speed; physical motion still begins at +4.
  const top=frame<s.moveFrom-1?SCARAB_INITIAL_TOP:SCARAB_WALKING_TOP;
  return sourceScarabIntercept([pixel(s.x,px),pixel(s.z,px)],target,top).map(n=>n*px);
}
