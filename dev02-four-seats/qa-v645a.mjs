// Replay isolation and direct-contact regression for the v6-45a trial.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGroundOccupancy} from './ground-occupancy.mjs';
import {SPEED_WEB_PX as px} from './motion.mjs';
import {RULES,dimFor,createSim,step,padsFor,digest,replay,SOURCE_LOCAL_COLLISION_VERSION as base,NO_LOCAL_WAIT_TRIAL_VERSION as trial} from './sim.mjs';

const {sourceLocalCollision:oldWait,...oldField}=dimFor(base);
const {sourceLocalCollision:newWait,...newField}=dimFor(trial);
assert.equal(oldWait,true);
assert.equal(newWait,false);
assert.deepEqual(newField,oldField);
assert.deepEqual(padsFor(trial),padsFor(base));
assert.match(readFileSync(new URL('battle_craft-v6-45a.html',import.meta.url),'utf8'), new RegExp('data-match="'+trial+'"'));
assert.match(readFileSync(new URL('battle_craft-v6-45.html',import.meta.url),'utf8'), new RegExp('data-match="'+base+'"'));

const units=[
  {id:1,x:0,z:0,kind:'dragoon',team:0,dx:1,dz:0},
  {id:2,x:33*px,z:0,kind:'dragoon',team:0,dx:1,dz:0},
];
const intents=[
  {id:1,dx:6*px,dz:0,goalX:120*px,goalZ:0},
  {id:2,dx:4*px,dz:0,goalX:200*px,goalZ:0},
];
const move = v=>createGroundOccupancy(units,dimFor(v),RULES).resolve(intents).get(1);
assert.equal(move(base).mode,'wait-free');
assert.equal(move(trial).mode,'sidestep');
assert.equal(move(trial).localWait,undefined);
assert.deepEqual(move(trial),move(62));

const fixture=v=>{const index=padsFor(v).findIndex(p=>p.kind==='dragoon');return {
  version:v,seed:421,bots:[],ticks:400,
  commands:['W','N'].map(seat=>({tick:1,seat,type:'shop',index})).concat(['W','N'].map(seat=>({tick:300,seat,type:'stop'}))),
};};
const original=replay(fixture(base));
assert.deepEqual([original.final,original.events],['69174cf7','d401adaa']);
const record=fixture(trial), live=createSim(record);
for(let t=1;t<=record.ticks;t++){
  step(live,record.commands.filter(c=>c.tick===t));
  assert(live.units.every(u=>u.motion?.localWait===undefined));
}
const trialReplay=replay(JSON.parse(JSON.stringify(record)));
assert.equal(trialReplay.final,digest(live));
assert.equal(trialReplay.state.version,trial);
assert.equal(trialReplay.events,original.events);
assert.equal(trialReplay.log.filter(e=>e.type==='buy').length,4);
const {version:_a,...trialState}=trialReplay.state;
const {version:_b,...legacyState}=replay(fixture(62)).state;
assert.deepEqual(trialState,legacyState); // identical to pre-wait movement on this fixture; not a general equivalence claim.
console.log('v6-45a branch: unchanged field/roster; immediate legal sidestep; old sim63 replay digest exact; new replay',trialReplay.final,trialReplay.events);
