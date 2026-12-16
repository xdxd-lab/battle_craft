import assert from 'node:assert/strict';
import {createSim,step,padsFor,coreMax,coreShieldMax,HZ} from './sim.mjs';
const V=32, state=createSim({version:V,bots:[]});
const index=padsFor(V).findIndex(p=>p.kind==='guardian');
let launches=0, firstHull=null, firstShieldDown=null;
while(state.tick<15*60*HZ&&state.seats.S.alive){
  const events=step(state,state.tick===0?[{type:'shop',seat:'N',index}]:[]);
  launches+=events.filter(e=>e.type==='launch'&&e.kind==='guardian').length;
  if(state.seats.S.sh===0)firstShieldDown??=state.tick;
  if(state.seats.S.hp<coreMax(V))firstHull??=state.tick;
}
assert.equal(coreShieldMax(V),9999);
assert(launches>0&&firstShieldDown!==null&&firstHull!==null&&!state.seats.S.alive);
console.log({tick:state.tick,batches:state.seats.N.buys,launches,firstShieldDown,firstHull});
