import assert from 'node:assert/strict';
import {launch} from '../tools/browser.mjs';
import {corePos, seatById} from '../dev05-layout/layout.mjs';
import {dimFor} from './sim.mjs';

const root=process.env.BC_ROOT ?? 'http://127.0.0.1:8659/dev02-four-seats/';
const browser=await launch();
const profiles=[
 {w:980,h:2040,sw:390}, {w:980,h:2040,sw:414}, {w:390,h:844}, {w:320,h:610},
 {w:844,h:390}, {w:1280,h:800},
];
// Layout assertions do not need the GPU to rasterize the arena. Full rendering
// remains available for a screenshot or high-quality follow-up.
const noRaster = process.env.BC_QA_RENDER ? '' :
 `for (const t of [WebGLRenderingContext, WebGL2RenderingContext]) {
   for (const n of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements']) {
     if (t.prototype[n]) t.prototype[n]=function(){};
   }
 }`;
const dim=dimFor(67);
function corePoints(seat){
 const [cx,cz]=corePos(seat,dim), [dx,dz]=seatById(seat).dir, pts=[[cx,cz,0]];
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8,x=Math.cos(a)*dim.corePlatformRadius,z=Math.sin(a)*dim.corePlatformRadius;
  const excess=dim.coreOuterCut==null?0:Math.max(0,x*dx+z*dz-dim.coreOuterCut);
  pts.push([cx+x-dx*excess,cz+z-dz*excess,0],[cx+Math.cos(a)*3.1,cz+Math.sin(a)*3.1,7.6]);
 }
 return pts;
}
const take=async (p,seat)=>p.eval(`(() => {
 const dock=document.querySelector('#v18-field-dock'), r=e=>e.getBoundingClientRect();
 const buttons=[...dock.querySelectorAll('#v18-field-actions button,#shop button')];
 const rangeRects=e=>{const rng=document.createRange();rng.selectNodeContents(e);return [...rng.getClientRects()]};
 const panel=document.querySelector('#panel'), masks=[dock,rFor('#msg'),rFor('#bar'),...(!panel.open?[panel]:[])].map(r);
 function rFor(id){return document.querySelector(id)}
 const core=(${JSON.stringify(corePoints(seat))}).map(([x,z,y])=>__dev02.screen(x,z,y));
 const obstructions=core.flatMap(([x,y])=>[
  ...((x<0||y<0||x>innerWidth||y>innerHeight)?['viewport']:[]),
  ...masks.flatMap((b,i)=>x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom?[['dock','notice','toolbar','dossier'][i]]:[])
 ]);
 const clear=obstructions.length===0;
 return {view:__dev02.view(),framing:__dev02.framing(),elevation:__dev02.cameraElevation?.(),clear,obstructions:[...new Set(obstructions)],
  coreBottom:Math.max(...core.map(x=>x[1])), scale:Number(getComputedStyle(dock).getPropertyValue('--field-ui')),
  dock:r(dock).top,stage:r(document.querySelector('#stage')).height,center:__dev02.screen(0,0,0),
  buttons:buttons.map(b=>{
   const box=r(b), name=b.querySelector('b,strong'), price=b.querySelector('small'), n=r(name), p=r(price),
    ns=getComputedStyle(name),ps=getComputedStyle(price), nameRects=rangeRects(name), priceRects=rangeRects(price);
   return {label:name.textContent,price:price.textContent,font:parseFloat(ns.fontSize),sub:parseFloat(ps.fontSize),
    line:parseFloat(ns.lineHeight),subLine:parseFloat(ps.lineHeight),
    typography:[ns.fontFamily,ns.fontWeight,ns.textAlign,ps.fontFamily,ps.fontWeight,ps.whiteSpace],
    size:[box.x,box.y,box.width,box.height,parseFloat(getComputedStyle(b).minHeight)],
    hit:document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)?.closest('button')===b,
    distinct:n.bottom<=p.top+.1 && n.top>=box.top-1 && p.bottom<=box.bottom+1,
    rangeFits:[...nameRects,...priceRects].every(z=>z.left>=box.left-1&&z.right<=box.right+1&&z.top>=box.top-1&&z.bottom<=box.bottom+1),
    maxOverlap:Math.max(0, ...nameRects.flatMap(a=>priceRects.map(z=>Math.min(a.bottom,z.bottom)-Math.max(a.top,z.top)))),
    nameLines:new Set(nameRects.map(z=>z.top)).size};
  })};
})()`);
const approx=(a,b,message,tolerance=.03)=>assert(Math.abs(a-b)<tolerance,`${message}: ${a} != ${b}`);
try {
 for(const {w,h,sw} of (process.env.BC_QA_FIRST_ONLY ? profiles.slice(0,1) : profiles)){
  const tables=[];
  for(const version of [58,59]){
   const p=await browser.open(root+`battle_craft-v6-${version}.html#seed=7&quality=std`,{w,h,stepped:true,
    prelude:noRaster+`localStorage.setItem('battle_craft.dev02.display','{"music":0,"sfx":0}');`+(sw?`Object.defineProperty(screen,'width',{value:${sw}});Object.defineProperty(screen,'height',{value:1000});Object.defineProperty(visualViewport,'scale',{value:${sw/w}});`:'')});
   const table=[];
   try {
    if(sw) await p.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
    await p.until('!!window.__dev02 && !!document.querySelector("[data-seat=N]")');
    for(const id of ['E','W','S','N']){
     await p.clickOn(`[data-seat=${id}]`);await p.until(`__dev02.view()==='seat:${id}' && __dev02.mode()==='play'`);
     await p.eval('__step(3,100)'); table.push(await take(p,id));
     await p.clickOn('#view');await p.eval('__step(8,100)');table.push(await take(p,id));
     await p.clickOn('#again');await p.until('__dev02.mode()==="menu"');
    }
    assert.deepEqual(p.errors,[]);
   } finally {await p.close()}
   tables.push(table);
  }
  const [old,now]=tables, flag=`${w}×${h}${sw?'→'+sw:''}`;
  const scale=sw?Math.min(2.38,w/sw):1;
  for(let i=0;i<now.length;i++){
   const b=old[i],a=now[i], tag=`${flag} ${a.view}`;
   approx(a.scale,scale,tag+' scale');
   assert.equal(a.buttons.length,24);
   assert.equal(a.framing,'near');
   assert.equal(a.view,b.view);
   approx(a.dock,b.dock,tag+' dock');
   approx(a.stage,b.stage,tag+' stage');
   const personal=a.view.startsWith('seat:');
   approx(a.elevation,personal?55:49,tag+' angle',.01);
   if(personal) assert(a.clear,`${tag}: own tower obscured by ${a.obstructions} (base ${a.coreBottom}, dock ${a.dock}, old ${b.coreBottom})`);
   else a.center.forEach((x,j)=>approx(x,b.center[j],tag+' team map center',.3));
   for(let j=0;j<24;j++){
    const was=b.buttons[j], x=a.buttons[j], key=tag+' '+x.label;
    assert.equal(x.label,was.label);
    assert.equal(x.price,was.price);
    assert.deepEqual(x.typography,was.typography);
    assert(x.hit && x.distinct && (sw ? x.rangeFits : x.rangeFits===was.rangeFits),`${key}: clipped text or blocked control ${JSON.stringify(x)}`);
    // DOM glyph rectangles can include leading/descenders, even in v6-58.
    // Require no more overlap relative to the line size than the baseline.
    assert(x.maxOverlap<=(sw ? 0.75 : was.maxOverlap+.01),`${key}: colliding text ${JSON.stringify(x)}`);
    const title=Math.max(11,Math.min(11*scale,(Math.min(540*scale,w-20*scale)/5-10)/7));
    approx(x.font,title,key+' title font');
    approx(x.sub,was.sub*scale,key+' secondary font');
    for(const field of ['line','subLine']) approx(x[field],17*scale-7,key+' '+field);
    if(sw) assert.equal(x.nameLines,1,key+' wraps at compressed desktop width');
    x.size.forEach((px,k)=>approx(px,was.size[k],key+' box '+k,.13));
   }
  }
  const f=now[0].buttons, name=f.find(x=>x.label==='末日巨獸戰巡艦');
  assert(name);
  console.log(JSON.stringify({profile:flag,scale,upper:f[0].size[3],lower:f[6].size[3],font:f[6].font,secondary:f[6].sub,line:f[6].line,longNameLines:name.nameLines,seats:4,views:2,hitTargets:24,personal:now[0].elevation,team:now[1].elevation}));
 }
} finally {await browser.close()}
