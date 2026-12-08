import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const dir = new URL('.', import.meta.url);
const entries = [40,41,42,43,44,45];
const refs=['8b74d61030a3acc4a7cc17d30ceed27f2ac9d5bd','a4dc6dff1dde19fdb7fe2ba0be412c8a34c12f53','425dbf1e7d643b09301ff508670d32bf3f523cd8','e5f06547d1b399200b16ca1d46c430cb0af42aa5','07d50d729e0098ce21b2dcdecd665363ffb6511f','b05e6d629de9e289a07f1f7d17de43318e6f8289'];
const engines=[];
for(const v of entries) {
 const root=resolve(process.env.ROOT||new URL('snapshots/',dir).pathname, String(v), 'dev02-four-seats');
 const html=readFileSync(resolve(root,`battle_craft-v6-${v}.html`),'utf8');
 const version=Number(html.match(/data-match="(\d+)"/)?.[1]);
 const sim=await import(pathToFileURL(resolve(root,'sim.mjs')));
 const occ=await import(pathToFileURL(resolve(root,'ground-occupancy.mjs')));
 const {unitStats}=await import(pathToFileURL(resolve(root,'roster.mjs')));
 if (![59,60,61,62,63].includes(version)||sim.HZ!==30)throw Error(`bad version ${v} ${version}`);
 const dim=sim.dimFor(version);
 engines.push({v,ref:refs[v-40],version,sim,occ,unitStats,dim,terrain:occ.createGroundTerrain(dim,sim.RULES)});
}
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
function run(e,fixture,mode) {
 const {dim,sim,unitStats,version}=e;
 const original=dim.sourceLocalCollision;
 if(mode==='noWait') dim.sourceLocalCollision=false;
 const s=sim.createSim({version,bots:[],seed:1});
 for(const t of Object.values(s.seats))t.fixedTowers=[];
 if(s.seats.W.team!==s.seats.N.team)throw Error('streams not allied');
 s.units=fixture.units.map((u,id)=>({id:id+1,...u,team:s.seats[u.seat].team,cd:0,lat:0,foe:0,dx:0,dz:0,...unitStats(u.kind,version),...(u.kind==='warbringer'?{scarabs:5}:{})}));
 s.serial=s.units.length;
 const anchors=new Map(),arrival=new Set();let max=0,shots=0,waitSteps=0,end=0;
 const checkpoints={};
 try {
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
 } finally {dim.sourceLocalCollision=original;}
 if(process.env.REMOVE_AFTER_7==='1'&&shots!==0)throw Error('unexpected combat in isolated control');
 return {c:fixture.c,n:fixture.units.length,checkpoints};
}
const selected=process.env.VLIST?.split(',').map(Number)||entries;
const cases=process.env.CASES?.split(',').map(Number)||fixtures.map((_,i)=>i);
for(const e of engines.filter(x=>selected.includes(x.v))) {
 const mode=process.env.MODE||'normal';
 if(mode==='noWait'&&e.v!==45)throw Error('No-wait intervention is defined only for v6-45');
 const rows=cases.map(i=>({i,...run(e,fixtures[i],mode)}));
 console.log(JSON.stringify({release:e.v,ref:e.ref,simVersion:e.version,mode,rows}));
}
