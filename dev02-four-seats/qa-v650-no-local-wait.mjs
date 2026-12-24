import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGroundOccupancy} from './ground-occupancy.mjs';
import {SPEED_WEB_PX as px} from './motion.mjs';
import {rosterFor} from './roster.mjs';
import {RULES,dimFor,createSim,step,padsFor,digest,replay,SOURCE_REGENERATION_VERSION as old,NO_LOCAL_WAIT_VERSION as next} from './sim.mjs';

const {sourceLocalCollision:oldWait,...oldField}=dimFor(old);
const {sourceLocalCollision:newWait,...newField}=dimFor(next);
assert.equal(oldWait,true);
assert.equal(newWait,false);
assert.deepEqual(newField,oldField);
assert.deepEqual(padsFor(next),padsFor(old));
assert.deepEqual(rosterFor(next),rosterFor(old));
const html=v=>readFileSync(new URL('battle_craft-v6-'+v+'.html',import.meta.url),'utf8');
assert.equal(html(50),html(49).replaceAll('v6-49','v6-50').replace('data-match="66"','data-match="67"').replace('出兵區視線與紀錄下載','取消單兵等待'));
assert.match(readFileSync(new URL('main.js',import.meta.url),'utf8'), /S\.NO_LOCAL_WAIT_VERSION,S\.WARBRINGER_FIDELITY_VERSION,S\.SCARAB_EARLY_CONTACT_VERSION,S\.DEFEAT_RESIDUAL_VERSION,S\.SPEED_AIR_PLACEMENT_VERSION,S\.ARCHON_STRUCTURE_SPLASH_VERSION,S\.HALO_BULLET_CAP_VERSION,S\.ONCE_PER_TOWER_KIND_VERSION,S\.LOSSLESS_DEPLOYMENT_VERSION,S\.AIR_WEAPON_FOLLOWUP_VERSION\]\.includes\(requestedMatch\)/);

const units=[{id:1,x:0,z:0,kind:'dragoon',team:0},{id:2,x:33*px,z:0,kind:'dragoon',team:0}];
const blocker={id:2,dx:4*px,dz:0,goalX:200*px,goalZ:0};
const intents=[{id:1,dx:6*px,dz:0,goalX:120*px,goalZ:0},blocker];
const move=(v,intents)=>createGroundOccupancy(units,dimFor(v),RULES).resolve(intents).get(1);
assert.equal(move(old,intents).mode,'wait-free');
assert.equal(move(next,intents).mode,'sidestep');
assert.equal(move(next,intents).localWait,undefined);
assert.deepEqual(move(old,intents.slice(0,1)),move(next,intents.slice(0,1))); // stationary blocker

const sample=v=>{const index=padsFor(v).findIndex(p=>p.kind==='dragoon');return {
  version:v,seed:421,bots:[],ticks:400,
  commands:['W','N'].map(seat=>({tick:1,seat,type:'shop',index})).concat(['W','N'].map(seat=>({tick:300,seat,type:'stop'}))),
};};
const previous=replay(sample(old));
assert.deepEqual([previous.final,previous.events],['77bf6cda','d401adaa']);
const idle=version=>replay({version,seed:23,bots:[],ticks:7200,commands:[]});
const a=idle(old),b=idle(next),balances=r=>Object.fromEntries(Object.entries(r.state.seats).map(([k,s])=>[k,s.gold]));
assert.deepEqual([a.final,a.events],['eb8802df','3d08c6b3']);
assert.deepEqual(balances(b),balances(a));
assert.equal(b.events,a.events);
const record=sample(next),live=createSim(record);
for(let t=1;t<=record.ticks;t++){
  step(live,record.commands.filter(c=>c.tick===t));
  assert(live.units.every(u=>u.motion?.localWait===undefined));
}
const playback=replay(JSON.parse(JSON.stringify(record)));
assert.equal(playback.state.version,67);
assert.equal(playback.final,digest(live));
assert.equal(playback.log.filter(e=>e.type==='buy').length,4);
console.log('v6-50: matching v6-49 geometry / roster / economy; original replay hashes unchanged; immediate sidestep and sim67 replay verified');
