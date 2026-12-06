// CLI: node dev02-four-seats/qa-v645-traffic.mjs
// Source-coordinate fixture geometry, but deliberately tests the WEB movement
// solver. Never treat these frame numbers as observations from a Blizzard client.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createGroundOccupancy,groundOverlap} from './ground-occupancy.mjs';
import {SPEED_WEB_PX as px,motionDisplacement} from './motion.mjs';
import {dimFor,RULES,replay,padsFor,createSim,step,digest} from './sim.mjs';
const geom=dimFor;assert(!geom(62).sourceLocalCollision && geom(63).sourceLocalCollision);
const mover=(id,x,z,gx,gz,team=0)=>({id,kind:'dragoon',team,seat:'W',hp:720,x:x*px,z:z*px,gx:gx*px,gz:gz*px});
function run(v,initial,frames,reverse=false) {
  const dim=geom(v), units=structuredClone(initial), trace=[], stats={wait:0,slide:0}, lateral=units.map(()=>0);
  for(let f=0;f<frames;f++){
    const intents=units.map(u=>{
      const p={mx:u.gx-u.x,mz:u.gz-u.z},n=Math.hypot(p.mx,p.mz);
      const [dx,dz]=motionDisplacement(u,p,1,v);
      return {id:u.id,dx,dz,side:u.motion?.sidestep||0,allowSidestep:n>.03,lookAhead:Math.min(.62,n),goalX:u.gx,goalZ:u.gz};
    });
    const res=createGroundOccupancy(reverse?[...units].reverse():units,dim,RULES).resolve(reverse?intents.reverse():intents,f);
    const states=[];
    for(const [i,u] of units.entries()){
      const q=res.get(u.id);
      assert(q); u.x=q.x;u.z=q.z;u.motion.sidestep=q.side;
      if(q.mode==='blocked' || q.mode==='wait-free') u.motion.speed=0;
      if(q.localWait)u.motion.localWait=q.localWait;else delete u.motion.localWait;
      if(q.mode==='wait-free')stats.wait++;if(q.mode==='sidestep')stats.slide++;
      if(initial[i].gz===initial[i].z)lateral[i]=Math.max(lateral[i],Math.abs(u.z-initial[i].z)/px);
      else if(initial[i].gx===initial[i].x)lateral[i]=Math.max(lateral[i],Math.abs(u.x-initial[i].x)/px);
      states.push([u.x,u.z,q.mode,q.localWait??null]);
    }
    for(let i=0;i<units.length;i++)for(let j=i+1;j<units.length;j++)assert(!groundOverlap(units[i],units[j],dim),'interpenetration');
    trace.push(states);
  }
  const arrived=units.filter(u=>Math.hypot(u.gx-u.x,u.gz-u.z)<.001).length;
  return {arrived,stats,lateral:lateral.map(x=>+x.toFixed(2)),digest:createHash('sha256').update(JSON.stringify(trace)).digest('hex').slice(0,12)};
}
const mature=(id,x,z,gx,gz,team)=>{const u=mover(id,x,z,gx,gz,team);const a=Math.atan2(gz-z,gx-x);return {...u,dx:Math.cos(a),dz:Math.sin(a)}};
const scenes={
  crossing:[mature(1,-64,0,128,0),mature(2,0,64,0,-128)],
  crossEarly:[mature(1,-64,0,128,0),mature(2,0,48,0,-128)],
  crossLate:[mature(1,-64,0,128,0),mature(2,0,80,0,-128)],
  departure:[mature(1,-64,0,128,0),mature(2,-26,0,128,0)],
  stationary:[mature(1,-64,0,128,0),mature(2,0,0,0,0)],
};
for(const [name,units] of Object.entries(scenes)){
  const legacy=run(62,units,150), current=run(63,units,150);
  assert.deepEqual(run(63,units,150,true),current,'permutation/repeat');
  assert.equal(legacy.stats.wait,0); if(name==='stationary'){assert.equal(current.stats.wait,0);assert.equal(current.lateral[1],0);}
  if(name==='crossing'){assert.equal(current.arrived,2);}
  console.log(name,JSON.stringify({legacy,current}));
}
// Isolate WaitFree: two moving allied boxes with an exact, blocked next step;
// a monitor of a box farther ahead must not arm wait. Only the mover pauses.
const unit=mature(1,0,0,120,0), other=mature(2,33,0,200,0);
const d=(id,dx,dz,gx,gz)=>({id,dx:dx*px,dz:dz*px,goalX:gx*px,goalZ:gz*px,allowSidestep:true});
function probe(v,other,intents,frame=0){return createGroundOccupancy([unit,other],geom(v),RULES).resolve(intents,frame).get(1);}
const directed=[d(1,6,0,120,0),d(2,4,0,200,0)];
let q=probe(63,other,directed);assert.equal(q.mode,'wait-free');assert.deepEqual(q.localWait,{id:2,count:1});
assert.equal(q.x,unit.x);assert.equal(q.z,unit.z);
assert.equal(probe(62,other,directed).localWait,undefined);
assert.notEqual(probe(63,{...other,team:1},directed).mode,'wait-free');
assert.notEqual(probe(63,other,[directed[0],d(2,-4,0,-120,0)]).mode,'wait-free');
assert.notEqual(probe(63,other,[directed[0],{...directed[1],allowSidestep:false}]).mode,'wait-free');
assert.notEqual(probe(63,other,[{...directed[0],allowSidestep:false},directed[1]]).mode,'wait-free');
assert.notEqual(probe(63,other,[d(1,6,0,33,0),directed[1]]).mode,'wait-free');
unit.motion={localWait:{id:2,count:12}};
assert.equal(probe(63,{...other,x:45*px},directed).mode,'straight','space opened');
unit.motion.localWait.count=24;
assert.equal(probe(63,other,directed).mode,'sidestep','bounded re-evaluation retries existing swept steering');
delete unit.motion;
// Occupied single-file corridor: pack touching boxes across full corridor. No
// implicit relocation of idle blockers and no result promises all units pass.
const shoulder=[...Array(10)].map((_,i)=>mature(40+i,160,-144+i*32,160,-144+i*32));
const upstream=mature(1,100,-16,220,-16);
const jam=run(63,[upstream,...shoulder],140);assert.equal(jam.arrived,10);
assert.deepEqual(jam,run(63,[upstream,...shoulder],140,true));
console.log('packed',JSON.stringify(jam));

// Replay the actual purchase controls, not synthesized unit positions: two allies
// purchase Fenix with earned income, then release both selectors. Capture a
// sim62 checksum obtained independently from the v6-44 release before the patch.
for(const version of [62,63]){
  const index=padsFor(version).findIndex(p=>p.kind==='dragoon');
  const record={version,bots:[],seed:421,ticks:400,commands:['W','N'].map(seat=>({tick:1,seat,type:'shop',index}))
    .concat(['W','N'].map(seat=>({tick:300,seat,type:'stop'})))};
  const live=createSim(record);let hadWait=false;
  for(let t=1;t<=record.ticks;t++){
    step(live,record.commands.filter(c=>c.tick===t));
    hadWait ||= live.units.some(u=>u.motion?.localWait?.id!=null);
  }
  const result=replay(JSON.parse(JSON.stringify(record)));
  assert.equal(result.final,digest(live));assert.equal(hadWait,version===63);
  assert.equal(result.log.filter(e=>e.type==='buy').length,4);
  if(version===62)assert.deepEqual([result.final,result.events],['536a417b','d401adaa']);
  console.log('purchase replay',version,result.final,result.events,'wait observed:',hadWait);
}
