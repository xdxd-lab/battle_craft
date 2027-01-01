import fs from 'node:fs';import zlib from 'node:zlib';import v8 from 'node:v8';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';import path from 'node:path';
const S=await import(pathToFileURL(path.resolve('phase4/scratchbox/dev02-four-seats/sim.mjs')));
const cases=['F79_seed193_natural_26146_live1500','v678_mixedLegal1200','v678_legal900','v678_natural97late25000'];const rows=[];
for(const f of cases) {
 let st=v8.deserialize(zlib.gunzipSync(fs.readFileSync('fixtures/'+f+'.v8.gz'))),timesteps=0,events=0,peakPending=0,maxPendingBySeat={},checks=0;
 const c=/legal/i.test(f)?Object.values(st.seats).filter(q=>Number.isInteger(q.shopChoice)&&q.shopChoice>=0).map(q=>({seat:q.id,type:'shop',index:q.shopChoice})):[];
 const snap=()=>Object.fromEntries(Object.values(st.seats).map(q=>[q.id,{paid:q.paidUnits,deployed:q.deployed,pending:q.pendingDeployment,forfeit:q.forfeitedDeployment}]));
 const check=()=>{
  const ids=new Set(), pending={};for(const u of st.units){assert(!ids.has(u.id),f+': duplicate active '+u.id+' tick '+st.tick);ids.add(u.id);}
  for(const w of st.paidDeployments){for(const u of w.units){assert(!ids.has(u.id),f+': active or pending duplicate '+u.id+' tick '+st.tick);ids.add(u.id);assert.equal(u.seat,w.seat);pending[w.seat]=(pending[w.seat]||0)+1;}}
  let total=0;for(const q of Object.values(st.seats)){
    assert.equal(q.paidUnits,q.deployed+q.pendingDeployment+q.forfeitedDeployment,f+' ledger '+q.id+' tick '+st.tick);
    assert.equal(q.pendingDeployment,pending[q.id]||0,f+' pending '+q.id+' tick '+st.tick);
    maxPendingBySeat[q.id]=Math.max(maxPendingBySeat[q.id]||0,q.pendingDeployment);total+=q.pendingDeployment;checks++;
  }peakPending=Math.max(peakPending,total);
 };
 const startTick=st.tick,initial=snap(),initialUnits=st.units.length;check();
 for(let i=0;i<120&&st.mode==='play';i++){events+=S.step(st,i===0?c:[]).length;check();timesteps++}
 const r={fixture:f,startTick,endTick:st.tick,timesteps,initialUnits,finalUnits:st.units.length,start:initial,end:snap(),peakPending,maxPendingBySeat,seatLedgerChecks:checks,failed:0,events,finalDigest:S.digest(st)};rows.push(r);console.log(JSON.stringify(r));
}
fs.writeFileSync('phaseQ/receipts/paid-fairness.json',JSON.stringify({node:process.version,engine:'phase4/scratchbox',checks:'Initial + each step: per-seat conservation, seat pending = wave member count, global uniqueness among active and pending',rows},null,2));
