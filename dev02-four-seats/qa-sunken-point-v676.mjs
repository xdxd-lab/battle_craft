import fs from 'node:fs';import assert from 'node:assert/strict';import path from 'node:path';import {pathToFileURL} from 'node:url';
const ROOT=path.dirname(new URL(import.meta.url).pathname),BASE=process.env.BC_BASELINE_MODULES,fixture=new URL('./qa-sunken-point-source-v676.csv',import.meta.url);
const im=(r,n)=>import(pathToFileURL(path.resolve(r,n)).href);
const S=await im(ROOT,'sim.mjs'),C=await im(ROOT,'defense-tower.mjs');
const B=BASE?await im(BASE,'sim.mjs'):null,O=BASE?await im(BASE,'defense-tower.mjs'):null;
const {weaponScaleFor,weaponBoxPx}=await im(ROOT,'combat-reach.mjs'),{unitStats,framesAt}=await im(ROOT,'roster.mjs');
const V=C.SUNKEN_SOURCE_POINT_VERSION,px=weaponScaleFor(V);
const kinds={20:'marine',78:'dragoon',53:'hydralisk',76:'archon',81:'warbringer',77:'zealot',10:'firebat',48:'ultralisk',17:'goliath',54:'zergling'};
const lines=fs.readFileSync(fixture,'utf8').trim().split('\n'),h=lines.shift().split(','),rows=lines.map(l=>Object.fromEntries(l.split(',').map((x,i)=>[h[i],+x])));
function setup(v,r){
 const k=kinds[r.target],scale=weaponScaleFor(v),s=S.createSim({version:v,seed:r.seed,bots:[]});
 for(const a of Object.values(s.seats)){a.fixedTowers=[];a.tower=null;}
 const t={id:1,kind:'sunken',x:0,z:0,hp:6000,sh:0,next:0};s.seats.N.tower=t;s.serial=1;
 const u={id:1,kind:k,seat:'S',team:s.seats.S.team,x:(r.targetX-r.towerX)*scale,z:(r.targetY-r.towerY)*scale,...unitStats(k,v),hp:100000,cd:1e9,lat:0,target:null,foe:0,dx:0,dz:0,motion:{heading:0,direction:0,speed:0,phase:0}};
 s.units=[u];return {s,t,u,scale};
}
const pos=(x,y,scale)=>[Math.round(x/scale),Math.round(y/scale)];
function run(v,r,engine){
 const {s,t,u,scale}=setup(v,r),us=s.units,boxes=new Map([[u.id,weaponBoxPx(u.kind,u.x,u.z,v)]]);
 let birth,hit;const all=[];
 for(let f=1;f<=22;f++){
  engine.fireTowers(s,us,new Map(),(type,seat,data)=>{all.push({type,seat,...data});if(type==='tower-fire'&&!birth)birth=[f,data.to,data.shot,data.tx,data.tz];if(type==='tower-impact'&&!hit)hit=[f,data.to,data.shot,data.x,data.z,data.body,data.shield];},boxes,f,1,boxes);
 }
 assert(birth&&hit,JSON.stringify(r));
 return {s,all,birth,hit,hp:u.hp,sh:u.sh,point:pos(birth[3],birth[4],scale),impactPoint:pos(hit[3],hit[4],scale)};
}
let n=0,badOld=0,full=0,oldExact=0;const results=[];
for(const r of rows){
 if(r.hitFlags&1)continue;
 // Source direct fire geometry, but real web tower shot creation + impact.
 const expected=[r.birthX-r.towerX,r.birthY-r.towerY];
 const legacy=run(V-1,r,C),base=legacy,fix=run(V,r,C);
 if(O){const old=run(V-1,r,O);assert.deepEqual(legacy,old,'old gate must not affect any state/event');oldExact++;}
 assert.deepEqual(fix.point,expected,JSON.stringify(r));
 assert.deepEqual(fix.impactPoint,expected);
 assert.equal(fix.birth[0],base.birth[0]);assert.equal(fix.hit[0],base.hit[0]);assert.equal(fix.hit[0]-fix.birth[0],5);
 assert.deepEqual(fix.birth.slice(1,3),base.birth.slice(1,3));
 assert.deepEqual(fix.hit.slice(5),base.hit.slice(5));assert.equal(fix.hp,base.hp);assert.equal(fix.sh,base.sh);
 const neq=legacy.point.some((x,i)=>x!==expected[i]);badOld+=neq;n++;
 // Exercise true S.step path at one distance per every type+direction.
 if(r.seed===17&&r.dx===35){
  const {s,u,scale}=setup(V,r),x=u.x,z=u.z;let ef,ih;
  for(let i=0;i<40&&!ih;i++){u.x=x;u.z=z;u.cd=1e9;let ev=S.step(s,[]);for(const e of ev){if(e.type==='tower-fire'&&!ef)ef=e;if(e.type==='tower-impact'&&!ih)ih=e;}}
  assert(ef&&ih,JSON.stringify(r));assert.deepEqual(pos(ef.tx,ef.tz,scale),expected);assert.deepEqual(pos(ih.x,ih.z,scale),expected);
  assert.equal(ef.to,u.id);assert.equal(ih.to,u.id);full++;
 }
 results.push([r.case,r.target,r.dir,r.gap,...legacy.point,...expected,...fix.point,base.hit[0],fix.hit[0],fix.hit[5],fix.hit[6]]);
}
assert.equal(n,640);assert.equal(full,80);assert.equal(badOld,632);if(O)assert.equal(oldExact,640);
console.log(JSON.stringify({n,badOld,pointExact:n,stepGeometry:full,oldExact}));

let ticks=0,events=0;
if(B)for(const v of [72,73,74,75,76])for(const seed of [17,421]){
 const a=B.createSim({version:v,seed}),b=S.createSim({version:v,seed});
 for(let i=0;i<720;i++){let q=B.step(a),r=S.step(b);assert.deepEqual(q,r,[v,seed,i]);assert.deepEqual(a,b,[v,seed,i]);ticks++;events+=q.length;}
}
if(B)console.log(JSON.stringify({oldVersions:[72,73,74,75,76],ticks,events,exact:true}));
