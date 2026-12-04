#!/usr/bin/env node
// Deterministic paired BattleCraft v6-27 income experiments; no original map emulation.
// node research/tools/compare-economy-variants.mjs [seconds=240] [seed,seed=421,943]
// Reproduce the uncapped density stress probe: ... 75 421 --stress
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as current from '../../dev02-four-seats/sim.mjs';

const simUrl = new URL('../../dev02-four-seats/sim.mjs',import.meta.url);
const source = readFileSync(simUrl,'utf8');
const V = current.PROBE_INCOME_VERSION;
assert.equal(V,48,'Compare against the published v6-27 rules, not another default');
const HZ = current.HZ;
assert.equal(HZ,30);
const replaceOnce = (body,old,next) => {
  assert(body.includes(old), `Expected v6-27 code anchor: ${old}`);
  assert.equal(body.indexOf(old),body.lastIndexOf(old), 'Ambiguous code anchor');
  return body.replace(old,next);
};
// Source-level comparison in a transient in-memory module only. Rewrite static relative imports
// to local URLs; do not touch checked-in sim or affect older replays.
let candidateSource = replaceOnce(source,'  if (pays) for (const s of live) s.gold += econ.income ?? 1;',`  if (state.version === PROBE_INCOME_VERSION ? (() => {
    const age = state.tick * 1000 - 84 * HZ;
    return age >= 0 && Math.floor(age/(754*HZ)) > Math.floor((age-1000)/(754*HZ));
  })() : pays) for (const s of live) s.gold += econ.income ?? 1;`);
