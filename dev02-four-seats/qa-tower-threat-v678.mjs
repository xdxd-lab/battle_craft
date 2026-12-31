// F79: a tower prefers ground-capable enemies; ties, retention and timing stay as in F78.
import assert from 'node:assert/strict';
import {createSim,replay,SEAT_IDS,dimFor,TOWER_THREAT_VERSION as current} from './sim.mjs';
import {fireTowers,towerSpec,towerPosition,TOWER_VARIANTS} from './defense-tower.mjs';
import {weaponBoxPx} from './combat-reach.mjs';
import {KINDS,canTarget} from './roster.mjs';
import {SPEED_WEB_PX as px} from './motion.mjs';
import {verifyRecord} from './verify-record.mjs';

assert.equal(current,79);
const harmless=['corsair','valkyrie','scourge'], armed=['wraith','mutalisk','scout','guardian','battlecruiser'];
for(const k of harmless)assert(!canTarget(KINDS[k],false),k);
for(const k of armed)assert(canTarget(KINDS[k],false),k);
let cases=0;
// steps: [[kind, distance px, id, own team?], ...] per source frame; returns the lock after each step.
function locks(version,id,kind,steps){
  const s=createSim({version,bots:[],seed:7}), dim=dimFor(version), seat=s.seats[id], [x,z]=towerPosition(id,dim);
  const fixed=kind==='fixed', spec=towerSpec(version,fixed?'photon':kind);
  const tower={id:1,kind:fixed?'photon':kind,x,z,hp:spec.hp,sh:spec.shield,next:0};
  for(const other of SEAT_IDS){s.seats[other].tower=null;s.seats[other].fixedTowers=[];}
  if(fixed)tower.id=-1;
  seat.tower=tower;
  cases++;
  return steps.map((units,i)=>{
    const list=units.map(([k,d,uid,own])=>({id:uid,kind:k,x:x+d*px,z,hp:1e5,sh:0,team:own?seat.team:seat.team+1}));
    const boxes=new Map(list.map(u=>[u.id,weaponBoxPx(u.kind,u.x,u.z,version)]));
    fireTowers(s,list,new Map(),()=>{},boxes,100+i,1,boxes);
    return tower.lock;
  });
}
for(const id of SEAT_IDS)for(const kind of ['photon','spore','fixed'])for(const low of harmless)for(const high of armed){
  const at=(...a)=>locks(...a), label=[id,kind,low,high].join('/');
  for(const [l,h] of [[10,20],[20,10]]){
    const L=[low,60,l],H=[high,160,h];
    assert.deepEqual(at(current,id,kind,[[L,H]]),[h],label+' cold');
    assert.deepEqual(at(current,id,kind,[[H,L]]),[h],label+' roster order');
    assert.deepEqual(at(78,id,kind,[[L,H]]),[l],label+' F78');
    assert.deepEqual(at(current,id,kind,[[L],[L,H],[L]]),[l,h,l],label+' upgrade and fall back');
    assert.deepEqual(at(78,id,kind,[[L],[L,H]]),[l,l],label+' F78 retained');
    assert.deepEqual(at(current,id,kind,[[H],[H,[high,40,30],L]]),[h,h],label+' retain threat');
    assert.deepEqual(at(current,id,kind,[[L],[L,[low,40,30]]]),[l,l],label+' retain harmless');
    assert.deepEqual(at(current,id,kind,[[L,[high,600,h]]]),[l],label+' threat out of range');
    assert.deepEqual(at(current,id,kind,[[L,[high,160,h,true]]]),[l],label+' friendly');
    assert.deepEqual(at(current,id,kind,[[[high,120,l],H]]),[l],label+' same tier nearest');
    assert.deepEqual(at(current,id,kind,[[[high,120,20],[high,120,10]]]),[10],label+' same tier tie');
  }
}
// Sunken only reaches ground units, all of which can attack a base.
for(const [k,s] of Object.entries(KINDS))if(!s.air)assert(canTarget(s,false),k);
for(const id of SEAT_IDS)for(const v of [78,current])
  assert.deepEqual(locks(v,id,'sunken',[[['marine',60,10],['ultralisk',160,20]]]),[10]);
assert.equal(TOWER_VARIANTS.photon.windup,6);

// A full exported match, with a bought tower, passes the public verifier.
const record={version:current,seed:211,bots:['S','W','E'],ticks:900,commands:[{tick:600,seat:'N',type:'tower',kind:'photon'}]};
record.digest=replay(record).final;
const result=verifyRecord(JSON.stringify(record));
assert.equal(result.ok,true,JSON.stringify(result));
console.log(JSON.stringify({cases,digest:record.digest}));
