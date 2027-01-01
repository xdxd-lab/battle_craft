import fs from 'node:fs';import z from 'node:zlib';import v8 from 'node:v8';import {createHash}from'node:crypto';import assert from'node:assert/strict';import * as S from './shadow/dev02-four-seats/sim.mjs';
const f={'325':'holdout-seed20270101','929':'v678_legal900','1201':'v678_mixedLegal1200','1500':'F79_seed193_natural_26146_live1500','1169':'v678_natural97late25000'};
const h=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
for(const label of (process.argv.slice(2).length?process.argv.slice(2):Object.keys(f))){
 const oracle=JSON.parse(fs.readFileSync('phaseQ/receipts/oracle-'+label+'.json'));const state=v8.deserialize(z.gunzipSync(fs.readFileSync('fixtures/'+f[label]+'.v8.gz')));assert.equal(h(state),oracle.initial.state);
 const init=()=>({tests:0,hits:0,confirmed:0,cells:0,shapes:0,stores:0,declines:0});const counter={calls:0,baselineCells:0,baselineShapes:0,arms:[init(),init()]};globalThis.W_SHADOW=counter;
 const stepStats=[];let eventCount=0;for(let i=0;i<120;i++){
   const events=S.step(state,i===0?oracle.commands:[]);assert.deepStrictEqual([h(state),h(events),events.length],oracle.rows[i]);eventCount+=events.length;
   stepStats.push(structuredClone(counter));
 }
 for(const x of counter.arms)assert.equal(x.hits,x.confirmed);const res={label,fixture:f[label],steps:120,events:eventCount,digest:S.digest(state),finalLive:state.units.length,work:counter,stepStats};assert.equal(res.digest,oracle.final);
 if(['929','1201','1500'].includes(label)){
   const w=JSON.parse(fs.readFileSync('phase4/receipts/'+label+'-phase4_witnessstats-counts-2.json')),a=JSON.parse(fs.readFileSync('phase4/receipts/'+label+'-phase4_count-counts-2.json'));const ww=w.counts,aa=a.counts,x=counter.arms[0];
   assert.deepStrictEqual([counter.calls,counter.baselineCells,counter.baselineShapes,x.tests,x.hits,x.shapes],[ww.calls,aa.cells,aa.cross,ww.witnessTests,ww.hits,ww.gridCrosses]);
 }fs.writeFileSync('phaseWGate/receipts/'+label+'.json',JSON.stringify(res)+'\n');console.log(label,res.digest,JSON.stringify(counter),eventCount);
}
