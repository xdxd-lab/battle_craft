import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createOrbitalPlate, orbitBeltMatrix, ORBIT_PERIOD_SECONDS, ORBITS, orbitTurnMatrix} from './orbital-background.mjs';

const close=(a,b)=>assert(Math.abs(a-b)<1e-10,[a,b].join(' ≠ '));
assert.equal(ORBIT_PERIOD_SECONDS.volcanic,240);
assert.equal(ORBIT_PERIOD_SECONDS.nebula,720);
for(const [w,h] of [[390,844],[844,390],[1280,720],[320,320],[2560,1080]]){
 for(const az of [0,.16,Math.PI/4,-.87,Math.PI/2,Math.PI]){
  const a=orbitBeltMatrix(w,h,az,.25,.97), b=orbitBeltMatrix(w,h,az,.25,-.03);
  close(a[2]-b[2],1);
  const ref=orbitTurnMatrix(w,h,az);
  for(const i of [0,1]) close(a[i],ref[i]*.25);
  assert.deepEqual(a.slice(3),ref.slice(3));
  for(const x of [0,1])for(const y of [0,1]){
   const v=a[3]*x+a[4]*y+a[5];
   assert(v>=-1e-12 && v<=1+1e-12);
  }
 }
}
const scene={},canvas={clientWidth:390,clientHeight:844},loads=[],disposals=[];
const texture=(tag,height=512,width=2048)=>({
 tag,image:{width,height},matrix:{
  elements:[],
  set(a,b,c,d,e,f,g,h,i){this.elements=[a,d,g,b,e,h,c,f,i];},
  toArray(){return [...this.elements];},
 },
 dispose(){disposals.push(tag);},
});
let failedBelt=false;
const plate=createOrbitalPlate(scene,canvas,{random:()=>0,followCamera:true,repeatWrap:1000,
 loadLoop:async(id,tier)=>{
  loads.push('loop:'+id+':'+tier);
  if(failedBelt)throw Error('asset failure');
  return tier==='std'?texture(id+'-lo'):texture(id+'-hi',1024,4096);
 },
 load:async(id,tier)=>{loads.push('still:'+id+':'+tier);return texture(id+'-still',512,512);},
});
await plate.apply('std');
assert.equal(plate.info().panoramic,true);
assert.equal(scene.background.wrapS,1000);
assert.equal(scene.background.matrixAutoUpdate,false);
assert.equal(plate.info().id,'earth');
const start=plate.info().uv;
plate.advance(60);
close(plate.info().phase,.25);
close(plate.info().uv[6],start[6]+.25);
assert.deepEqual(plate.info().uv.slice(0,6),start.slice(0,6));
plate.orient(Math.PI/2);
plate.fit();
close(plate.info().phase,.25);
await plate.apply('max');
close(plate.info().phase,.25);
assert.equal(plate.info().width,4096);
assert.equal(plate.info().tier,'max');
assert.equal(loads.length,2);
assert.deepEqual(disposals,['earth-lo']);
plate.advance(180);
close(plate.info().phase,0);
plate.advance(NaN);plate.advance(-1);
close(plate.info().phase,0);
plate.match('max'); // initial match retains the prepared scene
await plate.match('max'); // next match gets a different scene
assert.equal(plate.info().id,'volcanic');
close(plate.info().phase,0);
failedBelt=true;
await plate.apply('std');
assert.equal(plate.info().panoramic,false);
assert.equal(plate.info().failed,false);
const uv=plate.info().uv;
plate.advance(60);
assert.deepEqual(plate.info().uv,uv);
assert.deepEqual(loads,['loop:earth:std','loop:earth:max','loop:volcanic:max','loop:volcanic:std','still:volcanic:std']);
for(const id of ORBITS)for(const [tier,limit] of [['std',260000],['max',1000000]]){
 const data=readFileSync(new URL('orbit-art/'+id+'-loop-'+tier+'.webp',import.meta.url));
 assert(data.length>1000 && data.length<=limit,id+': '+tier+' byte budget');
 assert.equal(data.toString('ascii',0,4),'RIFF');
 assert.equal(data.toString('ascii',8,12),'WEBP');
}
const h50=readFileSync(new URL('battle_craft-v6-50.html',import.meta.url),'utf8');
const h51=readFileSync(new URL('battle_craft-v6-51.html',import.meta.url),'utf8');
assert.match(h50,/data-match="67"/);assert.match(h51,/data-match="67"/);
assert(!h50.includes('data-orbit-drift'));
assert.match(h51,/data-orbit-drift="true"/);
const dockCode=readFileSync(new URL('responsive-field-ui.js',import.meta.url),'utf8');
const mainCode=readFileSync(new URL('main.js',import.meta.url),'utf8');
assert.match(dockCode,/if\(trioShop\)dock\.dataset\.trioShop/);
assert.match(dockCode,/#v18-field-dock\[data-trio-shop\] > #shop \{\s*grid-template-columns:repeat\(5,minmax\(0,1fr\)\);\s*grid-template-rows:repeat\(4,minmax\(0,auto\)\)/);
assert.match(mainCode,/trioShop:TRIO_SHOP/);
console.log('v6-51: aspect, clockwise camera control, U wrap, cycle, quality continuity, fallback and asset budgets passed');

const h52=readFileSync(new URL('battle_craft-v6-52.html',import.meta.url),'utf8');
assert(!h51.includes('data-orbit-pace'));
assert.match(h52,/data-orbit-drift="true" data-orbit-pace="slow-ground"/);
assert.equal(h52,h51.replaceAll('v6-51','v6-52')
 .replace('data-orbit-drift="true"','data-orbit-drift="true" data-orbit-pace="slow-ground"')
 .replace('軌道環景與慢速循環','地表環景八分鐘一圈'));
for(const id of ORBITS)for(const slowGround of [false,true]){
 const p=createOrbitalPlate({},canvas,{fixed:id,slowGround,followCamera:true,repeatWrap:1000,
  loadLoop:async(_id,tier)=>tier==='std'?texture('lo'):texture('hi',1024,4096),
  load:async()=>{throw Error('unexpected fallback');}});
 const period=id==='nebula'?720:slowGround?480:240;
 await p.apply('std');
 assert.equal(p.info().period,period);
 p.advance(period/2);close(p.info().phase,.5);
 p.orient(Math.PI/2);
 await p.apply('max');close(p.info().phase,.5);
 const off=p.info().uv[6]-.5;
 p.advance(period/2);close(p.info().phase,0);close(p.info().uv[6],off);
}
console.log('v6-52: four live scene configurations, both quality tiers and historical pace passed');
