import assert from 'node:assert/strict';
import { createSim, step, SCARAB_EARLY_CONTACT_VERSION as modern } from './sim.mjs';
import { framesAt, unitStats } from './roster.mjs';
import { weaponScaleFor, weaponBoxFromExtents, weaponGapPx } from './combat-reach.mjs';

// Real release, projectile, damage, and source-frame phases in the production match loop.
// Prescribe target positions to isolate contact at the *current* box from pursuit.
function trace(v, x, z, trajectory, kind='marine') {
  const s=createSim({version:v,bots:[],seed:17}), px=weaponScaleFor(v);
  for(const seat of Object.values(s.seats)){seat.fixedTowers=[];seat.tower=null;}
  const unit=(id,type,seat,dx,dz)=>({id,kind:type,seat,team:s.seats[seat].team,lat:0,
    dx,dz,x:0,z:0,cd:id===1?0:9999,...unitStats(type,v),hp:5000});
  const d=Math.hypot(x,z);
  const shooter=unit(1,'warbringer','N',x/d,z/d),target=unit(2,kind,'S',-x/d,-z/d);
  shooter.scarabs=10;s.units=[shooter,target];s.serial=2;
  let release, id, firstMove=null, arm=null, damage=null, impact=null, fizzle=null, p0, gap=null, lastF;
  for(let tick=0;tick<100;tick++){
    const f=framesAt(s.tick+1), delta=f-release;
    const [tx,tz]=trajectory&&release!==undefined?trajectory(delta):[x,z];
    shooter.x=0;shooter.z=0;target.x=tx*px;target.z=tz*px;
    const events=step(s);
    const fire=events.find(e=>e.type==='launch'&&e.from===1);
    if(release===undefined&&fire){id=fire.shot;release=f;}
    if(release===undefined)continue;
    const sc=s.shots.find(q=>q.id===id), age=f-release;
    if(sc&&age===0&&!p0){
      p0=[sc.x,sc.z];
      const bounds={marine:[8,9,8,10],dragoon:[15,15,16,16]}[kind];
      gap=weaponGapPx(weaponBoxFromExtents([2,2,2,2],sc.x,sc.z,v),weaponBoxFromExtents(bounds,tx*px,tz*px,v));
      assert.equal(sc.moveFrom,release+4);
      assert.equal(sc.contactFrom,v===modern?release+2:undefined);
    }
    if(sc&&p0&&Math.hypot(sc.x-p0[0],sc.z-p0[1])>1e-8)firstMove??=age;
    if(sc?.detonate!==undefined)arm??=sc.detonate-5-release;
    if(target.hp<5000)damage??=age;
    if(events.some(e=>e.shot===id&&e.type==='impact'))impact??=age;
    if(events.some(e=>e.shot===id&&e.type==='fizzle'))fizzle??=age;
    lastF=age;
    if(impact!==null||fizzle!==null)break;
  }
  assert.notEqual(release,undefined);return {gap,arm,damage,impact,firstMove,fizzle,age:lastF,loss:5000-target.hp};
}
assert.equal(modern,69);
const rows=[];
for(const [x,z,kind,now] of [
  [30,0,'marine',2],[-30,0,'marine',2],[0,30,'marine',2],[0,-30,'marine',2],
  [24,24,'marine',2],[41,0,'marine',2],
  [46,0,'marine',2],[47,0,'marine',4],[-46,0,'marine',2],[-47,0,'marine',4],
  [0,47,'marine',2],[0,48,'marine',4],[0,-48,'marine',2],[0,-49,'marine',4],
  [168,0,'marine',11],[-168,0,'marine',11],
  [53,0,'dragoon',2],[54,0,'dragoon',4],[-54,0,'dragoon',2],[-55,0,'dragoon',4],
]){
  const before=trace(68,x,z,null,kind),after=trace(modern,x,z,null,kind);
  rows.push({x,z,kind,...after,oldArm:before.arm,oldDamage:before.damage});
  assert.equal(after.arm,now,JSON.stringify(rows.at(-1)));assert.equal(after.damage,now+5);
  assert.equal(after.impact,after.damage);assert.equal(after.loss,300);assert.equal(after.fizzle,null);
  if(now===2){assert(after.gap<=10);assert.equal(after.firstMove,null);assert.equal(before.arm,4);assert.equal(before.damage,9);}
  else {assert(after.gap>10);assert.equal(after.firstMove,4);assert.deepEqual(after,before);}
}
// Changes before +2 must use the live box, not the range recorded at release.
// Crossing in at +3 arms while still stationary. A brief +1-only approach cannot arm.
for(const [label,start,path,want] of [
  ['enters+3',47,t=>[t>=3?46:47,0],3],
  ['leaves-before+2',46,t=>[t>=2?47:46,0],4],
  ['only-close+1',47,t=>[t===1?46:47,0],4],
]){
  const a=trace(modern,start,0,path),b=trace(68,start,0,path);
  assert.equal(a.arm,want,label);assert.equal(a.damage,want+5,label);
  assert.equal(a.impact,a.damage);assert.equal(b.arm,4);assert.equal(b.damage,9);
  if(want===3)assert.equal(a.firstMove,null);else assert.equal(a.firstMove,4);
  rows.push({label,...a,oldArm:b.arm,oldDamage:b.damage});
}
if(process.argv.includes('--trace'))console.table(rows);
console.log('v6-67 Scarab contact: '+rows.length+' paired full-loop fixtures passed (format 68 vs 69).');

// Synthetic exact contact with a narrow structure on the segment. The new
// stationary probe must neither let the shot arm through it nor move any state.
const {stationaryScarabFuse}=await import('./scarab-contact.mjs');
const px=weaponScaleFor(modern),f=12,clip=(x,z)=>[x,z],box={l:12,r:28,t:-9,b:10},t={x:20*px,z:0};
const p={x:0,z:0,moveFrom:14,contactFrom:12,expires:100,scarabGoal:[9*px,0],scarabRoute:{key:'sentinel',path:[[1,2]]}};
const save=JSON.stringify(p);
assert.equal(stationaryScarabFuse(p,t,box,f,clip,modern,[],null,null),17);
assert.equal(stationaryScarabFuse(p,t,box,f,clip,modern,[{id:'block',l:4*px,r:7*px,t:-2*px,b:2*px}],null,null),undefined);
assert.equal(JSON.stringify(p),save,'stationary probe never mutates shot or cached path');
for(const changes of [{expires:f},{detonate:100},{lost:true},{contactFrom:undefined}]){
  assert.equal(stationaryScarabFuse({...p,...changes},t,box,f,clip,modern,[],null,null),undefined);
}
