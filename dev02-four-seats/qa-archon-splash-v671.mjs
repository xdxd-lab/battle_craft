import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createSim,dimFor,step} from './sim.mjs';
import {unitStats,framesAt} from './roster.mjs';
import {weaponScaleFor} from './combat-reach.mjs';
import {towerSpec} from './defense-tower.mjs';
import {corePos} from '../dev05-layout/layout.mjs';
import {ARCHON_STRUCTURE_SPLASH_VERSION as V} from './combat.mjs';

const nativeCSV=process.argv[2]??new URL('../research/archon-v671/native.csv',import.meta.url);
const [header,...rows]=readFileSync(nativeCSV,'utf8').trim().split(/\r?\n/).map(s=>s.split(','));
const native=rows.map(row=>Object.fromEntries(row.map((s,i)=>[header[i],i?Number(s):s])));
const keys={76:'archon',20:'marine',21:'wraith',162:'photon',146:'sunken'};
function setup(version=V,seed=17){
  const state=createSim({version,seed,bots:[]}),px=weaponScaleFor(version);
  state.units=[];state.shots=[];state.serial=0;
  for(const seat of Object.values(state.seats)){seat.fixedTowers=[];seat.tower=null;}
  function place(id,seat,x,z=0){
    const k=keys[id],s=state.seats[seat];
    if(id===162||id===146){
      const d=towerSpec(version,k);return s.tower={kind:k,id:1,x:x*px,z:z*px,hp:d.hp,sh:d.shield,next:1e6,due:1e6};
    }
    const u={...unitStats(k,version),id:++state.serial,kind:k,seat,team:s.team,x:x*px,z:z*px,
      cd:99999,dx:1,dz:0,target:null,lat:0,foe:0,motion:{heading:0,direction:0,speed:0,phase:0}};
    state.units.push(u);return u;
  }
  const launch=(x,z,mark={},seat='S')=>state.shots.push({id:++state.shotSerial,kind:'archon',from:998,seat,team:state.seats[seat].team,target:0,core:null,hop:0,
    effect:'effect',x:x*px,z:z*px,due:framesAt(state.tick+1),launchTick:state.tick,...mark});
  return {state,px,place,launch};
}
function sourcePointTest(r,useRelease,version){
  const {state,px,place,launch}=setup(version,r.seed);state.tick=3;
  const p=place(r.primary_id,'N',0), sideSeat=({0:'S',1:'E',2:'N'})[r.side_owner];
  const att=place(76,'S',-80,r.initial_shooter_y);
  const tower=r.primary_id===162;let x=r.shot_x,z=r.shot_y;
  if(useRelease){
    att.cd=0;att.target='N';let h;
    for(let n=0;n<32&&!h;n++){p.x=0;p.z=0;const fire=step(state).find(e=>e.type==='launch'&&e.from===att.id);h=fire&&state.shots.find(s=>s.id===fire.shot);}
    assert(h&&(tower?h.tower:h.target===p.id),'natural release needs the specified primary');
    x=h.x/px;z=h.z/px;
    if(version===V)assert.deepEqual([x,z],[r.shot_x,r.shot_y],r.case+' release center');
  }else launch(x,z,tower?{core:'N',tower:true,towerId:p.id}:{target:p.id});
  // Anchored geometry isolates the blast, not path choice.
  const b=place(r.side_id,sideSeat,r.d_x,r.side_dy);
  for(let n=0;n<10;n++){
    p.x=p.z=0;b.x=r.d_x*px;b.z=r.side_dy*px;
    const last=[p.hp,p.sh,b.hp,b.sh], ev=step(state);
    if(ev.some(e=>e.type==='impact'&&e.kind==='archon'))return last.map((s,i)=>s-[p.hp,p.sh,b.hp,b.sh][i]);
  }
  assert.fail(r.case+': no Archon impact');
}
let n=0;
for(const r of native){
  assert.equal(r.miss,0);
  for(const natural of r.rig?[false,true]:[false]){
    const result=sourcePointTest(r,natural,V);
    assert.deepEqual(result,[r.primary_HP,r.primary_sh,r.side_HP,r.side_sh],r.case+' / '+r.seed);n++;
  }
}
assert.equal(n,90);
// Verify that loading historical F71 retains the earlier two direct-only branches.
for(const name of ['pg-order','gp-order']){
  const r=native.find(r=>r.case===name);
  assert.deepEqual(sourcePointTest(r,true,V-1),[r.primary_HP,r.primary_sh,0,0]);
}

for(const attacker of ['S','W','N','E'])for(const asPrimary of [false,true]){
  const {state,px,place,launch}=setup();
  const core=state.seats.N, [wx,wz]=corePos('N',dimFor(V));
  const x=Math.floor(wx/px+1e-10),z=Math.floor(wz/px+1e-10);
  const mobile=place(20,'N',x+33,z),before=[core.sh,mobile.hp];
  // Pylon is inside the full ring, bystander Marine at gap11 inside half.
  const mark=asPrimary?{core:'N'}:{target:mobile.id};launch(x+14,z,mark,attacker);
  step(state);
  const own=attacker==='N';
  assert.deepEqual([before[0]-core.sh,before[1]-mobile.hp],own?[0,0]:[125,62.5],attacker+' pylon direct/collateral');
}
// With two committed shockwaves at the same place and same time, both eligible
// buildings are hit, but a dead unit/structure cannot die a second time.
{
  const {state,place,launch}=setup();
  const direct=place(20,'N',0), another=place(20,'E',3), tower=place(162,'N',20);
  direct.hp=another.hp=1;tower.hp=1;tower.sh=0;
  launch(0,0,{target:direct.id});launch(0,0,{target:direct.id});
  const ev=step(state);assert.equal(ev.filter(e=>e.type==='death').length,2);
  assert.equal(ev.filter(e=>e.type==='tower-fall').length,1);assert.equal(state.seats.S.kills,1);
  assert.equal(ev.filter(e=>e.type==='impact'&&e.kind==='archon').length,1);
  assert.equal(ev.filter(e=>e.type==='fizzle'&&e.kind==='archon').length,1);
}
// A shot already released onto a wreck resolves in the old area, not at a
// replacement's new position. A friendly convert and an invincible are spared.
{
  const {state,place,launch}=setup();const repl=place(162,'N',250);repl.id=777;
  const b=place(20,'N',0), immune=place(20,'N',1), claimed=place(20,'E',-1);
  immune.invincible=true;claimed.controlledAt=1;
  const before=[b.hp,immune.hp,claimed.hp,repl.sh];launch(0,0,{core:'N',tower:true,towerId:1});
  const ev=step(state);assert.deepEqual([b.hp,immune.hp,claimed.hp,repl.sh],before.map((v,i)=>i===0?v-125:v));
  assert.equal(ev.filter(e=>e.type==='impact').length,1);
}
console.log('Archon F'+V+': '+n+' native-driven primary/side damage and shield comparisons, legacy F71, eight Pylon cases, simultaneous casualties, replacement, allegiance and invincibility controls passed.');
