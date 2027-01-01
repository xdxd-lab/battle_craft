import fs from'node:fs';import{createHash}from'node:crypto';import assert from'node:assert/strict';import*as S from'./stats-source/dev02-four-seats/sim.mjs';
const home='w_movement/',R=home+'receipts/',cases=JSON.parse(fs.readFileSync(R+'fixtures.json')),H=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const init=()=>({constructs:0,calls:0,identity:0,witnessTests:0,witnessHits:0,witnessStores:0,gridCells:0,gridCrosses:0,nonzeroMovers:0,resolvedIntents:0,reserveWaves:0,drafts:0});
for(const c of cases){
 const s=JSON.parse(fs.readFileSync(home+'inputs/'+c.label+'.json')),ref=JSON.parse(fs.readFileSync(R+'strict-'+c.label+'.json')),stats=globalThis.BC_WM_STATS={move:init(),reserve:init()};
 assert.equal(H(s),c.stateSHA);
 let events=0;for(let i=0;i<120;i++){const e=S.step(s);assert.equal(H(s),ref.rows[i].stateSHA);assert.equal(H(e),ref.rows[i].eventSHA);events+=e.length;}
 // The structural hypothesis requires no possible previous m match in reserveWave.
 const row={label:c.label,scope:'instrumented W; counts only, not timing',steps:120,events,digest:S.digest(s),stats,zeroReserveHits:stats.reserve.witnessHits===0,zeroReserveTests:stats.reserve.witnessTests===0};
 fs.writeFileSync(R+'roles-'+c.label+'.json',JSON.stringify(row)+'\n');console.log(c.label,JSON.stringify(stats));
 assert.equal(stats.reserve.witnessHits,0);assert.equal(stats.reserve.witnessTests,0);
}
