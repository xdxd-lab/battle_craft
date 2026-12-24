import fs from 'node:fs';
import assert from 'node:assert/strict';
import {launch} from '../../tools/browser.mjs';
import * as S from '../../dev02-four-seats/sim.mjs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const dir=fileURLToPath(new URL('../../dev02-four-seats/',import.meta.url)),fixture=dir+'/qa-v674-browser-fixture.tmp.html',shim=dir+'/qa-v674-browser-sim.tmp.mjs';
const root=(process.env.BC_ORIGIN??'http://127.0.0.1:8877')+'/dev02-four-seats';
const bcIndex=S.padsFor(75).findIndex(q=>q.kind==='battlecruiser');
const fixtures=JSON.parse(fs.readFileSync(dir+'/qa-air-placement-source-v670.json')).fixtures;
const blockers=fixtures.find(q=>q[1]==='battlecruiser'&&q[7].length===7)[6].map(q=>q.slice(0,2));
// Only this local test page imports the fixture adapter. The actual release
// entry and production simulation contain no writable test hook.
fs.writeFileSync(fixture,fs.readFileSync(dir+'/battle_craft-v6-74.html','utf8').replace('"./sim.mjs": "./sim.mjs?v=674"','"./sim.mjs": "./qa-v674-browser-sim.tmp.mjs?v=674"'));
fs.writeFileSync(shim,`export * from './sim.mjs?fixture-base=674';
import * as S from './sim.mjs?fixture-base=674';
import * as L from '../dev05-layout/layout.mjs';
import {unitStats} from './roster.mjs';
import {weaponScaleFor} from './combat-reach.mjs';
export function createSim(opts){
 const st=S.createSim(opts),owner=S.SEAT_IDS.find(id=>!opts.bots.includes(id)),d=S.dimFor(opts.version);
 if(!owner)return st;
 const seat=st.seats[owner], i=${bcIndex}, [x,z]=S.padWorld(owner,i,d);
 seat.gold=500;seat.shopChoice=-1;Object.assign(seat.commander,{x,z});
 const [rx,rz]=L.seatById(owner).dir,r=L.spawnRadial(owner,d),px=weaponScaleFor(opts.version),ids=new Set;
 for(const [dx,dz] of ${JSON.stringify(blockers)}){
   const u={...unitStats('guardian',opts.version),id:++st.serial,seat:owner,team:seat.team,kind:'guardian',x:rx*r+dx*px,z:rz*r+dz*px,cd:1e9,lat:0,target:null,foe:0,dx:0,dz:0};
   ids.add(u.id);st.units.push(u);
 }globalThis.__fixtureClear=()=>{st.units=st.units.filter(u=>!ids.has(u.id));};
 return st;
}`);
let browser;
try{
 browser=await launch({args:['--no-sandbox','--disable-dev-shm-usage','--no-zygote']});
 if(!process.argv.includes("--fixture")){
 // Actual v6-74 release entry via HTTP without any fixture shim.
 const page=await browser.open(root+'/battle_craft-v6-74.html#seed=17&quality=std',{stepped:true,w:390,h:844});
 await page.until("!!window.__dev02 && !!document.querySelector('[data-seat]')");
 assert.equal(await page.eval("document.documentElement.dataset.match"),'75');await page.clickOn('[data-seat="N"]');
 assert.equal(await page.eval('__dev02.mode()'),'play');assert.equal(await page.eval('__dev02.snapshot().version'),75);
 assert.match(await page.eval("document.getElementById('rules').textContent"),/已付部隊保留待發/);
 assert.equal(await page.eval("document.querySelector('#v18-field-pending').hidden"),true);
 await page.clickOn('#shop button[data-pad="0"]');await page.eval('__step(160)');
 const r=await page.eval("({ ...__dev02.record(),ticks:__dev02.snapshot().tick,digest:__dev02.digest() })");
 assert.equal(r.version,75);assert(r.commands.length);assert(r.ticks>0);
 const verdict=await page.eval(`new Promise((resolve,reject)=>{const w=new Worker('./verify-record-v674.worker.mjs',{type:'module'});w.onerror=reject;w.onmessage=e=>{resolve(e.data);w.terminate()};w.postMessage(new Blob([JSON.stringify(${JSON.stringify(r)})]));})`);
 assert(verdict.ok,JSON.stringify(verdict));console.log(JSON.stringify({actualRelease:r.version,ticks:r.ticks,commands:r.commands.length,verdict,errors:page.errors}));assert.deepEqual(page.errors,[]);
 } else {
 // Same renderer, UI and purchase path but pre-positioned source fixture on
 // each seat. This creates a known 7/10 partial arrival, then clears blockers.
 for(const [who,w,h] of [[process.env.SEAT??'N',+(process.env.WIDTH??390),+(process.env.HEIGHT??844)]]){
  const p=await browser.open(root+'/qa-v674-browser-fixture.tmp.html#seed=17&quality=std',{stepped:true,w,h});
  await p.until("!!window.__fixtureClear || !!document.querySelector('[data-seat]')");
  await p.clickOn(`[data-seat="${who}"]`);await p.until("!!window.__fixtureClear && __dev02.mode()==='play'");
  await p.eval(`(()=>{globalThis.__arrivalMutations=[];const e=document.querySelector('#shop button[data-pad="${bcIndex}"]'),s=document.querySelector('#reinforcement-status');const o=new MutationObserver(rs=>{for(const r of rs)__arrivalMutations.push({id:r.target.id,old:r.oldValue,attr:r.attributeName});});o.observe(e,{attributes:true,attributeOldValue:true,attributeFilter:['data-reinforcement-pulse']});o.observe(s,{attributes:true,attributeOldValue:true,attributeFilter:['hidden']});})()`);
  await p.clickOn('#shop button[data-pad="'+bcIndex+'"]');
  for(let k=0;k<8;k++){await p.eval('__step(1)');if(await p.eval(`__dev02.snapshot().seats['${who}'].buys`))break;}
  const info=await p.eval(`(()=>{
   const st=__dev02.snapshot(),seat=st.seats['${who}'],el=document.querySelector('#v18-field-pending');
   const rect=o=>{const r=o.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}};
   const pub=o=>o&&!o.hidden?rect(o):null;
   return {pending:seat.pendingDeployment,deployed:seat.deployed,paid:seat.paidUnits,spent:seat.spent,
     badge:el.textContent,hidden:el.hidden,box:rect(el),amount:pub(document.querySelector('#v18-core-minerals')),status:pub(document.querySelector('#v18-field-shop-status')),
     pulse:document.querySelector('#shop button[data-pad="${bcIndex}"]').hasAttribute('data-reinforcement-pulse'),
     feedback:document.querySelector('#reinforcement-status').textContent,msg:document.querySelector('#msg').textContent,
     feedbackHidden:document.querySelector('#reinforcement-status').hidden,mutations:__arrivalMutations,pointerEvents:getComputedStyle(el).pointerEvents,
     shop:rect(document.querySelector('#shop')),dock:rect(document.querySelector('#v18-field-dock'))}
  })()`);
  assert.equal(info.paid,10,[who,info]);assert.equal(info.spent,500);assert.equal(info.deployed,7,[who,info]);assert.equal(info.pending,3);assert.equal(info.hidden,false);assert.equal(info.badge,'待發 3');assert(info.mutations.some(m=>m.attr==='data-reinforcement-pulse'&&m.old===null)&&info.mutations.some(m=>m.id==='reinforcement-status'&&m.attr==='hidden'),JSON.stringify(info));assert.match(info.feedback,/× 7/);assert.match(info.msg,/空位釋出後逐批進場/);assert(!info.msg.includes('補彈'));assert.equal(info.pointerEvents,'none');
  for(const a of [info.amount,info.status,info.shop])if(a)assert(!(a.l<info.box.r&&a.r>info.box.l&&a.t<info.box.b&&a.b>info.box.t),JSON.stringify({who,box:info.box,a}));
  assert(info.box.l>=info.dock.l-1&&info.box.r<=info.dock.r+1);
  if(process.env.SHOTS)await p.shot(path.join(process.env.SHOTS,'bc674-pending-'+who+'.png'));
  // User cancels only further purchases, then free space.
  await p.clickOn('#shop button[data-pad="'+bcIndex+'"]');await p.eval('__fixtureClear();__step(12)');
  const end=await p.eval(`(()=>{const s=__dev02.snapshot(),v=s.seats['${who}'];return {deployed:v.deployed,pending:v.pendingDeployment,spent:v.spent,badgeHidden:document.querySelector('#v18-field-pending').hidden,log:__dev02.log().filter(e=>e.type==='deploy'&&e.seat==='${who}')}})()`);
  assert.equal(end.deployed,10,JSON.stringify(end));assert.equal(end.pending,0);assert.equal(end.spent,500);assert(end.badgeHidden);
  assert.deepEqual(p.errors,[]);console.log(JSON.stringify({seat:who,w,h,info,end,errors:p.errors}));
 }
 }
}finally{
 if(browser)await browser.close();
 // Local test artifacts only; never included in the release tree.
 fs.unlinkSync(fixture);fs.unlinkSync(shim);
}
