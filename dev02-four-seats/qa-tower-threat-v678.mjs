// F79: a tower prefers ground-capable enemies; ties, retention and timing stay as in F78.
import assert from 'node:assert/strict';
import {createSim,replay,SEAT_IDS,dimFor,TOWER_THREAT_VERSION as current} from './sim.mjs';
import {TOWER_THREAT_VERSION as towerVersion,fireTowers,towerSpec,towerWeaponBox,towerPosition} from './defense-tower.mjs';
import {weaponBoxPx,weaponGapPx} from './combat-reach.mjs';
import {KINDS,canTarget} from './roster.mjs';
import {SPEED_WEB_PX as px} from './motion.mjs';
import {verifyRecord} from './verify-record.mjs';

assert.equal(current,79);assert.equal(towerVersion,current);
const harmless=['corsair','valkyrie','scourge'], armed=['wraith','mutalisk','scout','guardian','battlecruiser'];
for(const k of harmless)assert(!canTarget(KINDS[k],false),k);
for(const k of armed)assert(canTarget(KINDS[k],false),k);
let cases=0;
// steps: [[kind, distance px, id, own team?], ...] per source frame; returns lock, aim and shots per step.
const locks=(...args)=>trace(...args).map(r=>r.lock);
function trace(version,id,kind,steps){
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
    const shots=[];
    fireTowers(s,list,new Map(),(type,_,e)=>{if(type==='tower-fire')shots.push(e.to);},boxes,100+i,1,boxes);
    return {lock:tower.lock,aim:tower.aim-100,next:tower.next,shots,gaps:list.map(u=>weaponGapPx(towerWeaponBox(tower,fixed||version>=39?version:undefined),boxes.get(u.id)))};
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
// Roster order never releases a lock early: a nearer same-tier unit is walked first.
for(const id of SEAT_IDS)for(const kind of ['photon','spore','fixed'])for(const k of ['corsair','wraith'])
  assert.deepEqual(locks(current,id,kind,[[[k,160,10]],[[k,40,5],[k,160,10]]]),[10,10],k);
// Range edge: 0 px and exactly 224 px are eligible, 225 px is not.
for(const kind of ['photon','spore']){
  const gapAt=d=>trace(current,'S',kind,[[['wraith',d,10]]])[0];
  assert.equal(gapAt(0).gaps[0],0);assert.equal(gapAt(0).lock,10);
  const seen=new Map();
  for(let d=230;d<290;d++){const r=gapAt(d);seen.set(r.gaps[0],r.lock);}
  assert.equal(seen.get(224),10,kind);assert(seen.has(225));assert.equal(seen.get(225),undefined,kind);
}
// Timing: a switch restarts the wind-up only; the cooldown keeps running.
const many=(n,units)=>Array.from({length:n},()=>units), LOW=['corsair',60,10], HIGH=['wraith',160,20];
const fired=rows=>rows.flatMap((r,i)=>r.shots.map(to=>[i,to]));
for(const kind of ['photon','fixed']){
  assert.deepEqual(fired(trace(current,'S',kind,many(30,[LOW]))),[[6,10],[28,10]],kind);
  assert.deepEqual(fired(trace(current,'S',kind,[...many(3,[LOW]),...many(9,[LOW,HIGH])])),[[9,20]],kind+' mid wind-up');
  assert.deepEqual(fired(trace(current,'S',kind,[...many(12,[LOW]),...many(20,[LOW,HIGH])])),[[6,10],[28,20]],kind+' mid cooldown');
  assert.deepEqual(fired(trace(78,'S',kind,[...many(12,[LOW]),...many(20,[LOW,HIGH])])),[[6,10],[28,10]],kind+' F78');
}
assert.deepEqual(fired(trace(current,'S','spore',[...many(5,[LOW]),...many(15,[LOW,HIGH])])),[[0,10],[15,20]]);

// Sunken only reaches ground units, all of which can attack a base.
for(const [k,s] of Object.entries(KINDS))if(!s.air)assert(canTarget(s,false),k);
for(const id of SEAT_IDS)for(const v of [78,current])
  assert.deepEqual(locks(v,id,'sunken',[[['marine',60,10],['ultralisk',160,20]]]),[10]);

// A full exported match, with a bought tower, passes the public verifier.
const record={version:current,seed:211,bots:['S','W','E'],ticks:900,commands:[{tick:600,seat:'N',type:'tower',kind:'photon'}]};
const played=replay(record);
assert(played.log.some(e=>e.type==='tower-build'));
record.digest=played.final;
const result=verifyRecord(JSON.stringify(record));
assert.equal(result.ok,true,JSON.stringify(result));
console.log(JSON.stringify({cases,digest:record.digest}));
