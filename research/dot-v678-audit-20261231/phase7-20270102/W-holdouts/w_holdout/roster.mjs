import fs from'node:fs';import v8 from'node:v8';import {gunzipSync}from'node:zlib';import {KINDS}from'../current/dev02-four-seats/roster.mjs';
const cfg=JSON.parse(fs.readFileSync('w_holdout/receipts/selected.json')),q=(v,p)=>v.slice().sort((a,b)=>a-b)[Math.ceil(p*v.length)-1];
let rows=[];
for(const c of cfg.chosen){
 const s=v8.deserialize(gunzipSync(fs.readFileSync(c.file)));const cells=new Map(),kinds={},ground=s.units.filter(u=>!KINDS[u.kind].air),size=.5;
 for(const u of s.units)kinds[u.kind]=(kinds[u.kind]||0)+1;
 for(const u of ground){let x=Math.floor(u.x/size),z=Math.floor(u.z/size),k=x+','+z;cells.set(k,(cells.get(k)||0)+1);}
 const neighborhood=ground.map(u=>{let n=0,x=Math.floor(u.x/size),z=Math.floor(u.z/size);for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)n+=(cells.get((x+dx)+','+(z+dz))||0);return n-1;});
 const row={name:c.name,team:c.teams,pop:c.live,ground:ground.length,air:s.units.length-ground.length,groundGridCellWidth:size,groundOccupiedCells:cells.size,meanBodiesPerOccupiedCell:ground.length/cells.size,maxBodiesInCell:Math.max(...cells.values()),neighbors3x3ExcludingSelf:{mean:neighborhood.reduce((a,x)=>a+x,0)/neighborhood.length,p50:q(neighborhood,.5),p95:q(neighborhood,.95),max:Math.max(...neighborhood)},kinds,note:'Initial center-cell roster only; not shape checks nor performance selection'};
 rows.push(row);console.log(row.name,row.team,row.ground,row.air,row.neighbors3x3ExcludingSelf);}
fs.writeFileSync('w_holdout/receipts/density.json',JSON.stringify(rows,null,1)+'\n');
