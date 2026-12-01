import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {createFrameCounters} from '../dev02-four-seats/visual-polish.mjs';
const three=new URL('../vendor/three.module.js',import.meta.url).href;
registerHooks({resolve(s,c,next){return next(s==='three'?three:s,c);}});
const {commercialGeometry,artModels:kinds}=await import('../dev02-four-seats/commercial-art.js');
const seats=['N','E','S','W'];
const winged=(k,tier)=>{
 const model=commercialGeometry(k,tier), r=Object.keys(model).some(key=>key.endsWith(':L')||key.endsWith(':R'));
 Object.values(model).forEach(g=>g.dispose());
 return r;
};
const wingKinds=kinds.filter(k=>winged(k,'std'));
assert.deepEqual(wingKinds,kinds.filter(k=>winged(k,'high')));
assert(wingKinds.includes('mutalisk'));
const counter=createFrameCounters(seats,kinds);
const live=counter.reset(),originalRows=Object.values(live);
let skipped=0;
for(let frame=0;frame<360;frame++){
 const observed=counter.reset();
 assert.equal(observed,live);assert(Object.values(observed).every((r,i)=>r===originalRows[i]));
 const expected=Object.fromEntries(seats.map(s=>[s,Object.fromEntries(kinds.map(k=>[k,0]))]));
 const population=frame%30?360:0;
 for(let i=0;i<population;i++){
  const s=seats[(i+frame)%4],k=kinds[(i+frame)%15];
  assert.equal(observed[s][k]++,expected[s][k]++);
  if(!wingKinds.includes(k))skipped++;
 }
 assert.deepEqual(observed,expected);
}
console.log({frames:360,peakPopulation:360,wingKinds,bodyFlapCalculationsSkipped:skipped});
