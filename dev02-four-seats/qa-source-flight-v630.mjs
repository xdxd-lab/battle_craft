import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { probe } from './attack-cadence-probe.mjs';
import { EXTENDED_SOURCE_ATTACK_VERSION as V, economyFor } from './sim.mjs';
const kinds={10:'firebat',20:'marine',21:'wraith',28:'battlecruiser',44:'guardian',48:'ultralisk',55:'mutalisk',58:'valkyrie',76:'archon',77:'zealot',88:'scout'};
const ref=JSON.parse(readFileSync(new URL('../research/attack-cadence-reference/flight-v52.json',import.meta.url)));
const aggregate={still:0,moving:0,haloBursts:0,exact:0,maxError:0};
const compare=(actual,wanted,tol,label)=>{
 assert.equal(actual.length,wanted.length,label+' count');
 assert(actual.every((x,i)=>Math.abs(x-wanted[i])<=tol),`${label}: ${actual} vs ${wanted}`);
};
assert.deepEqual(economyFor(V),economyFor(51));
for(const f of ref){
 const attacker=kinds[f.id], target=kinds[f.target], label=[f.k,attacker,target,f.edge,f.seed].join('/');
 const targetPath=f.path&&new Map(f.path.map(([i,x,z])=>[i,[x,z]]));
 const run=(seed)=>probe(attacker,target,V,seed,{edge:f.edge,targetPath,limit:95}).bursts[0];
 let shot=run(f.seed);
 // Original uses shared combat randomness; the web uses a replay-stable
 // independent stream. Match a recorded launch side without fitting hit times.
 if(f.side!==undefined){
   assert.notEqual(shot.firstRocketSide,undefined,label+' launch side');
   for(let s=1;shot.firstRocketSide!==f.side&&s<25;s++)shot=run(s);
   assert.equal(shot.firstRocketSide,f.side,label+' direction coverage');
 }
 const hit=f.id!==77&&shot.impact.length?shot.impact.map(q=>q.frame-shot.start):shot.targetLoss.map(x=>x-shot.start);
 const err=Math.abs(hit[0]-f.hit[0]); assert(err<=1,label+': first impact error '+err);
 aggregate[f.k]++; aggregate.exact+=err===0?1:0; aggregate.maxError=Math.max(aggregate.maxError,err);
 if(f.side!==undefined){compare(shot.release.map(x=>x-shot.start),f.release,0,label+' release');compare(hit,f.hit,0,label+' circle of fire');aggregate.haloBursts++;}
}
assert.equal(aggregate.still,153);assert.equal(aggregate.moving,27);assert.equal(aggregate.haloBursts,9);
console.log(JSON.stringify(aggregate));
