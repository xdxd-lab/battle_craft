// Dense controlled crossing benchmark; shell: VLIST=66,67 node this-file.mjs.
import * as sim from './sim.mjs';
import * as occ from './ground-occupancy.mjs';
import {unitStats} from './roster.mjs';
const entries=[66,67];
const engines=entries.map(version=>{
 const dim=sim.dimFor(version);
 return {v:version,version,sim,occ,unitStats,dim,terrain:occ.createGroundTerrain(dim,sim.RULES)};
});
const cset=[];
for(const [a,b] of [[1,1],[4,6],[5,7],[7,8]]) for(const [ow,on] of [[0,0],[.45,.85],[-1,0],[0,-1],[-.65,.65]]) cset.push({a,b,ow,on,family:'basic'});
for(const [ow,on] of [[-.15,.65],[.30,.85],[.38,.77],[.38,.92],[.45,.77],[.45,.92],[.52,.77],[.52,.85],[.52,.92],[.61,.85],[.45,.65],[.45,1.05]]) cset.push({a:7,b:8,ow,on,family:'dense'});
const fixtures=cset.map(c=>{
 const {a,b,ow,on}=c, units=[];
 const push=(seat,kind,x,z)=>{
  const u={seat,kind,x,z,target:seat==='W'?'E':'S'};
  if(engines.every(({dim,occ,terrain})=>terrain.fits(kind,x,z)&&!units.some(h=>occ.groundOverlap(h,u,dim))))units.push(u);
 };
 for(let row=0;row<a;row++) for(let col=0;col<8;col++) push('W','warbringer',-4.9-row*1.08+ow,(col-3.5)*.99);
 for(let row=0;row<b;row++) for(let col=0;col<12;col++) push('N','hydralisk',(col-5.5)*.77,-4.95-row*.74+on);
 return {c,units};
});
function run(e,fixture) {
 const {sim,unitStats,version}=e;
 const s=sim.createSim({version,bots:[],seed:1});
 for(const t of Object.values(s.seats))t.fixedTowers=[];
 if(s.seats.W.team!==s.seats.N.team)throw Error('streams not allied');
 s.units=fixture.units.map((u,id)=>({id:id+1,...u,team:s.seats[u.seat].team,cd:0,lat:0,foe:0,dx:0,dz:0,...unitStats(u.kind,version),...(u.kind==='warbringer'?{scarabs:5}:{})}));
 s.serial=s.units.length;
 const anchors=new Map(),arrival=new Set();let max=0,shots=0,waitSteps=0,end=0;
 const checkpoints={};
 for(let k=1;k<=Number(process.env.TICKS||1200);k++) {
  for(const ev of sim.step(s)) if(['shot','fire','hit','death'].includes(ev.type)) shots++;
  end=0;
  for(const u of s.units) {
   if((u.seat==='W'?u.x:u.z)>4.75) arrival.add(u.id);
   let h=anchors.get(u.id);
   if(!h||Math.hypot(h.x-u.x,h.z-u.z)>.2) {h={x:u.x,z:u.z,t:k}; anchors.set(u.id,h);}
   if(u.motion?.localWait?.id!=null) waitSteps++;
   if(!arrival.has(u.id)&&Math.abs(u.x)<8&&Math.abs(u.z)<8&&k-h.t>=150&&!u.foe)end++;
  }
  max=Math.max(max,end);
  if(process.env.REMOVE_AFTER_7==='1')s.units=s.units.filter(u=>(u.seat==='W'?u.x:u.z)<=7);
   if([300,600,1200,2400].includes(k))checkpoints[k/sim.HZ]={pass:arrival.size,end,max,shots,waitSteps};
  }
 if(process.env.REMOVE_AFTER_7==='1'&&shots!==0)throw Error('unexpected combat in isolated control');
 return {c:fixture.c,n:fixture.units.length,checkpoints};
}

const selected=process.env.VLIST?.split(',').map(Number)||entries;
const cases=process.env.CASES?.split(',').map(Number)||fixtures.map((_,i)=>i);
for(const e of engines.filter(x=>selected.includes(x.v))) {
 const rows=cases.map(i=>({i,...run(e,fixtures[i])}));
 console.log(JSON.stringify({simVersion:e.version,rows}));
}
