// Deterministic, conservative tactical casting. Never promises income or saves
// toward a spell at the expense of the existing immediate defense policy.
import { KINDS, kindFor, canTarget } from './roster.mjs';
import { SPECIAL_POWER_COSTS, specialPowerTargets } from './special-powers.mjs';

export const BOT_TACTICS_VERSION = 24;
export const BOT_SPECIAL_REVIEW_TICKS = 30;
const area = 26;
const near = (u, core) => Math.hypot(u.x-core.x,u.z-core.z) <= area;
export function chooseBotSpecial(state, seat, dim, core, alliedCore, pads, coreMax) {
  const value = new Map(pads.filter(p=>p.kind&&!p.locked).map(p=>[p.kind,p.cost/p.count]));
  const weight = u => (value.get(u.kind)??0) * Math.min(1,
    (u.hp+(u.sh??0))/(kindFor(u.kind,state.version).hp+kindFor(u.kind,state.version).shield));
  const protectedBy = (u,id,pos) => pos && u.target===id && near(u,pos) && canTarget(KINDS[u.kind],false);
  const pressing = u => protectedBy(u,seat.id,core) || protectedBy(u,alliedCore?.id,alliedCore);
  const clear = seat.gold >= SPECIAL_POWER_COSTS.clear ? specialPowerTargets(state,seat.id,'clear',dim,{allowBot:true}) : [];
  if (!clear.length) return null;
  const front = clear.filter(pressing);
  const danger = front.reduce((n,u)=>n+weight(u),0);
  const friendly = state.units.reduce((n,u)=>n+(u.team===seat.team&&u.hp>0&&near(u,core)?weight(u):0),0);
  const vulnerable = seat.hp<=coreMax*.45 || (alliedCore?.hp??Infinity)<=coreMax*.45;
  const emergency = front.length>=12 && danger >= Math.max(vulnerable?750:1500,friendly*1.4);
  if (seat.gold >= SPECIAL_POWER_COSTS.control) {
    const control = specialPowerTargets(state,seat.id,'control',dim,{allowBot:true});
    const gain = control.reduce((n,u)=>n+weight(u),0);
    const pressureStopped = control.filter(pressing).reduce((n,u)=>n+weight(u),0);
    const useful = control.filter(u=>canTarget(KINDS[u.kind],false)).length;
    // The expensive spell must either capture a credible counterattack or
    // prevent nearly as much immediate pressure as clearing would.
    if (control.length>=20 && useful>=10 && gain>=SPECIAL_POWER_COSTS.control/2 &&
        (!emergency || pressureStopped>=danger*.75)) return 'control';
  }
  return emergency ? 'clear' : null;
}
