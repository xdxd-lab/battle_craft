import assert from 'node:assert/strict';
import {launch} from '../tools/browser.mjs';
const web=process.env.BC_QA_URL??'http://127.0.0.1:8828';
const trio=process.argv.includes('--v647'), base=process.argv.includes('--v646'), move=process.argv.includes('--v645'), cross=process.argv.includes('--v644');
const release=trio?'v6-47':base?'v6-46':move?'v6-45':cross?'v6-44':'v6-43', version=trio?65:base?64:move?63:cross?62:61;
const order=['狂戰士','異形蟲','火蝙蝠','雷獸','陸戰隊','刺蛇','重騎兵','破壞能','巨人','掠奪者','飛螳','死靈式戰機','斥候','末日巨獸戰巡艦','女武神飛彈艇','自殺蟲','海盜攻擊機','守護者飛螳'];
const b=await launch({args:['--no-sandbox','--disable-dev-shm-usage']});
const prelude=`let fake=1000;Object.defineProperty(performance,'now',{value:()=>fake});const step=__step;window.__step=(n=1,dt=33)=>{for(let i=0;i<n;i++){fake+=dt;step(1,dt)}};`;
const point=async(p,selector)=>p.eval(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
async function touch(p,from,to=from){
 await p.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...from,id:0}]});
 if(to!==from)await p.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...to,id:0}]});
 await p.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}