candidateSource = candidateSource.replace(/\bfrom\s+(['"])(\.\.?\/[^'"]+)\1/g,(_all,q,path)=>`from ${q}${new URL(path,simUrl).href}${q}`);
const faster = await import(`data:text/javascript;base64,${Buffer.from(candidateSource).toString('base64')}`);
const seats = ['N','W','S','E'];
const thresholds = [150,200,300,500,4500,6000];
const checkpoints = [60,120,240];
const stress = process.argv.includes('--stress');
const limit = Number(process.argv[2] ?? (stress?75:240));
assert(Number.isInteger(limit) && limit >= 1 && limit <= 300);
const seeds = (process.argv[3] ?? (stress?'421':'421,943')).split(',').map(Number);
assert(seeds.length && seeds.every(s=>Number.isInteger(s)&&s>=0&&s<=0xffffffff));
const noSpend = sim => {
  const s = sim.createSim({seed:42,version:V,bots:[]}), totals = {}, crossed = {};
  for(let t=1;t<=240*HZ;t++){
    const events = sim.step(s);
    assert.equal(events.some(e=>e.type==='buy'),false);
    const gold=s.seats.N.gold;
    for(const k of thresholds)if(crossed[k]===undefined&&gold>=k)crossed[k]=t/HZ;
    if(checkpoints.includes(t/HZ))totals[t/HZ]=gold;
  }
  return {totals,crossed};
};
const anchors = {A:noSpend(current),B:noSpend(faster)};
assert.deepEqual(Object.values(anchors.A.totals),[2985,6050,12255]);
assert.deepEqual(Object.values(anchors.B.totals),[4140,8395,16945]);
const padIndex = kind => {
  const index = current.padsFor(V).findIndex(x=>x.kind===kind);
  assert(index>=0,kind);
  return index;
};
const cmd = (seconds, assignments) => [Math.round(seconds*HZ)+1,Object.entries(assignments).map(([seat,kind])=>({seat,type:'shop',index:padIndex(kind)}))];
const opening = kinds => Object.fromEntries(seats.map((s,i)=>[s,kinds[i]]));
const scenarios = [
  {label:'marine-vs-firebat',moves:[cmd(0,opening(['marine','marine','firebat','firebat']))]},
  {label:'ground-vs-air',moves:[cmd(0,opening(['hydralisk','dragoon','guardian','scout']))]},
  {label:'alternating',moves:[
    cmd(0,opening(['marine','zealot','firebat','marine'])),
    cmd(60,opening(['dragoon','scourge','guardian','hydralisk'])),
    cmd(120,opening(['ultralisk','marine','dragoon','battlecruiser'])),
  ]},
  {label:'mixed-late-game',moves:[
    cmd(0,opening(['marine','scout','hydralisk','firebat'])),
    cmd(60,opening(['battlecruiser','guardian','archon','dragoon'])),
    cmd(120,opening(['wraith','valkyrie','scout','scourge'])),
  ]},
];
const waveSeconds = 20;
const trial = (sim,seed,scenario) => {
  const live=sim.createSim({seed,version:V,bots:[]});
  const commands=new Map(scenario.moves), first={}, purchases=Object.fromEntries(seats.map(s=>[s,0]));
  const doctrine=new Map(), pendingCancel=new Map();
  let peak=0, sum=0, samples=0;
  const snapshots={};
  while (live.tick < limit*HZ && live.mode==='play') {
    const tick=live.tick+1;
    for(const move of commands.get(tick)??[]) doctrine.set(move.seat,move.index);
    const orders=[];
    if(stress)orders.push(...(commands.get(tick)??[]));
    else for(const seat of seats){
      const cancel=pendingCancel.get(seat);
      if(cancel!==undefined){
        if(live.seats[seat].shopChoice===cancel) orders.push({seat,type:'shop',index:cancel});
        pendingCancel.delete(seat);
      } else if((tick-1)%(waveSeconds*HZ)===0 && doctrine.has(seat) && live.seats[seat].shopChoice!==doctrine.get(seat)){
        orders.push({seat,type:'shop',index:doctrine.get(seat)});
      }
    }
    const events=sim.step(live,orders);
    // One purchased batch per armed period/seat. Cancel via the ordinary player
    // command on the next tick, rather than rewriting any simulation state.
    for (const e of events) if(e.type==='buy'){
      first[e.seat]??=e.tick/HZ; purchases[e.seat]++;
      const index=live.seats[e.seat].shopChoice;
      if(!stress && Number.isInteger(index) && index>=0)pendingCancel.set(e.seat,index);
    }
    peak=Math.max(peak,live.units.length);
    if(live.tick%HZ===0){sum+=live.units.length;samples++;}
    if(checkpoints.includes(live.tick/HZ))snapshots[live.tick/HZ]=live.units.length;
  }
  return {first,purchases,peak,meanUnits:samples?+(sum/samples).toFixed(1):0,
    unitCheckpoints:snapshots,time:live.tick/HZ,winner:live.winner,mode:live.mode,
    deployed:seats.reduce((s,id)=>s+live.seats[id].deployed,0),
    health:Object.fromEntries(seats.map(id=>[id,Math.round(live.seats[id].hp+live.seats[id].sh)]))};
};
const round=x=>+x.toFixed(2);
const average=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null;
const compactR = p => ({firstAcrossSeats:round(average(Object.values(p.first))??0),peak:p.peak,deployed:p.deployed,meanUnits:p.meanUnits,result:p.mode==='play'?'ongoing':p.winner,time:p.time});
const pairs=[];
for(const scenario of (stress?scenarios.slice(0,1):scenarios)) for(const seed of seeds) {
  const A=trial(current,seed,scenario), B=trial(faster,seed,scenario);
  pairs.push({scenario:scenario.label,seed,A,B});
  console.error(JSON.stringify({scenario:scenario.label,seed,A:compactR(A),B:compactR(B)}));
}
const firstDelta=pairs.flatMap(({A,B})=>seats.filter(s=>A.first[s]!==undefined&&B.first[s]!==undefined).map(s=>B.first[s]-A.first[s]));
const result={
  scope:stress?'Web v6-27 unlimited four-seat single-unit shop stress (Marines vs Firebats), no renderer/handset FPS or original map rerun.':'Web v6-27 deterministic CPU paired scenarios. Each seat can arm a purchase every 20 game seconds, with no repeated buying after its first batch until re-armed. This paces test workload and is not a crowd stress test, handset FPS or original map rerun.',
  variants:{A:'+35 first tick 2, 1302 ms thereafter; current +75 and +23',B:'+35 first at 84 ms, then 754 ms on next fixed tick; same +75 and +23'},
  limitSeconds:limit,seeds,anchors,pairs,
  aggregate:{
    pairedSeatFirstPurchaseMeanDeltaSeconds:round(average(firstDelta)??0),
    peakMeanA:round(average(pairs.map(x=>x.A.peak))),
    peakMeanB:round(average(pairs.map(x=>x.B.peak))),
    deployedMeanA:round(average(pairs.map(x=>x.A.deployed))),
    deployedMeanB:round(average(pairs.map(x=>x.B.deployed))),
    meanOnFieldA:round(average(pairs.map(x=>x.A.meanUnits))),
    meanOnFieldB:round(average(pairs.map(x=>x.B.meanUnits))),
    finishedA:pairs.filter(x=>x.A.mode!=='play').length,
    finishedB:pairs.filter(x=>x.B.mode!=='play').length,
    endResultChanges:pairs.filter(x=>x.A.mode!==x.B.mode||x.A.winner!==x.B.winner).length,
  }
};
console.log(JSON.stringify(result,null,2));
