// Isolated probe of v6-9 B's local movement resolver, no animation/AI and no combat.
// Run: node web-occupancy-check.mjs /path/to/battle_craft
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const base=pathToFileURL(resolve(process.argv[2])+'/');
const {createGroundOccupancy}=await import(new URL('dev02-four-seats/ground-occupancy.mjs',base));
const {ARENA_V8}=await import(new URL('dev02-four-seats/arena.mjs',base));
const s=9.5/320,dim={...ARENA_V8,speedRoadRatio:true},rules={coreRadius:4.6,junction:8.2,platform:6.2};
const p=(x,y)=>({x:(x-1503.5)*s,z:-20+(y-768)*s});
for(const scenario of ['clear','gap64','left64','gap32','slit24','closed','lateU'])for(const kind of ['dragoon','hydralisk']){
const runner={id:1,kind,...p(1504,640)},goal=p(1504,960);const arr=[runner];let oc=createGroundOccupancy(arr,dim,rules),side=0;
let reached=false,cross=false,wall=false;
function blockers(){
 const put=(x,y)=>arr.push({id:arr.length+1,kind:'dragoon',...p(x,y)});
 if(scenario==='lateU'){
  for(let y=640;y<=768;y+=32)for(const x of [1440,1568])put(x,y);
  for(let x=1472;x<=1536;x+=32)put(x,768);
 }else for(let i=0;i<10;i++){
 if(scenario==='clear'||(['gap32','slit24'].includes(scenario)&&i===8)||(scenario==='gap64'&&[7,8].includes(i))||(scenario==='left64'&&[1,2].includes(i)))continue;
 put(1359+32*i-(scenario==='slit24'&&i===9?8:0),768);
 }
 oc=createGroundOccupancy(arr,dim,rules);wall=true;
}
if(scenario!=='lateU')blockers();
let tick=0;for(;tick<1800;tick++){
 if(!wall&&scenario==='lateU'&&runner.z>=p(1504,708).z)blockers();
 const dx=goal.x-runner.x,dz=goal.z-runner.z,len=Math.hypot(dx,dz);if(len<.00001){reached=true;break;}
 const scale=Math.min(.065,len)/len;const a=oc.resolve([{id:1,dx:dx*scale,dz:dz*scale,side,allowSidestep:true,lookAhead:Math.min(.62,len)}]).get(1);
 runner.x=a.x;runner.z=a.z;side=a.side;if(!cross&&a.z>=p(1504,768).z)cross=true;
}
console.log([scenario,kind,cross,reached,tick,runner.x.toFixed(4),runner.z.toFixed(4)].join(','));
}
