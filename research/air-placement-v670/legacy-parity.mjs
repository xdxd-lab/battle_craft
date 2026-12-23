import assert from'node:assert/strict';import{pathToFileURL}from'node:url';
const [before,after]=process.argv.slice(2),B=await import(pathToFileURL(before+'/dev02-four-seats/sim.mjs')),A=await import(pathToFileURL(after+'/dev02-four-seats/sim.mjs'));
for(const version of [69,70])for(const seed of [17,42]){
 const a=A.createSim({version,seed,bots:A.SEAT_IDS}),b=B.createSim({version,seed,bots:B.SEAT_IDS});let count=0;assert.deepEqual(a,b);const units={};
 for(let i=0;i<2400&&a.mode==='play';i++){const x=A.step(a),y=B.step(b);assert.deepEqual(x,y);assert.deepEqual(a,b);count+=x.length;for(const ev of x)if(ev.type==='buy')units[ev.kind]=(units[ev.kind]??0)+ev.count;}
 console.log(JSON.stringify({version,seed,ticks:a.tick,digest:A.digest(a),events:count,buys:units}));
}
