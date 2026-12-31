import assert from 'node:assert/strict';
import {createSim,dimFor,step,padsFor,padWorld,RULES,replay,TOWER_ESCAPE_VERSION as current} from './sim.mjs';
import {buyTower,towerPosition,TOWER_VARIANTS,fixedGroundBuildings} from './defense-tower.mjs';
import {movementExtents,createGroundOccupancy,groundOverlap,createGroundTerrain} from './ground-occupancy.mjs';
import {SPEED_WEB_PX as px} from './motion.mjs';
import {SEATS,seatById} from '../dev05-layout/layout.mjs';
import {verifyRecord} from './verify-record.mjs';

assert.equal(current,78);
const kinds=['photon','spore','sunken'];
const shape=kind=>TOWER_VARIANTS[kind].extents.map(n=>(n+.5)*px);
function area(u,t,dim) {
  const [l,a,r,b]=movementExtents(u.kind,dim), [L,A,R,B]=shape(t.kind);
  return Math.max(0,Math.min(u.x+r,t.x+R)-Math.max(u.x-l,t.x-L))*
    Math.max(0,Math.min(u.z+b,t.z+B)-Math.max(u.z-a,t.z-A));
}
function run(version,id,kind,mode,owner,mover='marine'){
  const s=createSim({version,bots:[],seed:30313}), dim=dimFor(version);
  const label=[version,id,kind,mode,owner,mover].join('/');
  const seat=s.seats[id], buyer=s.seats[owner], [x,z]=towerPosition(id,dim);
  const [dx,dz]=seatById(id).dir;
  const ticket=padsFor(version).findIndex(p=>p.kind===mover);
  buyer.gold=5000; [buyer.commander.x,buyer.commander.z]=padWorld(owner,ticket,dim);
  buyer.shopChoice=ticket;
  for(let i=0;i<200&&!s.units.length;i++)step(s);
  buyer.shopChoice=-1;
  const size=mode==='trio'?3:mode==='pair'?2:1;
  s.units=s.units.slice(0,size);
  assert.equal(s.units.length,size,label);
  const pay=k=>{
    seat.gold=500;
    assert(buyTower(s,seat,dim,()=>{},k),label);
    assert.equal(seat.gold,0);
    return seat.tower;
  };
  if(mode==='wreck')pay(kind==='spore'?'sunken':'spore').hp=0;
  if(mode==='larger')pay('photon');
  const terrain=createGroundTerrain(dim,RULES);
  for(const [i,u] of s.units.entries()){
    u.lat=0; u.foe=0; delete u.motion;
    const lateral=mode==='corner'?-30:mode==='trio'?(i-1)*21:mode==='pair'?(i?11:-11):0;
    const offset=mode==='corner'?-30:mode==='larger'?(dx?31:29):mode==='center'?0:10;
    u.x=x+(dx*offset-dz*lateral)*px; u.z=z+(dz*offset+dx*lateral)*px;
    assert(terrain.fits(u.kind,u.x,u.z),label);
    if(mode==='larger')assert.equal(area(u,seat.tower,dim),0,label);
    // Isolate movement from ordinary combat casualties without suppressing targeting.
    if(buyer.team!==seat.team){
      u.hp=100000; u.target=id;
      u.dx=-dx; u.dz=-dz;
    }
  }
  if(mode==='residual'){buyer.alive=false;buyer.hp=0;}
  const before=structuredClone(s.units), tower=pay(kind);
  assert.deepEqual(s.units,before,label);
  const movers=s.units.slice(), overlaps=movers.map(u=>area(u,tower,dim));
  assert(overlaps.every(a=>a>1e-9),label);
  const legacy=version<current;
  let aimed=false;
  for(let i=0;i<(legacy?300:100);i++){
    step(s);
    assert(tower.hp>0,label);
    for(const [j,u] of movers.entries()){
      assert(s.units.includes(u),label);
      const next=area(u,tower,dim);
      if(mode==='corner'){
        // W: the core blocks +X, the fixed cannon blocks +Z. First
        // clear the cannon's edge (x=27), then leave by the +Z face.
        assert(u.x>=x+27*px-1e-9&&u.x<=x+30*px+1e-9,label);
        assert(u.z>=z+30*px-1e-9,label);
        if(u.z>z+30*px+1e-9)assert(Math.abs(u.x-x-27*px)<1e-9,label);
      }else assert(next<=overlaps[j]+1e-9,label+' overlap increased');
      overlaps[j]=next;
      if(legacy)assert.deepEqual([u.x,u.z],[before[j].x,before[j].z],label);
      if(u.fight?.target==='tower:'+id+':'+tower.id)aimed=true;
      for(let k=0;k<j;k++)assert(!groundOverlap(u,movers[k],dim),label);
    }
    if(!legacy&&overlaps.every(a=>a<1e-9))break;
  }
  if(legacy)return;
  if(buyer.team!==seat.team&&mode==='empty')assert(aimed,label+' no attack windup');
  assert(overlaps.every(a=>a<1e-9),label+' trapped');
  if(mode==='residual'){
    const u=movers[0], end=[u.x,u.z];
    for(let i=0;i<10;i++)step(s);
    assert.deepEqual([u.x,u.z],end,label);
    assert.equal(u.foe,0,label);
  }
  // Aim straight back at the centre, with a segment long enough to cross the tower.
  const grid=createGroundOccupancy(movers,dim,RULES,fixedGroundBuildings(s,dim,{includePurchased:true,escapePurchased:true}));
  for(const u of movers){
    assert.equal(grid.towerExit(u.id),null,label);
    const q=grid.resolve([{id:u.id,dx:2*(x-u.x),dz:2*(z-u.z),allowSidestep:false}]).get(u.id);
    assert(q.blocked,label); assert(area({...u,...q},tower,dim)<1e-9,label);
  }
}
let count=0;
for(const {id,team} of SEATS){
  const ally=SEATS.find(s=>s.id!==id&&s.team===team).id, enemy=SEATS.find(s=>s.team!==team).id;
  for(const kind of kinds){
    for(const owner of [id,ally,enemy]){
      for(const mode of ['empty','wreck','center',...(kind==='photon'?[]:['larger'])]){
        run(current,id,kind,mode,owner);count++;
      }
    }
    if(id==='W'){run(current,id,kind,'corner',id,'dragoon');count++;}
    run(current,id,kind,'pair',id);count++;
    run(current,id,kind,'trio',id);count++;
    run(current,id,kind,'residual',ally);count++;
    // A wreck is neither an obstacle nor an escape trigger.
    const s=createSim({version:current,bots:[]}), seat=s.seats[id], dim=dimFor(current);
    seat.gold=500;assert(buyTower(s,seat,dim,()=>{},kind));
    const {x,z}=seat.tower;
    seat.tower.hp=0;
    const grid=createGroundOccupancy([{id:1,x,z,kind:'marine'}],dim,RULES,
      fixedGroundBuildings(s,dim,{includePurchased:true,escapePurchased:true}));
    assert.equal(grid.towerExit(1),null);
    assert.equal(grid.resolve([{id:1,dx:px,dz:0}]).get(1).dx,px);count++;
    run(current,id,kind,'empty',id,'dragoon');count++;
  }
  for(let v=71;v<=77;v++)for(const mover of ['marine','dragoon']){
    run(v,id,'spore','empty',id,mover);count++;
  }
}
// Block both nearer faces while the body is completely under the tower.
const dim=dimFor(current), covered={id:1,x:-px,z:-2*px,kind:'marine'};
const walls=[{...covered,id:2,x:-18*px},{...covered,id:3,z:-22*px}];
const tower={id:'paid',x:0,z:0,kind:'spore',shape:shape('spore'),escape:true};
const grid=createGroundOccupancy([covered,...walls],dim,RULES,[tower]);
const escape=grid.towerExit(1);
const out=grid.resolve([{id:1,dx:px,dz:0,escape}]).get(1);
assert(out.dx>0||out.dz>0);
assert(area({...covered,...out},tower,dim)<=area(covered,tower,dim)+1e-9);

