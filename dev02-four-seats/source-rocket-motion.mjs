// Candidate physical flight, not an impact-frame correction table.
// OpenBW 4b046d5f: unit_turn_rate(), update_current_speed_towards_waypoint()
// and finish_flingy_movement() for acceleration-mode flingies.
import { bwLengthPx } from "./combat-reach.mjs";
const TAN = [7,13,19,26,32,38,45,51,58,65,71,78,85,92,99,107,114,122,129,137,146,154,163,172,181,190,200,211,221,233,244,256,269,283,297,312,329,346,364,384,405,428,452,479,509,542,578,619,664,716,775,844,926,1023,1141,1287,1476,1726,2076,2600,3471,5211,10429,4294967295];
const qAngle = Math.PI/128, wrap=x=>((x+128)%256+256)%256-128;
const velocities=Array.from({length:256},(_,i)=>[Math.round(Math.cos(i*qAngle)*256),Math.round(Math.sin(i*qAngle)*256)]);
function sourceAngle(x,z) {
  if(!x)return z<=0?-64:64;
  const ratio=Math.trunc(256*z/x), abs=Math.abs(ratio);
  let low=0, high=TAN.length-1;
  while(low<high) {const mid=(low+high)>>>1; if(TAN[mid]<abs)low=mid+1;else high=mid;}
  return wrap((x>0?0:128)+(ratio<0?-low:low));
}
export function curvedRocketStep(rocket, pixelScale, profile) {
  const dx=(rocket.tx-rocket.x)/pixelScale,dz=(rocket.tz-rocket.z)/pixelScale;
  const remaining=bwLengthPx(Math.abs(Math.round(dx*256)),Math.abs(Math.round(dz*256)))/256;
  const from=(rocket.turns??rocket.heading)/qAngle;
  const dir=Math.round(from), vx=Math.floor(rocket.tx/pixelScale+1e-9)-Math.floor(rocket.x/pixelScale+1e-9), vz=Math.floor(rocket.tz/pixelScale+1e-9)-Math.floor(rocket.z/pixelScale+1e-9), aim=sourceAngle(vx,vz);
  const rate=rocket.sourceTurnRate??profile.turn;
  const limit=Math.floor(rate/2), ex=wrap(aim-dir);
  const turn=Math.max(-limit,Math.min(limit,ex));
  const stepAngle=(dir+turn)*qAngle;
  const old=rocket.flightSpeed??rocket.speed??0, accel=profile.accel;
  const near=bwLengthPx(Math.abs(vx),Math.abs(vz));
  const turningIsSafe=ex===turn || near>=32 || Math.floor(Math.floor(Math.floor((Math.abs(ex-turn)*2+rate-1)/rate)*old/256)*1.5)<=near;
  const v=Math.max(0,Math.min(profile.speed,old+(turningIsSafe?accel:-accel)));
  if(rocket.turns!==undefined){rocket.turns=stepAngle;rocket.flightSpeed=v;}
  else{rocket.heading=stepAngle;rocket.speed=v;}
  if(rocket.lastRocketTx!==rocket.tx||rocket.lastRocketTz!==rocket.tz)rocket.sourceTurnPending=true;
  rocket.lastRocketTx=rocket.tx;rocket.lastRocketTz=rocket.tz;
  if(rocket.sourceTurnPending){
    const visual=rocket.sourceVisualDir??dir, delta=wrap(aim-visual);
    rocket.sourceVisualDir=wrap(visual+Math.max(-rate,Math.min(rate,delta)));
    rocket.sourceTurnRate=rate+1;
    if(turn===ex&&rocket.sourceVisualDir===aim)rocket.sourceTurnPending=false;
  }
  const reach=v/256;
  if(remaining<=reach+1e-7){rocket.x=rocket.tx;rocket.z=rocket.tz;return true;}
  // fixed-point source uses a quantized direction table and floors subpixels.
  const [cx,cz]=velocities[(dir+turn)&255];
  rocket.x+=Math.floor(cx*v/256)*pixelScale/256;
  rocket.z+=Math.floor(cz*v/256)*pixelScale/256;
  return false;
}
