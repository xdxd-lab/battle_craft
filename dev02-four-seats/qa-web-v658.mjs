import assert from 'node:assert/strict';
import {launch} from '../tools/browser.mjs';
import {corePos} from '../dev05-layout/layout.mjs';
import {dimFor} from './sim.mjs';

const root=process.env.BC_ROOT ?? 'http://127.0.0.1:8658/dev02-four-seats/';
const browser=await launch();
const fonts=['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','textAlign','whiteSpace'];
const seats=['E','W','S','N'];
const results={};
try {
 for(const [w,h] of (process.env.BC_QA_DESKTOP_ONLY ? [[1280,800]] : [[390,844],[320,610],[844,390],[1280,800]])){
  const baseline={}, current={};
  for(const [version, table] of [[57,baseline],[58,current]]){
   const p=await browser.open(root+`battle_craft-v6-${version}.html#seed=7&quality=std`,
    {w,h,stepped:true,prelude:`localStorage.setItem('battle_craft.dev02.display','{"music":0,"sfx":0}')`});
   try {
    await p.until('!!window.__dev02 && !!document.querySelector("[data-seat=N]")');
    for(const id of seats){
     await p.clickOn(`[data-seat=${id}]`);
     await p.until(`__dev02.view() === 'seat:${id}' && __dev02.mode() === 'play'`);
     await p.eval('__step(3,100)');
     const take=()=>p.eval(`(() => {
       const dock=document.querySelector('#v18-field-dock'), r=e=>e.getBoundingClientRect();
       const buttons=[...dock.querySelectorAll('#v18-field-actions button,#shop button')];
       const info=b=>[b,...b.querySelectorAll('b,strong,small,i')].map(n=>{
        const s=getComputedStyle(n); return [n.textContent.trim(),...(${JSON.stringify(fonts)}).map(k=>s[k])];
       });
       const center=__dev02.screen(0,0,0), core=__dev02.screen(...${JSON.stringify(corePos(id,dimFor(67)))},0);
       const top=r(dock).top, stage=r(document.querySelector('#stage'));
       const css=buttons.map(b=>parseFloat(getComputedStyle(b).minHeight));
       return {fonts:buttons.map(info), count:buttons.length, css, heights:buttons.map(b=>r(b).height),
        hits:buttons.every(b=>{const v=r(b);return document.elementFromPoint((v.left+v.right)/2,(v.top+v.bottom)/2)?.closest('button')===b}),
        fits:buttons.every(b=>{const v=r(b);return [...b.querySelectorAll('b,strong,small')].every(e=>{const s=r(e);return s.bottom<=v.bottom+.5 && s.top>=v.top-.5})}),
        top, stage:stage.height, center:center[1], core:core[1], gap:top-center[1], ownGap:top-core[1] };
      })()`);
     const personal=await take();
     await p.clickOn('#view');
     await p.eval('__step(10,100)');
     const team=await take();
     for(const x of [personal,team]){
      assert.equal(x.count,24);
      assert(x.hits,`${w}x${h} v${version} ${id}: button center blocked`);
      assert(x.fits,`${w}x${h} v${version} ${id}: clipped text`);
      assert.equal(x.stage,h);
     }
     table[id]={personal,team};
     await p.clickOn('#again');
     await p.until('__dev02.mode()==="menu"');
    }
    assert.deepEqual(p.errors,[]);
   } finally {await p.close()}
  }
  const [upper,lower]=w>h?[h<=350?24.8:h<=560?28:31.2,h<=470?24:33.6]:h<=680?[27.2,33.6]:[31.2,33.6];
  for(const id of seats)for(const mode of ['personal','team']){
   const v=current[id][mode],b=baseline[id][mode];
   assert.deepEqual(v.fonts,b.fonts,`${id} ${mode}: official font or labels changed`);
   v.css.forEach((px,i)=>assert(Math.abs(px-(i<6?upper:lower))<.02,`unexpected minimum ${i}: ${px}`));
  }
  const brief=t=>Object.fromEntries(seats.map(id=>[id,Object.fromEntries(['personal','team'].map(m=>{
   const v=t[id][m], round=n=>Math.round(n*100)/100;
   return [m,{dockTop:round(v.top),mapCenter:round(v.center),centerGap:round(v.gap),ownCoreGap:round(v.ownGap),
    upper:[...new Set(v.heights.slice(0,6).map(round))],lower:[...new Set(v.heights.slice(6).map(round))]}];
  }))]));
  results[`${w}x${h}`]={baseline:brief(baseline),current:brief(current)};
  console.log(JSON.stringify({viewport:`${w}x${h}`,...results[`${w}x${h}`]}));
  for(const mode of ['personal','team']){
   const v=seats.map(id=>current[id][mode].top);
   assert(Math.max(...v)-Math.min(...v)<.25,`${w}x${h} ${mode}: seat dock height differs`);
  }
 }
} finally {await browser.close()}
