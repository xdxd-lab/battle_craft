import fs from 'node:fs';
import assert from 'node:assert/strict';
const fix=await import('./weapon-delivery.mjs');

const {createSim,step,replay}=await import('./sim.mjs');

const {unitStats,kindFor,plateFor,applyDamage,framesAt}=await import('./roster.mjs');
const {weaponScaleFor,weaponBoxPx,pointWeaponGapPx}=await import('./combat-reach.mjs');
const V=fix.CORSAIR_FIXED_OFFSET_VERSION,k=weaponScaleFor(V),kinds={21:'wraith',28:'battlecruiser',44:'guardian',47:'scourge',55:'mutalisk',58:'valkyrie',60:'corsair',88:'scout'};
let rare=0,normal=0;while((fix.corsairFlareRoll(rare,1,1)&255)!==0)rare++;while((fix.corsairFlareRoll(normal,1,1)&255)===0)normal++;
const t={kind:'wraith',x:0,z:0};let preserved=0,unchanged=0,shifted=0,real=0;
const lines=fs.readFileSync(new URL('./qa-corsair-offset-source-v675.csv',import.meta.url),'utf8').trim().split('\n'),hdr=lines.shift().split(',');
const seen=new Set(),cache=new Map();
function pos(u,t,v,seed){return fix.corsairFlarePoint(u,t,v,seed,1);}
function pix(p,v=V){return p.map(c=>Math.round(c/weaponScaleFor(v)));}
function mkp(r,v){let h=(r.d-64)*Math.PI/128,k=weaponScaleFor(v);return {kind:'corsair',x:r.ax*k,z:r.ay*k,motion:{heading:h}};}
function fixedPoint(r){if(cache.has(r.d))return cache.get(r.d);let u=mkp(r,V),p=pix(pos(u,t,V,rare));assert.deepEqual(p,[r.nx,r.ny]);shifted++;assert.deepEqual(pos(u,t,V,normal),fix.sourceAtTargetPoint(u,t,V));unchanged++;
 for(const v of [65,72,73,74,75]){let a=mkp(r,v);for(const s of [rare,normal]){const expect=s===rare?[r.oldx,r.oldy]:pix(fix.sourceAtTargetPoint(a,t,v),v);assert.deepEqual(pix(pos(a,t,v,s),v),expect);preserved++;}}
 cache.set(r.d,p);return p;}
function evalRing(kind,x,z,bx,by){let b=weaponBoxPx(kind,bx*k,by*k,V);if(b.l>x+100||b.r-1<x-100||b.t>=z+100||b.b-1<z-100)return 0;let d=pointWeaponGapPx(b,x*k,z*k,k);return d<=50?2:d<=100?4:0;}
function calc(kind,q){let c={hp:100000,sh:kindFor(kind,V).shield,armor:kindFor(kind,V).armor},sh=c.sh;if(q)applyDamage(c,65,'E',q,plateFor(kind,V));return [100000-c.hp,sh-c.sh];}
function setup(version,seed){let s=createSim({version,seed,bots:[]});for(const a of Object.values(s.seats)){a.fixedTowers=[];a.tower=null;}s.units=[];s.shots=[];s.serial=0;return s;}
function add(s,kind,seat,x,y,h=0,cd=9999){let px=weaponScaleFor(s.version),u={...unitStats(kind,s.version),id:++s.serial,seat,team:s.seats[seat].team,x:x*px,z:y*px,cd,target:null,foe:0,lat:0,dx:Math.cos(h),dz:Math.sin(h),motion:{heading:h,speed:0,direction:h,phase:0}};u.hp=100000;s.units.push(u);return u;}
function hit(kind,r,p){let s=setup(V,17);let a=add(s,'wraith','N',r.nx,r.ny),b=add(s,kind,'N',r.bx,r.by),c=add(s,'corsair','S',r.ax,r.ay);let hp=b.hp,sh=b.sh;s.shots.push({id:1,kind:'corsair',from:c.id,seat:'S',team:c.team,target:a.id,core:null,hop:0,effect:'corsair-flare',due:0,x:p[0]*k,z:p[1]*k});let es=step(s);assert(es.some(e=>e.kind==='corsair'&&e.type==='impact'));return [hp-b.hp,sh-b.sh];}
let count=0;
for(const l of lines){let r=Object.fromEntries(l.split(',').map((v,i)=>[hdr[i],+v])),kind=kinds[r.id];let p=fixedPoint(r);let want=[r.nativeHP,r.nativeSH];assert.deepEqual(calc(kind,evalRing(kind,...p,r.bx,r.by)),want);count++;if(r.realChecked){assert.deepEqual(hit(kind,r,p),want);real++;}}
assert.equal(count,735);assert.equal(real,480);assert.equal(cache.size,256);
const fallbackCounts={};for(const v of [74,75,V]){let pairs=new Set,checked=0;
 for(let seed=1;checked<12;seed++){if((fix.corsairFlareRoll(seed,1,1)&255)!==0)continue;let s=setup(v,seed),h=-Math.PI/128;
 let a=add(s,'wraith','N',0,0),b=add(s,'wraith','N',30,0),c=add(s,'corsair','S',-128,3,h);let p=pos(c,a,v,seed);let init=[a.hp,b.hp];s.shots.push({id:1,kind:'corsair',from:c.id,seat:'S',team:c.team,target:a.id,core:null,hop:0,effect:'corsair-flare',due:0,x:p[0],z:p[1]});step(s);let pair=init.map((x,i)=>x-[a,b][i].hp).join(',');pairs.add(pair);checked++;}
 assert.deepEqual([...pairs].sort(),(v===V?['0,81.25','65,16.25']:['0,97.5','65,32.5']).sort());fallbackCounts[v]=[...pairs];}
// Actual launch path from simulated Corsair, not only inserted projectiles.
// Force an eligible rare RNG branch; hold heading in the static legal target cone.
const actual=[];for(const v of [74,75,V]){let s=setup(v,rare),h=-Math.PI/128;let a=add(s,'wraith','N',0,0),b=add(s,'wraith','N',30,0),c=add(s,'corsair','S',-128,3,h,0);c.foe=a.id;
 let impact=null,launch=null;for(let i=0;i<6&&!impact;i++){let es=step(s);for(const e of es){if(e.kind==='corsair'&&e.type==='impact')impact=e;if(e.kind==='corsair'&&e.type==='launch')launch=e;}}
 assert(impact&&launch);const p=pix([impact.x,impact.z],v);assert.deepEqual(p,v===V?[-40,0]:[-39,0]);actual.push({v,frame:framesAt(s.tick),point:p,shot:launch.shot});}
console.log(JSON.stringify({gate:V,pointCases:shifted,nonshiftUnchanged:unchanged,oldPointCases:preserved,geometryCases:count,stepDamageCases:real,fallbackCounts,actual}));
