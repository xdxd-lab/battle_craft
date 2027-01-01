import fs from'node:fs';import assert from'node:assert/strict';import v8 from'node:v8';import {gunzipSync}from'node:zlib';import {createHash}from'node:crypto';import * as A from'../current/dev02-four-seats/sim.mjs';import * as W from'./W-source/dev02-four-seats/sim.mjs';import{KINDS}from'../current/dev02-four-seats/roster.mjs';
const root='w_holdout/',p=root+'receipts/',cfg=JSON.parse(fs.readFileSync(p+'selected.json'));const h=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const live=s=>{let A=0,B=0,n=0;for(const u of s.units){A+=+(u.team==='A');B+=+(u.team==='B');n+=!KINDS[u.kind].air;}return{total:s.units.length,A,B,ground:n,air:s.units.length-n};};
const seats=s=>Object.fromEntries(Object.entries(s.seats).map(([i,t])=>[i,{paid:t.paidUnits,deployed:t.deployed,forfeit:t.forfeitedDeployment,pending:t.pendingDeployment,gold:t.gold,spent:t.spent,buys:t.buys,lost:t.lost}]));
function ledger(s,prev,events){
 let ids=new Set(),q={},e=Object.fromEntries(A.SEAT_IDS.map(t=>[t,{bought:0,arrived:0,forfeit:0,cost:0,buys:0}]));
 for(const u of s.units){assert(!ids.has(u.id),'duplicate active ID');ids.add(u.id);}
 for(const wave of s.paidDeployments){assert(s.seats[wave.seat].alive,'fallen pending');for(const u of wave.units){assert(!ids.has(u.id),'duplicate active or pending ID');ids.add(u.id);q[u.seat]=(q[u.seat]||0)+1;assert.equal(u.seat,wave.seat);}}
 for(const x of events){
  if(x.type==='buy'){const t=e[x.seat];t.buys++;t.bought+=x.count;t.arrived+=x.arrived;assert.equal(x.units.length,x.count);assert.equal(new Set(x.units).size,x.count);assert.equal(x.arrivedUnits.length,x.arrived);assert.equal(x.arrived+x.pending,x.count);t.cost+=x.cost}
  if(x.type==='deploy'){const t=e[x.seat];t.arrived+=x.count;assert.equal(x.units.length,x.count);assert.equal(new Set(x.units).size,x.count);}
  if(x.type==='deployment-forfeit'){e[x.seat].forfeit+=x.count;assert.equal(x.reason,'defeat');}
 }
 for(const [i,t] of Object.entries(s.seats)){assert.equal(t.paidUnits,t.deployed+t.pendingDeployment+t.forfeitedDeployment,'paid conservation '+i);assert.equal(t.pendingDeployment,q[i]||0,'pending');if(prev){const o=prev[i],x=e[i];assert.equal(t.paidUnits-o.paid,x.bought);assert.equal(t.buys-o.buys,x.buys);assert.equal(t.deployed-o.deployed,x.arrived);assert.equal(t.forfeitedDeployment-o.forfeit,x.forfeit);assert(t.spent-o.spent>=x.cost,'spending covers paid wave cost');}}
}
for(const c of cfg.chosen.filter(x=>!process.argv[2]||x.name===process.argv[2])){
 const compressed=fs.readFileSync(c.file);assert.equal(createHash('sha256').update(compressed).digest('hex'),c.gzipSHA);
 const s=v8.deserialize(gunzipSync(compressed)),b=structuredClone(s);assert.deepStrictEqual(s,b);assert.equal(h(s),c.stateSHA);
 const rows=[],startRoster=live(s),startLedger=seats(s);let events=0,transient=0,step=0,peak=s.units.length;
 ledger(s,null,[]);ledger(b,null,[]);
 while(step<300&&s.mode==='play'){
  const oa=seats(s),ob=seats(b),ea=A.step(s,[]),eb=W.step(b,[]);assert.deepStrictEqual(s,b);assert.deepStrictEqual(ea,eb);
  const sh=h(s),eh=h(ea);assert.equal(JSON.stringify(s),JSON.stringify(b));assert.equal(JSON.stringify(ea),JSON.stringify(eb));
  ledger(s,oa,ea);ledger(b,ob,eb);events+=ea.length;transient+=ea.filter(e=>e.transient).length;step++;peak=Math.max(peak,s.units.length);
  rows.push({tick:s.tick,stateSHA:sh,eventSHA:eh,events:ea.length,live:live(s),seatLedger:seats(s)});
 }
 const res={sameEngine:'Node '+process.version,stateAndAllEvents:'exact including key order and numeric/signed zero',name:c.name,scope:c.scope,seed:s.seed,start:c.tick,end:s.tick,steps:step,orderedEvents:events,transient,initialRoster:startRoster,finalRoster:live(s),peakPopulation:peak,paidChecks:(step+1)*8,startLedger,endLedger:seats(s),initialSHA:c.stateSHA,finalSHA:h(s),digest:A.digest(s),mode:s.mode,winner:s.winner,rows};
 fs.writeFileSync(p+'strict-'+c.name+'.json',JSON.stringify(res)+'\n');console.log(c.name,step,events,'paidChecks',res.paidChecks,A.digest(s),JSON.stringify(res.finalRoster));
}
