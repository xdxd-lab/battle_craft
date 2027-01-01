import fs from'node:fs';import v8 from'node:v8';import {gunzipSync}from'node:zlib';import{createHash}from'node:crypto';import assert from'node:assert/strict';import*as S from'./shadow/dev02-four-seats/sim.mjs';
const p='w_holdout/receipts/',cfg=JSON.parse(fs.readFileSync(p+'selected.json')),h=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
for(const x of cfg.chosen){
 let a=v8.deserialize(gunzipSync(fs.readFileSync(x.file))),strict=JSON.parse(fs.readFileSync(p+'strict-'+x.name+'.json'));const C=globalThis.BC_WCOUNT={calls:0,identityQueries:0,tests:0,shortcuts:0,verified:0,stockCells:0,stockShapes:0,skipCells:0,skipShapes:0,WCells:0,WGridShapes:0,stores:0};let steps=[];
 for(let i=0;i<Math.min(120,strict.steps);i++){
  let ev=S.step(a);assert.equal(h(a),strict.rows[i].stateSHA);assert.equal(h(ev),strict.rows[i].eventSHA);steps.push({...C});
 }
 assert.equal(C.verified,C.shortcuts);assert.equal(C.stockCells-C.skipCells,C.WCells);assert.equal(C.stockShapes-C.skipShapes,C.WGridShapes);
 const row={name:x.name,scope:'stock physically executes full query; counts original W virtual path only',steps:steps.length,digest:S.digest(a),...C,WTotalShapes:C.WGridShapes+C.tests,shapeSavingPct:100*(1-(C.WGridShapes+C.tests)/C.stockShapes),cellSavingPct:100*C.skipCells/C.stockCells,shortcutPct:100*C.shortcuts/C.calls,perStep:steps};fs.writeFileSync(p+'work-'+x.name+'.json',JSON.stringify(row)+'\n');console.log(row.name,row.calls,row.verified,row.shapeSavingPct,row.cellSavingPct);
}
