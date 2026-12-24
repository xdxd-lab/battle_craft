import assert from 'node:assert/strict';
import * as S from './sim.mjs';
import { buyTower, towerSpec, hitTower } from './defense-tower.mjs';
const v=74, kinds=['photon','spore','sunken'], ids=['N','W','S','E'];
let tested=0;
for(const who of ids)for(const a of kinds)for(const b of kinds.filter(k=>k!==a))for(const health of ['full','hull','shield','destroy']){
 const st=S.createSim({version:v,seed:17,bots:[]}), seat=st.seats[who],fixed=structuredClone(seat.fixedTowers), other=ids.find(k=>k!==who), ev=[];
 const buy=(k,player=seat)=>buyTower(st,player,S.dimFor(v),(...a)=>ev.push(a),k);
 seat.gold=499;assert.equal(buy(a),false);assert.deepEqual(seat.usedTowerKinds,[]);
 seat.gold=500;assert.equal(buy(a),true);assert.equal(seat.gold,0);assert.deepEqual(seat.usedTowerKinds,[a]);assert.equal(ev.length,1);
 const old=seat.tower;const spec=towerSpec(v,a);
 assert.equal(old.hp,spec.hp);
 if(health==='hull')old.hp-=25;
 if(health==='shield'&&old.sh)old.sh-=25;
 if(health==='destroy')hitTower(st,who,1e9,'N',1,(...a)=>ev.push(a),old.id);
 const n=ev.length,x=structuredClone(old);seat.gold=1500;
 assert.equal(buy(a),false);assert.deepEqual(old,x);assert.equal(ev.length,n);assert.equal(seat.gold,1500);
 assert.equal(buy(b),true);assert.equal(seat.tower.id,old.id+1);assert.equal(seat.tower.kind,b);assert.equal(seat.gold,1000);
 assert.equal(buy(a),false);assert.equal(seat.tower.kind,b);assert.equal(seat.gold,1000);
 const c=kinds.find(x=>x!==a&&x!==b);assert.equal(buy(c),true);assert.deepEqual(seat.usedTowerKinds,[a,b,c]);
 for(const k of kinds)assert.equal(buy(k),false);
 assert.equal(seat.gold,500);assert.equal(seat.spent,1500);assert.deepEqual(seat.fixedTowers,fixed);
 const ally=st.seats[other];ally.gold=500;assert.equal(buy(a,ally),true);assert.deepEqual(ally.usedTowerKinds,[a]);
 tested++;
}
for(const f of [18,67,69,70,71,72,73,74]){
 const st=S.createSim({seed:17,bots:[],version:f}), seat=st.seats.N;seat.gold=1800;
 const events=S.step(st,[{seat:'N',type:'tower',kind:'photon'},{seat:'N',type:'tower',kind:'photon'},{seat:'N',type:'tower',kind:'spore'}]);
 assert.equal(events.filter(x=>x.type==='tower-build').length,f<74?3:2);
 assert.equal(Object.hasOwn(seat,'usedTowerKinds'),f>=74);assert.equal(seat.spent,f<74?1500:1000);
}
console.log('PASS',tested,'four-seat/sequence/HP controls; 8 format / same-tick duplicate controls');
