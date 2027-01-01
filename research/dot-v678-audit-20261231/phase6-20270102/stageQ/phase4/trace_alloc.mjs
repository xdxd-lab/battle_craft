import v8 from 'node:v8';import {gunzipSync} from 'node:zlib';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';
const [arm,file]=process.argv.slice(2),S=await import(pathToFileURL(path.resolve(arm,'dev02-four-seats/sim.mjs'))),raw=gunzipSync(fs.readFileSync('fixtures/'+file+'.v8.gz')),s=v8.deserialize(raw),w=v8.deserialize(raw);
const commands=/legal/i.test(file)?Object.values(s.seats).filter(x=>Number.isInteger(x.shopChoice)&&x.shopChoice>=0).map(q=>({seat:q.id,type:'shop',index:q.shopChoice})):[];
for(let i=0;i<100;i++)S.step(w,i===0?commands:[]);global.gc();global.gc();console.log('BC_ALLOC_BEGIN');let events=0;
for(let i=0;i<120;i++)events+=S.step(s,i===0?commands:[]).length;console.log('BC_ALLOC_DONE');global.gc();console.log('BC_ALLOC_END',S.digest(s),events);
