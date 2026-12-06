import assert from 'node:assert/strict';
import {orbitalAnnex} from './orbital-annex.mjs';
import {dimFor} from './sim.mjs';
import {SEATS,seatYaw,shopCorners} from '../dev05-layout/layout.mjs';
const dim=dimFor(56),parts=orbitalAnnex(dim);
const bound=(p,ax,size)=>[p[ax]-p[size]/2,p[ax]+p[size]/2];
const overlap=(a,b)=>Math.min(a[1],b[1])-Math.max(a[0],b[0]);
const slabs=parts.filter(x=>x.mat==='deck');
assert.equal(slabs.length,4);
assert(parts.every(p=>p.y+p.h/2<0 && p.y-p.h/2>-3.3));
assert(4*parts.length*12<2200);
const hullX=dim.laneWidth/2-.6;
assert(overlap(bound(slabs[0],'x','w'),[hullX-.25,hullX+.25])>0,'root meets main hull rail under the deck');
assert(overlap(bound(slabs[0],'y','h'),[-2.85,-1.15])>0);
for(let i=1;i<slabs.length;i++){
 for(const [a,d] of [['x','w'],['y','h'],['z','d']])
  assert(overlap(bound(slabs[i-1],a,d),bound(slabs[i],a,d))>0,`module ${i} physically joins preceding slab`);
 assert.notEqual(slabs[i].y+slabs[i].h/2,slabs[i-1].y+slabs[i-1].h/2,'overlapped joins do not share a top plane');
}
const rect=(points)=>['x','z'].map((_,i)=>[Math.min(...points.map(p=>p[i])),Math.max(...points.map(p=>p[i]))]);
const shops=SEATS.map(s=>rect(shopCorners(s.id,dim)));
for(const seat of SEATS){
 const a=seatYaw(seat.id), c=Math.cos(a), s=Math.sin(a);
 for(const p of parts){
  const points=bound(p,'x','w').flatMap(x=>bound(p,'z','d').map(z=>[c*x+s*z,-s*x+c*z]));
  const footprint=rect(points);
  assert(shops.every(r=>overlap(r[0],footprint[0])<=0||overlap(r[1],footprint[1])<=0),seat.id+' near shop footprint');
 }
}
console.log(`orbital annex: four connected assemblies, shop separation, total ${parts.length*4*12} decorative triangles`);

const compact=orbitalAnnex(dim,{compact:true});
const retainedEnd=bound(slabs[1],'x','w')[1];
assert.deepEqual(compact.filter(p=>p.mat==='deck'),slabs.slice(0,2));
assert.deepEqual(compact,parts.filter(p=>bound(p,'x','w')[1]<=retainedEnd+1e-9),
 'compact preserves every component of the first platform, but none of the outer extension');
assert(compact.length<parts.length);
console.log(`compact: ${parts.length} → ${compact.length} parts per seat`);