// In rotation order, the first mover can seal or reopen the last route
// before the covered marine chooses its heading.
for(const opening of [false,true]){
  const trapped={id:2,kind:'marine',x:29*px,z:29*px};
  const gate={...trapped,id:1,x:(opening?47:51)*px};
  const wall={...trapped,id:3,z:50*px};
  const batch=createGroundOccupancy([gate,trapped,wall],dim,RULES,[tower]);
  assert.equal(!!batch.towerExit(2),!opening);
  let available;
  batch.resolve([
    {id:1,dx:(opening?4:-4)*px,dz:0,allowSidestep:false},
    {id:2,dx:0,dz:0,prepareEscape(route){available=!!route;}},
  ]);
  assert.equal(available,opening);
  count++;
}

// Two stationary allies close the +X and +Z exits. Keep the enemy at a
// fixed range so its own escape cannot change the attacker's firing angle.
function blockedFire(version,kind,gap){
  const s=createSim({version,bots:[],seed:30313}), dim=dimFor(version);
  const north=s.seats.N, [x,z]=towerPosition('N',dim);
  const ally=SEATS.find(a=>a.id!=='N'&&a.team===north.team).id;
  const enemy=SEATS.find(a=>a.team!==north.team).id;
  function spawn(id,kind){
    const seat=s.seats[id], n=s.units.length;
    const ticket=padsFor(version).findIndex(p=>p.kind===kind);
    assert(ticket>=0);
    seat.gold=50000;
    [seat.commander.x,seat.commander.z]=padWorld(id,ticket,dim);
    seat.shopChoice=ticket;
    for(let i=0;i<400&&s.units.length===n;i++)step(s);
    seat.shopChoice=-1;
    assert(s.units[n]);
    s.units.length=n+1;
    return s.units[n];
  }
  const me=spawn('N',kind), right=spawn(ally,'marine'), below=spawn(ally,'marine');
  const target=spawn(enemy,'ultralisk');
  const place=(u,dx,dz)=>{
    u.x=x+18*px+dx; u.z=z+18*px+dz;
    delete u.motion; delete u.fight; delete u.residualGoal;
    u.cd=u.lat=u.foe=0; u.hp=1e9;
  };
  const m=movementExtents(kind,dim), b=movementExtents('marine',dim);
  place(me,0,0);
  place(right,m[2]+b[0]+gap*px,0);
  place(below,0,m[3]+b[1]+gap*px);
  const close=['firebat','zealot','ultralisk'].includes(kind);
  place(target,close ? -m[0]-movementExtents(target.kind,dim)[2]-.5*px : -118*px,0);
  s.seats[ally].alive=false; s.seats[ally].hp=0;
  north.gold=500;
  assert(buyTower(s,north,dim,()=>{},'spore'));
  assert(area(me,north.tower,dim)>0);
  const fixed=[me,right,below], starts=fixed.map(u=>[u.x,u.z]);
  const at=[target.x,target.z], shots=[];
  let last=-1;
  for(let i=0;i<300;i++){
    step(s);
    [target.x,target.z]=at;
    assert.deepEqual(fixed.map(u=>[u.x,u.z]),starts,kind+' moved');
    const fired=me.fight?.fired;
    if(fired>=0&&fired!==last){shots.push(i);last=fired;}
  }
  assert(shots.length>0,kind+' never attacked');
  return shots;
}
for(const kind of ['marine','zealot','goliath','firebat','ultralisk','dragoon']){
  for(const gap of [.3,2.5]){
    assert.deepEqual(blockedFire(current,kind,gap),blockedFire(77,kind,gap),kind+' gap '+gap);
    count++;
  }
}

const record={version:current,seed:30313,bots:[],ticks:900,commands:[
  {tick:600,seat:'N',type:'tower',kind:'photon'},{tick:601,seat:'N',type:'shop',index:0}
]};
const played=replay(record);
assert(played.log.some(e=>e.type==='tower-build'));
record.digest=played.final;
const result=verifyRecord(JSON.stringify(record));
assert(result.ok);assert.equal(result.actual,record.digest);
console.log(count+' tower escape scenarios passed, F78 record verified',record.digest);
