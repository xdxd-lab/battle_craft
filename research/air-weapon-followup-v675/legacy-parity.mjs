import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import {createSim,step} from '../../dev02-four-seats/sim.mjs';
const path=process.argv[2];if(!path)throw new Error('Provide official F75 baseline sim.mjs path');
const old=await import(pathToFileURL(path).href);
let ticks=0,events=0;
for(let version=69;version<=75;version++)for(const seed of [17,421]){
 const a=old.createSim({version,seed}),b=createSim({version,seed});
 for(let i=0;i<600;i++){
  const x=old.step(a),y=step(b);assert.deepEqual(x,y,[version,seed,i]);assert.deepEqual(a,b,[version,seed,i]);ticks++;events+=x.length;
 }
}
console.log(JSON.stringify({formats:[69,70,71,72,73,74,75],seeds:[17,421],ticks,events,byteExact:true}));
