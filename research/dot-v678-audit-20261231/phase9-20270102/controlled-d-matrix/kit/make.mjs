import fs from 'node:fs';import assert from 'node:assert/strict';import{createHash}from'node:crypto';import{createSim,dimFor,RULES,targetOf}from'../dep/baseline/dev02-four-seats/sim.mjs';import{unitStats}from'../dep/baseline/dev02-four-seats/roster.mjs';import{createGroundTerrain,movementExtents}from'../dep/baseline/dev02-four-seats/ground-occupancy.mjs';import{fixedGroundBuildings}from'../dep/baseline/dev02-four-seats/defense-tower.mjs';
const H=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');const hv=(x,s)=>{let v=(x^s)>>>0;v=Math.imul(v^(v>>>16),0x21f0aaad);v=Math.imul(v^(v>>>15),0x735a2d97);return(v^(v>>>15))>>>0};const sort=(a,k)=>a.slice().sort((l,r)=>k(l)-k(r)||l.g-r.g);const seats=['N','W','S','E'];const cells=[];fs.mkdirSync('inputs',{recursive:true});
for(const seed of [117,853]){
 const s0=createSim({seed,version:79,bots:[]}),dim=dimFor(79),ter=createGroundTerrain(dim,RULES),rect=movementExtents('marine',dim),bs=fixedGroundBuildings(s0,dim);assert(rect[0]+rect[2]<.65&&rect[1]+rect[3]<.65);
 let pool=[];for(let iz=-43;iz<=43;iz++)for(let ix=-43;ix<=43;ix++){const x=ix*.65,z=iz*.65;if(!ter.fits('marine',x,z))continue;if(bs.some(b=>x+rect[2]>b.x-b.shape[0]&&x-rect[0]<b.x+b.shape[2]&&z+rect[3]>b.z-b.shape[1]&&z-rect[1]<b.z+b.shape[3]))continue;pool.push({x,z,g:10000+(iz+43)*87+ix+43})}
 pool=sort(pool,p=>hv(p.g,seed*111));assert(pool.length>=1500);
 for(const n of [320,900,1500])for(const aPct of [50,5])for(const air of [0,50,100])for(const phase of ['front','mix']){
  const s=createSim({version:79,seed,bots:[]}),pts=pool.slice(0,n).map(p=>({...p}));let byTeam=sort(pts,p=>phase==='front'?(p.x+p.z)*1e7+hv(p.g,seed*53)/4294967296:hv(p.g,seed*73));let ta=Math.round(n*aPct/100);
  for(const [team,ps,ids]of [['A',byTeam.slice(0,ta),['N','W']],['B',byTeam.slice(ta),['S','E']]])sort(ps,p=>hv(p.g,seed*31)).forEach((p,i)=>{p.team=team;p.seat=ids[i%2]});
  const groups=seats.map(id=>sort(pts.filter(p=>p.seat===id),p=>hv(p.g,seed*113)));const want=groups.map(g=>g.length*air/100),na=want.map(Math.floor);const extra=n*air/100-na.reduce((x,y)=>x+y,0);seats.map((_,i)=>i).sort((i,j)=>(want[j]-na[j])-(want[i]-na[i])||i-j).slice(0,extra).forEach(i=>na[i]++);
  groups.forEach((group,i)=>group.forEach((p,j)=>p.kind=j<na[i]?'wraith':'marine'));
  sort(pts,p=>hv(p.g,seed*179)).forEach((p,j)=>{let u={id:j+1,seat:p.seat,team:p.team,hp:0,cd:0,lat:0,target:targetOf(s,p.seat),foe:0,dx:0,dz:0,...unitStats(p.kind,79),x:p.x,z:p.z};s.units.push(u)});s.serial=n;
  const id=[n,aPct,air,phase,seed].join('_');const d={n,aPct,air,phase,seed,id,coordinateSHA:H(s.units.map(u=>[u.x,u.z])),sha:H(s),seats:Object.fromEntries(seats.map((seat,i)=>[seat,[groups[i].length-na[i],na[i]]])),A:ta,B:n-ta};fs.writeFileSync('inputs/'+id+'.json',JSON.stringify(s));cells.push(d);
 }
}
for(const n of [320,900,1500])for(const seed of [117,853])assert(new Set(cells.filter(c=>c.n===n&&c.seed===seed).map(c=>c.coordinateSHA)).size===1);
fs.writeFileSync('results/cells.json',JSON.stringify(cells,null,1));console.log('locked states',cells.length,'identical coordinates across treatment for every N and seed');