try{
 for(const [w,h,q,id] of [[390,844,'high','W'],[844,390,'std','S'],[1100,640,'high','N'],[320,600,'std','E']]){
  const p=await b.open(`${web}/dev02-four-seats/battle_craft-${release}.html#seed=421&orbit=earth&quality=${q}`,{w,h,stepped:true,prelude});
  try{
   await p.until("!!window.__dev02 && !!document.querySelector('#pick')");
   await p.clickOn('#pick [data-seat='+id+']');
   await p.eval('__step(1,34)');
   assert.equal(await p.eval('__dev02.record().version'),version);
   const config=await p.eval(`(()=>{
    const shop=document.querySelector('#shop'), its=[...shop.querySelectorAll('button')];
    const r=shop.getBoundingClientRect(),getBox=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height]};
    return {labels:its.map(b=>b.querySelector('b').textContent),keys:its.filter(x=>x.hasAttribute('aria-keyshortcuts')).length,
      cols:getComputedStyle(shop).gridTemplateColumns.split(' ').length,rows:getComputedStyle(shop).gridTemplateRows.split(' ').length,
      bounds:[r.x,r.y,r.right,r.bottom],points:its.map(getBox),world:__dev02.padModels().length,
      hud:document.querySelector('#v18-field-actions').getBoundingClientRect().bottom};
   })()`);
   assert.deepEqual(config.labels,order);assert.equal(config.keys,0);assert.equal(config.cols,5);assert.equal(config.rows,4);
   assert.equal(config.world,72);assert(config.bounds[0]>=0&&config.bounds[2]<=w&&config.bounds[3]<=h&&config.hud<=config.bounds[1]);
   for(let i=0;i<18;i++){
    const [x,y,width,height]=config.points[i];
    assert(x>=0&&y>=0&&x+width<=w+.05&&y+height<=h+.05,JSON.stringify(config));
    if(i>=5)assert(y>=config.points[i-5][1]+config.points[i-5][3], 'touch rows must not overlap');
   }
   assert.equal(await p.eval("document.elementFromPoint("+JSON.stringify(config.points[3][0]+config.points[3][2]/2)+","+JSON.stringify(config.points[15][1]+config.points[15][3]/2)+")?.closest('button')?.dataset.pad ?? null"),null);
   const a=await point(p,'#shop [data-pad="15"]'),b2=await point(p,'#shop [data-pad="16"]');
   await p.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
   // A touch dragged from one button to another and a direct hit on either empty grid slot are inert.
   await touch(p,a,b2);await p.eval('__step(1,34)');
   assert.equal(await p.eval('__dev02.record().commands.length'),0);
   const [tx,,tw]=config.points[3], [,ty,,th]=config.points[15];
   await touch(p,{x:tx+tw/2,y:ty+th/2});await p.eval('__step(1,34)');
   assert.equal(await p.eval('__dev02.record().commands.length'),0);
   for(const key of ['1','j','n','o','p']){await p.down(key);await p.up(key);}
   await p.eval('__step(1,34)');
   assert.equal(await p.eval('__dev02.record().commands.length'),0,'legacy and proposed shortcuts are absent');
   for(const i of [15,16,17]){
    const sel='#shop [data-pad="'+i+'"]';
    const t=await point(p,sel);await touch(p,t);await p.eval('__step(1,34)');
    assert.equal(await p.eval(`document.querySelector(${JSON.stringify(sel)}).getAttribute('aria-pressed')`),'true');
    await touch(p,t);await p.eval('__step(1,34)');
    assert.equal(await p.eval(`document.querySelector(${JSON.stringify(sel)}).getAttribute('aria-pressed')`),'false');
   }
   assert.deepEqual((await p.eval('__dev02.record().commands')).map(c=>[c.type,c.index]),[['shop',15],['shop',15],['shop',16],['shop',16],['shop',17],['shop',17]]);
   await p.send('Emulation.setTouchEmulationEnabled',{enabled:false});
   await p.eval("document.querySelector('#panel').open=true");
   const getCruiserDossier=()=>p.eval(`(()=>{
    const title=document.querySelector('#profile-name'), panel=document.querySelector('#dossier'), text=document.createRange();
    text.selectNodeContents(title);
    const rect=title.getBoundingClientRect();
    return {title:title.textContent, note:panel.querySelector('p').textContent,
      nav:panel.querySelector('[data-profile="battlecruiser"]').firstChild.textContent,
      fits:[...text.getClientRects()].every(r=>r.left>=rect.left-1&&r.right<=rect.right+1),
      rules:document.querySelector('#rules').textContent};
   })()`);
   await p.eval(`document.querySelector('[data-profile="battlecruiser"]').click()`);
   await p.eval('__step(1,34)');
   for(let i=0;i<3;i++){
    const cruiser=await getCruiserDossier();
    assert.equal(cruiser.title,'末日巨獸級戰鬥巡洋艦（Behemoth-class Battlecruiser）');
    assert(cruiser.note.startsWith('簡稱：末日巨獸戰巡艦。')&&cruiser.note.includes('Hyperion'));
    assert.equal(cruiser.nav,'末日巨獸戰巡艦');
    assert(cruiser.fits,'the long title fits within the dossier');
    assert(cruiser.rules.includes('末日巨獸戰巡艦')&&!cruiser.rules.includes('Behemoth-class'));
    if(i<2){
     await p.eval("document.querySelector('#opt-quality').click()");
     await p.eval('__step(1,34)');
    }
   }
   for(const [kind,label] of [['corsair','海盜攻擊機'],['goliath','巨人'],['zergling','異形蟲']]){
    await p.eval(`document.querySelector('[data-profile="${kind}"]').click()`);
    await p.eval('__step(1,34)');
    assert((await p.eval("document.querySelector('#profile-name').textContent")).includes(label),kind);
    assert(!(await getCruiserDossier()).note.includes('簡稱：末日巨獸戰巡艦'),kind);
   }
   assert.deepEqual(p.errors.filter(e=>!/favicon/i.test(e)),[]);
   if(process.env.BC_QA_SHOT&&w===390){
    await p.eval("document.querySelector('#panel').open=false");await p.eval('__step(1,34)');await p.shot(process.env.BC_QA_SHOT);
   }
   console.log(`${w}×${h}, ${q}, ${id}: order, geometry, dossiers, empty cells, taps, drags and no hotkeys`);
  }finally{await p.close();}
 }
}finally{await b.close();}
