import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import{pathToFileURL}from'node:url';
const roots=['current','phase4/witness','phase4/cols'];
const mods=await Promise.all(roots.map(async r=>{const a=await import(pathToFileURL(path.resolve(r,'dev02-four-seats/ground-occupancy.mjs')));const s=await import(pathToFileURL(path.resolve(r,'dev02-four-seats/sim.mjs')));return {...a,dim:s.dimFor(79),rules:s.RULES}}));
const unit=(id,x,z,team='a',motion)=>({id,x,z,kind:'marine',hp:10,team,seat:'N',motion});
function run(M,test) {
 const {createGroundOccupancy,dim,rules}=M;
 let {units=[],buildings=[],moves=[],reservations=[],local=false,wide=false}=test;
 let d={...dim,sourceLocalCollision:local};if(wide)d={...d,laneHalf:1000,platformWalkRadius:1000,centerCross2026:true,speedFixedDefense:true};
 const occ=createGroundOccupancy(structuredClone(units),d,rules,structuredClone(buildings),true);
 let out={covered:units.map(u=>occ.coveredByTower(u.id)),reserve:[],moves:[],exits:[]};
 for (const x of reservations){const p=occ.reserveWave(structuredClone(x.drafts),structuredClone(x.overflow||[]),x.partial?new Set(x.partial):null);out.reserve.push(p)}
 for (let j=0;j<moves.length;j++){
  let intents=structuredClone(moves[j].intents);for(let x of intents)if(x.prepareEscape){delete x.prepareEscape;x.prepareEscape=(v)=>{out.exits.push(v);x.escape=v}};
  out.moves.push([...occ.resolve(intents,moves[j].frame||0)]);out.covered.push(...units.map(u=>occ.coveredByTower(u.id)));
 }
 return out;
}
const tests=[
 {name:'local-ambiguous-hit',local:true,units:[unit(1,-1,0,'a',{localWait:{id:2,count:3}}),unit(2,0,0),unit(3,0,.05)],moves:[{intents:[{id:1,dx:.6,dz:0,goalX:3,goalZ:0}]}]},
 {name:'local-wait-free',local:true,units:[unit(1,-1,0,'a',{localWait:{id:2,count:3}}),unit(2,0,0)],moves:[{intents:[{id:1,dx:.6,dz:0,goalX:3,goalZ:0}]}]},
 {name:'rollback-then-reserve',reservations:[
  {drafts:[{id:41,seat:'N',x:0,z:0,kind:'marine'},{id:42,seat:'N',x:0,z:0,shape:[1000,1000,1000,1000]}]},
  {drafts:[{id:41,seat:'N',x:0,z:0,kind:'marine'}]}]},
 {name:'same-cell-and-crossings',units:[unit(1,-.25,0),unit(2,.6,0),unit(3,-1.7,0)],moves:[
  {intents:[{id:1,dx:.08,dz:.02,goalX:3,goalZ:0}]},
  {intents:[{id:1,dx:.6,dz:.02,goalX:3,goalZ:0},{id:3,dx:.8,dz:0,goalX:3,goalZ:0}],frame:1},
  {intents:[{id:1,dx:-.7,dz:.2,goalX:-3,goalZ:0},{id:2,dx:-.2,dz:.1,goalX:-3,goalZ:0}],frame:2}]},
 {name:'local-single-hit-and-crowd',local:true,units:[unit(1,-1,0,'a',{localWait:{id:2,count:3}}),unit(2,0,0),unit(3,0,.5),unit(4,-.4,.9)],
  moves:[{intents:[{id:1,dx:.6,dz:0,goalX:3,goalZ:0},{id:2,dx:.2,dz:0,goalX:3,goalZ:0},{id:3,dx:-.1,dz:0,goalX:-3,goalZ:0}]},
         {intents:[{id:1,dx:.4,dz:0,goalX:3,goalZ:0},{id:2,dx:0,dz:.3,goalX:3,goalZ:3}],frame:1}]},
 {name:'overlap-tower-escape-ignore',units:[unit(1,0,0),unit(2,1.2,0)],buildings:[{id:'p1',x:0,z:0,shape:[.4,.4,.4,.4],escape:true}],
  moves:[{intents:[{id:1,dx:.3,dz:0,goalX:5,goalZ:0,prepareEscape:true}]},{intents:[{id:1,dx:.3,dz:0,goalX:5,goalZ:0,prepareEscape:true}]},{intents:[{id:1,dx:.3,dz:0,goalX:5,goalZ:0,prepareEscape:true}]}]},
 {name:'negative-and-fast-fallback-boundary',wide:true,units:[unit(1,-63.95,0),unit(2,-63.3,0),unit(3,63.8,0),unit(4,64.4,0)],
  moves:[{intents:[{id:1,dx:.2,dz:0,goalX:0,goalZ:0},{id:2,dx:-.2,dz:0,goalX:-90,goalZ:0},{id:3,dx:.2,dz:0,goalX:90,goalZ:0},{id:4,dx:-.2,dz:0,goalX:0,goalZ:0}]}]},
 {name:'dense-grid-shifts',units:Array.from({length:25},(_,i)=>unit(i+1,(i%5)*.53-1,Math.floor(i/5)*.53-1,i%2?'a':'b')),
  moves:Array.from({length:8},(_,frame)=>({frame,intents:Array.from({length:25},(_,i)=>({id:i+1,dx:(i%2?-.35:.35),dz:(i%3?-.18:.18),goalX:i%2?-8:8,goalZ:i%3?-6:6}))}))}
];
let seed=0x4a219fcc;
const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed};
const rr=()=>((rand()%2001)-1000)/1000;
for(let k=0;k<64;k++){
 const offset=k%8===0?64:k%8===1?-64:0,units=Array.from({length:10},(_,i)=>unit(i+1,offset+rr()*2,rr()*2,i%2?'a':'b',{localWait:{id:2,count:rand()%27}}));
 const moves=Array.from({length:6},(_,frame)=>({frame,intents:units.map(u=>({id:u.id,dx:rr()*.7,dz:rr()*.7,goalX:offset+rr()*6,goalZ:rr()*6,allowSidestep:(rand()%5)!==0}))}));
 tests.push({name:'seeded-'+k,units,moves,local:k%2===0,wide:offset!==0});
}
const results=[];for(const t of tests){const values=mods.map(M=>run(M,t));for(let j=1;j<values.length;j++)assert.deepStrictEqual(values[j],values[0],t.name+' '+roots[j]);const r={name:t.name,eq:true,variants:roots.length,moves:values[0].moves.length,reserve:values[0].reserve,exits:values[0].exits,trace:values[0]};results.push(r);console.log(t.name,'PASS',JSON.stringify(values[0]).slice(0,650));}
fs.writeFileSync('phase4/history/ground-api.json',JSON.stringify({cases:results.length,candidates:roots.slice(1),results},null,2));
