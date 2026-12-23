import fs from'node:fs';import{performance}from'node:perf_hooks';
import{reserveAirWave}from'../../dev02-four-seats/air-spawn.mjs';import{DAT_EXTENTS}from'../../dev02-four-seats/combat-reach.mjs';
const source=JSON.parse(fs.readFileSync('./dev02-four-seats/qa-air-placement-source-v670.json','utf8')).fixtures,median=(v,f=.5)=>[...v].sort((a,b)=>a-b)[Math.ceil(f*v.length)-1];
const extents=DAT_EXTENTS.guardian,far=Array.from({length:512},(_,i)=>({x:1000+(i%32)*48,z:1000+Math.floor(i/32)*48,extents}));
for(const farN of [0,512]){
 const normalized=source.map(([seat,kind,layout,seed,center,count,bs,expected])=>({kind,layout,count,center:[0,0],extents:DAT_EXTENTS[kind],blockers:bs.map(([x,z,L,T,R,B])=>({x,z,extents:[L,T,R,B]})).concat(far.slice(0,farN))}));
 for(const version of [70,71])for(const o of normalized)reserveAirWave({...o,version});
 for(let round=0;round<6;round++)for(const version of [round%2?71:70,round%2?70:71]){
  let all=[],fits=0;for(const o of normalized){const start=performance.now(),r=reserveAirWave({...o,version});all.push((performance.now()-start)*1000);fits+=+(r!==null);}
  console.log(JSON.stringify({farN,round,version,cases:all.length,fit:fits,p50us:median(all),p95us:median(all,.95),p99us:median(all,.99),maxus:Math.max(...all),meanus:all.reduce((a,b)=>a+b)/all.length}));
 }
}
