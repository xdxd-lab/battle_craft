import fs from'node:fs';import v8 from'node:v8';import{gunzipSync}from'node:zlib';import{createHash}from'node:crypto';import assert from'node:assert/strict';import*as S from'../current/dev02-four-seats/sim.mjs';
const f={'325':'holdout-seed20270101.v8.gz','912':'v678_priorLegal900.v8.gz','1500':'F79_seed193_natural_26146_live1500.v8.gz'},pins=JSON.parse(fs.readFileSync('stageA/inputs.json')).fixtures,H=b=>createHash('sha256').update(b).digest('hex'),rows=[];
for(const[label,file]of Object.entries(f)){
 const raw=fs.readFileSync('fixtures/'+file),expected=pins.find(p=>p.file===file).sha256_gzip;assert.equal(H(raw),expected);const s=v8.deserialize(gunzipSync(raw)),text=JSON.stringify(s);assert.deepStrictEqual(JSON.parse(text),s);assert.equal(s.units.length,+label);assert.equal(s.version,79);
 const c={label,file,sourceGzipSHA:expected,stateSHA:H(text),stateFNV:S.digest(s),tick:s.tick,live:s.units.length,commands:[]};fs.writeFileSync('w_movement/inputs/'+label+'.json',text);rows.push(c);
}
fs.writeFileSync('w_movement/receipts/fixtures.json',JSON.stringify(rows,null,1)+'\n');console.log('3 pinned fixtures (exact Node20 JSON roundtrip)');
