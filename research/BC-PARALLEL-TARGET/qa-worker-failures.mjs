import fs from 'node:fs';import assert from 'node:assert/strict';
import path from 'node:path';import {pathToFileURL} from 'node:url';
const [base,candidate]=process.argv.slice(2);
const load=(root,n)=>import(pathToFileURL(path.join(path.resolve(root),'dev02-four-seats',n)));
const {stepWithTargetPool}=await load(candidate,'sim.mjs');
const {step}=await load(base,'sim.mjs');
const {createTargetPool}=await load(candidate,'target-pool.mjs');
const f=JSON.parse(fs.readFileSync(new URL('./fixtures.json',import.meta.url))).friendlyCross;
f.units=f.units.slice(0,5);
for(const type of ['load','reply','timeout','close']){
  let stops=0;
  const pool=await createTargetPool({workers:2,timeoutMs:30,spawn(){if(type==='load')throw Error('worker unavailable for test');let ok,err;
    return{on(a,b){ok=a;err=b;},terminate(){stops++},post(m){if(m.ping)queueMicrotask(()=>ok({id:m.id}));else if(type==='reply')queueMicrotask(()=>err(Error('injected worker crash')));}}}});
  if(type==='close')await pool.close();
  const a=structuredClone(f),b=structuredClone(f);
  for(let i=0;i<3;i++){assert.deepStrictEqual(await stepWithTargetPool(a,[],pool),step(b));assert.deepStrictEqual(a,b);}
  assert.equal(pool.stats.fellBack,type==='close'?0:1);console.log(JSON.stringify({type,steps:b.tick-f.tick,fallbacks:pool.stats.fellBack,stops}));await pool.close();
}
