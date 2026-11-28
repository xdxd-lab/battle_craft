import assert from 'node:assert/strict';
import {createSim,step,SEAT_IDS,SHOP_FIX_VERSION,LONG_SHOP_VERSION,dimFor,padWorld} from './sim.mjs';
const scenarios=[SEAT_IDS,...SEAT_IDS.map(human=>SEAT_IDS.filter(id=>id!==human))];
function observe(version,bots,seed){
  const sim=createSim({version,bots,seed}), units=Object.fromEntries(bots.map(id=>[id,new Set()]));
  const [x,z]=[sim.seats[bots[0]].commander.x,sim.seats[bots[0]].commander.z];
  let moves=0;
  for(let i=0;i<600;i++){
    for(const event of step(sim))if(event.type==='buy')units[event.seat]?.add(event.kind);
    const s=sim.seats[bots[0]].commander;if(s.x!==x||s.z!==z)moves++;
  }
  return {sim,units,moves};
}
const old=observe(LONG_SHOP_VERSION,SEAT_IDS,3);
assert(old.moves>0);
assert(SEAT_IDS.every(id=>old.sim.seats[id].buys===0),'original seed reproduces the NPC stall');
for(const bots of scenarios)for(const seed of [1,3,6,12,20]){
  const {sim,units}=observe(SHOP_FIX_VERSION,bots,seed);
  for(const id of bots){assert(sim.seats[id].buys>0,`no purchases for ${id}, seed ${seed}`);assert(units[id].size>1);}
}
const st=createSim({version:SHOP_FIX_VERSION,bots:[]});
const d=dimFor(SHOP_FIX_VERSION), seat=st.seats.N;
function run(ticks,command){
  const events=step(st,command?[{seat:'N',...command}]:[]);
  for(let i=1;i<ticks;i++)events.push(...step(st));
  return events.filter(e=>e.type==='buy');
}
const [x,z]=padWorld('N',1,d);
assert(run(70,{type:'goal',x,z}).some(e=>e.kind==='dragoon'),'free ground clicks must also work outside pad zero');
assert(run(70,{type:'shop',index:1}).length===0,'cancel must stop buying immediately');
assert(seat.shopChoice===-1&&seat.pad===-1);
assert(run(60,{type:'shop',index:11}).every(e=>e.kind==='warbringer'),'an explicit order must ignore crossing pads');
assert(seat.buys>0&&seat.pad===11);
console.log('NPC movement and purchases in spectator and all four human seats; free movement, cancellation, explicit order; v20 replay behavior retained.');
