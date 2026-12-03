import assert from 'node:assert/strict';
import * as S from './sim.mjs';
import {PYLON_CORE} from './roster.mjs';
const V=S.PYLON_CORE_FROM;
assert.equal(V,30);
assert.deepEqual(PYLON_CORE,{hp:9999,shield:9999,plate:100,armor:'heavy'});
assert.equal(S.padsFor(V),S.padsFor(29));
assert.equal(S.economyFor(V),S.economyFor(29));
const state=(v=V)=>S.createSim({version:v,bots:[]});
const shoot=(s,id,kind='marine')=>s.shots.push({id:++s.shotSerial,kind,seat:id==='N'||id==='W'?'S':'N',core:id,from:100+id.charCodeAt(0),target:null,hop:0,effect:'queued-test-impact',due:0,x:0,z:0});
const latest=state(), historic=state(29);
for(const c of Object.values(latest.seats)){assert.equal(c.hp,9999);assert.equal(c.sh,9999);}
for(const c of Object.values(historic.seats)){assert.equal(c.hp,2700);assert(!('sh'in c));}
const c=latest.seats.S;
shoot(latest,'S');
S.step(latest);
assert.equal(c.hp,9999);assert.equal(c.sh,9993);
for(let i=0;i<34;i++)S.step(latest);
assert(c.sh>9993&&c.sh<9999);assert.equal(c.hp,9999);
c.sh=0;shoot(latest,'S');S.step(latest);assert.equal(c.hp,9998.5);
c.sh=3;shoot(latest,'S');S.step(latest);assert.equal(c.sh,0);assert.equal(c.hp,9998.5);
latest.tick=historic.tick=S.RULES.overtimeAt-1;
const fresh=latest.seats.N;
const newEvents=[],oldEvents=[];
for(let i=0;i<180;i++){newEvents.push(...S.step(latest));oldEvents.push(...S.step(historic));}
assert.equal(fresh.hp,9999);assert(!newEvents.some(e=>e.type==='overtime'));
assert.equal(historic.seats.N.hp,2684);assert(oldEvents.some(e=>e.type==='overtime'));
const draw=state();
for(const [id,core] of Object.entries(draw.seats)){core.hp=.5;core.sh=0;shoot(draw,id);}
S.step(draw);
assert.equal(draw.mode,'end');assert.equal(draw.winner,'draw');assert(Object.values(draw.seats).every(c=>!c.alive));
console.log('Four shielded Pylons, recovery, plate, overflow, simultaneous defeat, no overload; v29 overload remains intact.');
