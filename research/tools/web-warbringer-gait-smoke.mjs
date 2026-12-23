// Run against a local HTTP checkout or the Pages root. CHROME names your browser.
// Uses only real page controls. The clock is deterministic so V67 and V68 can
// be compared at identical game ticks. This is correctness QA, not an FPS test.
import assert from 'node:assert/strict';
import { launch } from '../../tools/browser.mjs';
const base=(process.argv[2]??'http://127.0.0.1:8768').replace(/\/$/,'');
const browser=await launch({args:JSON.parse(process.env.BC_CHROME_ARGS??'[]')});
const prelude=`(()=>{let t=1000;Object.defineProperty(performance,'now',{value:()=>t});
  window.advanceTest=(n,ms,frame=ms)=>{for(let i=0;i<n;i++){t+=ms;__step(1,frame)}};
  const gl=WebGL2RenderingContext.prototype,shaders=new WeakSet,progs=new WeakSet;
  let shader=gl.shaderSource,attach=gl.attachShader,use=gl.useProgram;
  window.gaitUses=0;gl.shaderSource=function(s,src){if(src.includes('attribute vec2 bcCrawlerWave;'))shaders.add(s);return shader.call(this,s,src)};
  gl.attachShader=function(p,s){if(shaders.has(s))progs.add(p);return attach.call(this,p,s)};
  gl.useProgram=function(p){if(progs.has(p))gaitUses++;return use.call(this,p)};
})();`;
try{
const rows=[];
for(const [ver,quality,w,h,seat] of [[67,'std',390,844,'S'],[68,'std',390,844,'S'],[68,'high',960,600,'N']]){
 const p=await browser.open(base+'/dev02-four-seats/battle_craft-v6-'+ver+'.html#seed=17&orbit=city&quality='+quality,{stepped:true,prelude,w,h});
 try{
  await p.until("!!window.__dev02 && !!document.querySelector('[data-seat]')",30000);
  await p.eval('advanceTest(2,34)');await p.clickOn('[data-seat="'+seat+'"]');
  const pad=await p.eval("Array.from(document.querySelectorAll('#shop [data-pad]')).find(e=>e.textContent.includes('掠奪者')).dataset.pad");
  await p.clickOn('#shop [data-pad="'+pad+'"]');
  for(let k=0;k<8;k++)await p.eval('advanceTest(5,400)');
  const info=await p.eval(`(()=>{const i=__dev02.info(),s=__dev02.snapshot();return {tick:s.tick,format:s.version,seed:__dev02.record().seed,digest:__dev02.digest(),count:i.drawn.warbringer,shadersUsed:gaitUses,quality:__dev02.quality().active,triangles:i.triangles,calls:i.calls}})()`);
  assert.equal(info.format,69);assert.equal(info.quality,quality);assert(info.count>=12,JSON.stringify(info));assert.equal(info.shadersUsed>0,ver===68,JSON.stringify(info));
  await p.eval(`(()=>{const orig=HTMLAnchorElement.prototype.click;let download;HTMLAnchorElement.prototype.click=function(){if(this.download){download=fetch(this.href).then(r=>r.blob());return}orig.call(this)};try{document.querySelector('#save').click()}finally{HTMLAnchorElement.prototype.click=orig}return download.then(blob=>{const d=new DataTransfer;d.items.add(new File([blob],'game.json'));const input=document.querySelector('#record-file');input.files=d.files;input.dispatchEvent(new Event('change'));return true;})})()`);
  await p.until("document.querySelector('#record-result').textContent.includes('驗證通過')",30000);assert.deepEqual(p.errors,[]);
  if(seat==='S'&&ver===68)for(const field of ['tick','digest','format','count','triangles','calls'])assert.deepEqual(info[field],rows[0][field],field);
  rows.push(info);console.log(JSON.stringify({ver,seat,...info}));
  if(ver===68 && seat==='S'){
   await p.clickOn('#framing');await p.eval('advanceTest(1,0,16)');
   const atlas=await p.eval('__dev02.warbringerGait()');assert(atlas.atlas&&atlas.static&&!atlas.buffers);
   await p.clickOn('#framing');await p.eval('advanceTest(1,0,16)');
   assert.equal(await p.eval('__dev02.warbringerGait().buffers'),4);
   for(let i=0;i<40 && !(await p.eval('__dev02.warbringerGait().count>=60'));i++)await p.eval('advanceTest(3,400,16)');
   const qualify=await p.eval('__dev02.warbringerGait()');assert(qualify.count>=60&&!qualify.limited,JSON.stringify(qualify));
   await p.eval('advanceTest(7,0,55)');assert.equal(await p.eval('__dev02.warbringerGait().limited'),false);
   await p.eval('advanceTest(1,0,55)');const limited=await p.eval('__dev02.warbringerGait()');assert(limited.static&&limited.limited&&!limited.buffers);
   const before=await p.eval('gaitUses');await p.eval('advanceTest(3,0,55)');assert.equal(await p.eval('gaitUses'),before);
   console.log(JSON.stringify({atlas,qualify,limited,staticShaderCalls:0}));
  }
 }finally{await p.close()}
}
}finally{await browser.close()}
