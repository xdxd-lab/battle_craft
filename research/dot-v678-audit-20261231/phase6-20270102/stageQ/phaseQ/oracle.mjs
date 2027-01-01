import fs from 'node:fs';import v8 from 'node:v8';import z from 'node:zlib';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import * as S from '../current/dev02-four-seats/sim.mjs';
const f={'325':'holdout-seed20270101','929':'v678_legal900','1201':'v678_mixedLegal1200','1500':'F79_seed193_natural_26146_live1500','1169':'v678_natural97late25000'};
const hex=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
for(const [label,fi] of Object.entries(f)){const s=v8.deserialize(z.gunzipSync(fs.readFileSync('fixtures/'+fi+'.v8.gz'))),buffer=JSON.stringify(s);assert.deepStrictEqual(JSON.parse(buffer),s);const c=/legal/i.test(fi)?Object.values(s.seats).filter(q=>Number.isInteger(q.shopChoice)&&q.shopChoice>=0).map(q=>({seat:q.id,type:'shop',index:q.shopChoice})):[];
 const rows=[],initial={state:hex(s),tick:s.tick,live:s.units.length};for(let i=0;i<120;i++){const ev=S.step(s,i===0?c:[]);rows.push([hex(s),hex(ev),ev.length]);}
 fs.writeFileSync('phaseQ/receipts/oracle-'+label+'.json',JSON.stringify({label,fi,initial,commands:c,rows,final:S.digest(s),node:process.version})+'\n');console.log(label,S.digest(s));
}
