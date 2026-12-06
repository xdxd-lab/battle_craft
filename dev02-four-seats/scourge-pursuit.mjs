import { brakingDistance, motionFor } from './motion.mjs';
import { KINDS, canTarget } from './roster.mjs';
import { bwLengthPx, weaponGapPx, SCOURGE_CONTACT_PX } from './combat-reach.mjs';

export const SCOURGE_PURSUIT_VERSION = 59;
export const SCOURGE_WAYPOINT_REFRESH = 15;

// OpenBW follow_ahead_of_unit: the target's next velocity heading, but the
// pursuer's stopping distance. Web observes the preceding committed motion
// snapshot; this is an aim point for movement only, never a contact box.
export function scourgeAheadPoint(u, target, worldPerPx, edge, version) {
  const motion = target.motion;
  if (!(motion?.speed > 0) || !Number.isFinite(motion.direction)) return {x:target.x,z:target.z};
  const stop = brakingDistance(motionFor('scourge', version), u.motion?.speed ?? 0);
  if (!(stop > 0)) return {x:target.x,z:target.z};
  const sourcePixel = value => Math.floor(value / worldPerPx + 1e-9);
  const x = (sourcePixel(target.x) + Math.floor(Math.cos(motion.direction)*3*stop + 1e-9))*worldPerPx;
  const z = (sourcePixel(target.z) + Math.floor(Math.sin(motion.direction)*3*stop + 1e-9))*worldPerPx;
  return Math.max(Math.abs(x),Math.abs(z)) <= edge ? {x,z} : {x:target.x,z:target.z};
}

export function scourgePursuitPoint(u, target, frame, sourceStep, worldPerPx, edge, version) {
  if (!target) {
    delete u.scourgeWaypoint;
    return null;
  }
  const previous=u.scourgeWaypoint;
  if (previous?.target !== target.id || previous.team !== target.team || previous.owner !== u.seat) {
    // The first attack-order update heads towards the current target.
    return u.scourgeWaypoint={target:target.id,team:target.team,owner:u.seat,x:target.x,z:target.z,next:frame+SCOURGE_WAYPOINT_REFRESH};
  }
  if (!sourceStep || frame<previous.next) return previous;
  const {x,z}=scourgeAheadPoint(u,target,worldPerPx,edge,version);
  // The source timer restarts only when the destination actually changes.
  if (x!==previous.x || z!==previous.z) Object.assign(previous,{x,z,next:frame+SCOURGE_WAYPOINT_REFRESH});
  return previous;
}

// OpenBW AttackMove: 15-frame main timer, checked on the 9-frame order
// processing pulse (18 frames on an uninterrupted fresh AttackMove).
export const SCOURGE_ACQUIRE_PX = 96;
export const SCOURGE_IDLE_SCAN = 18;
export const SCOURGE_ACTIVE_SCAN = 9;

// The temporary attack-order envelope can add the pursuer's stopping
// distance. This ranks a retained threat; it does not grant weapon range.
export function scourgeMovementBonus(u,target,version) {
  const speed=u.motion?.speed??0;
  if (!(speed>0)) return 0;
  if (target.motion?.speed>0) {
    const turn=target.motion.direction-u.motion.direction;
    if (Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn)))<=Math.PI/4+1e-12) return 0;
  }
  return Math.floor(brakingDistance(motionFor('scourge',version),speed));
}

export function scourgeTarget(u, units, alive, boxes, frame, sourceStep, px, version) {
  let order=u.scourgeOrder;
  if (order?.team!==u.team || order?.seat!==u.seat) {
    order=u.scourgeOrder={team:u.team,seat:u.seat,target:0,next:frame};
  }
  const valid=t=>t&&t.hp>0&&t.team!==u.team&&KINDS[t.kind]?.air;
  const rank=t=>canTarget(KINDS[t.kind],true)?0:2;
  const here=boxes.get(u.id);
  const make=t=>({foe:t??null,inReach:!!t&&weaponGapPx(here,boxes.get(t.id))<=SCOURGE_CONTACT_PX});
  let foe=alive.get(order.target);
  if (!valid(foe)) {
    if (order.target) order.next=frame; // a lost target returns to search
    order.target=0;
    foe=null;
  }
  if(!sourceStep || frame<order.next) return make(foe);
  let retained=foe?rank(foe):Infinity;
  if (retained===0) {
    if (weaponGapPx(here,boxes.get(foe.id))<=SCOURGE_CONTACT_PX+scourgeMovementBonus(u,foe,version)) return make(foe);
    retained=1; // An out-of-envelope threat may yield to another rank-0 threat.
  }
  let bestRank=retained, bestDist=Infinity, best=null;
  const pixel=x=>Math.floor(x/px+1e-9);
  for(const target of units){
    if(!valid(target)||weaponGapPx(here,boxes.get(target.id))>SCOURGE_ACQUIRE_PX)continue;
    const r=rank(target);
    if(foe && r>=retained)continue; // a nearer target of the same priority does not replace a valid lock
    const d=bwLengthPx(Math.abs(pixel(target.x)-pixel(u.x)),Math.abs(pixel(target.z)-pixel(u.z)));
    if(r<bestRank||r===bestRank&&d<bestDist){best=target;bestRank=r;bestDist=d;}
  }
  foe=best??foe;
  order.target=foe?.id??0;
  order.next=frame+(foe?SCOURGE_ACTIVE_SCAN:SCOURGE_IDLE_SCAN);
  return make(foe);
}
