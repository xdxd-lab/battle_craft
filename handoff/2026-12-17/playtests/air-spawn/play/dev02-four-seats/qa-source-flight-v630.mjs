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

// At a fixed detonation point, extra air units are still judged with the old
// collateral footprint, independently of source-scale primary rocket landing.
{
  const {createSim,step}=await import('./sim.mjs');
  const {unitStats}=await import('./roster.mjs');
  const {weaponScaleFor}=await import('./combat-reach.mjs');
  const s=createSim({version:V,bots:[]}), z=-7.5;
  const make=(id,x)=>({id,kind:'scout',seat:'S',team:s.seats.S.team,x,z,cd:1000,lat:0,dx:1,dz:0,...unitStats('scout',V)});
  const primary=make(1,0), near=make(2,.7), outsideOld=make(3,1.8);
  s.units.push(primary,near,outsideOld); s.serial=3; s.shotSerial=1; s.tick=1;
  const health=u=>u.hp+u.sh;
  const before=s.units.map(health);
  s.shots.push({id:1,kind:'valkyrie',from:9,seat:'N',team:s.seats.N.team,target:1,core:null,hop:0,w:1,
    specialFlight:'halo',offset:0,visible:true,releaseFrame:0,expires:0,side:1,heading:0,speed:0,pixelScale:weaponScaleFor(V),x:0,z,tx:0,tz:z});
  step(s);
  assert(health(primary)<before[0]&&health(near)<before[1],'primary and existing nearby effect are active');
  assert.equal(health(outsideOld),before[2],'flight correction must not expand collateral splash radius');
}
