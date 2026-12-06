// Visual motion only: do not couple rolls to targeting, weapon delivery or state.
const limits={wraith:.19,scout:.154,valkyrie:.072,battlecruiser:.052,corsair:.175};
export const usesFlightBank=kind=>Object.hasOwn(limits,kind);
const bound=(v,l)=>Math.max(-l,Math.min(l,v));
export function advanceFlightBank(kind,prev,dx,dz,seat){
  const dist=Math.hypot(dx,dz);
  const moving=Number.isFinite(dist)&&dist>.006&&dist<1.5;
  const same=prev?.seat===seat,from=same?prev.roll:0;
  // Legacy motion has occasional no-source-frame ticks at 30 Hz. Hold one
  // sample for comparison across that gap, but decay while actually level.
  const carry=dist<=.006&&same&&prev.idle===0;
  const x=moving?dx/dist:carry?prev.x:0,z=moving?dz/dist:carry?prev.z:0;
  let goal=0;
  if(moving&&same&&prev.idle<=1&&(prev.x||prev.z)){
    const yaw=Math.atan2(prev.z*x-prev.x*z,prev.x*x+prev.z*z);
    // A large discontinuity is a reset, not an instruction to roll over.
    if(Math.abs(yaw)<1.3)goal=-bound(yaw*1.6,1)*(limits[kind]??0);
  }
  let roll=from+(goal-from)*(goal?.47:.42);
  if(Math.abs(roll)<.001&&goal===0)roll=0;
  return {seat,idle:moving?0:carry?1:2,x,z,from,roll};
}
export const flightBankPose=(motion,k)=>motion?motion.from+(motion.roll-motion.from)*k:0;
