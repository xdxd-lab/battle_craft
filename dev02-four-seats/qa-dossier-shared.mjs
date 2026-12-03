import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {launch} from '../tools/browser.mjs';

const cwd=fileURLToPath(new URL('../',import.meta.url));
const server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1'],{cwd,stdio:['ignore','pipe','ignore']});
const args=process.env.BC_CHROME_NO_SANDBOX==='1'?['--no-sandbox','--disable-dev-shm-usage']:[];
const prelude=`(() => {
  const read=WebGL2RenderingContext.prototype.readPixels;
  const encode=HTMLCanvasElement.prototype.toBlob;
  window.__holdPortrait=false;
  window.__heldPortrait=null;
  HTMLCanvasElement.prototype.toBlob=function(cb,...args){
    const hold=window.__holdPortrait;
    return encode.call(this,blob=>{
      if(hold)window.__heldPortrait=()=>cb(blob);
      else cb(blob);
    },...args);
  };
  window.__syncRead=0;
  WebGL2RenderingContext.prototype.readPixels=function(...args){
    if(ArrayBuffer.isView(args[6]))window.__syncRead++;
    return read.apply(this,args);
  };
  const ctx=HTMLCanvasElement.prototype.getContext;
  window.__context=new Set();
  HTMLCanvasElement.prototype.getContext=function(kind,...opt) {
    if(/^webgl/.test(kind))window.__context.add(this);
    return ctx.call(this,kind,...opt);
  };
})()`;
const browser=await launch({args});
const port=await new Promise((ok,no)=>{server.once('error',no);server.stdout.on('data',d=>{
  const m=String(d).match(/port (\d+)/);if(m)ok(+m[1]);
});});
const root=(process.env.BC_PAGES_URL??`http://127.0.0.1:${port}`)+'/dev02-four-seats/';
const path=process.env.BC_DOSSIER_ENTRY??'battle_craft-v6-20.html';
const newFinish=path==='battle_craft-v6-21.html';
const ready="!!window.__dev02 && !!document.querySelector('[data-seat=none]')";
const start="document.querySelector('[data-seat=none]').click()";
const sel=kind=>`document.querySelector('[data-profile="${kind}"]').click()`;
const spin="document.querySelector('.shared-dossier button').click()";
const info='__dev02.dossier()';
const testState=x=>`(()=>{__step(1);return ${info}.state==='${x}';})()`;
const contexts=page=>page.eval('__context.size');
const toggleQuality="document.querySelector('#opt-quality').click()";
const openPanel="document.querySelector('#panel').open=true";
const closePanel="document.querySelector('#panel').open=false";
const assertErrors=page=>assert.deepEqual(page.errors.filter(e=>!e.includes('AudioContext')),[]);
try{
  for(const [w,h] of (process.env.BC_REDUCED_ONLY?[]:[[390,844],[844,390],[1280,800]])){
    const page=await browser.open(root+path+'#seed=477&quality=std',{w,h,stepped:true,prelude});
    try {
      await page.until(ready);
      await page.eval(start+';'+openPanel+';'+sel('battlecruiser')+';__step(4)');
      assert.equal((await page.eval(info)).state,'poster');
      assert.equal((await page.eval(info)).preloadCount,0);
      assert.equal((await page.eval(info)).composited,0);
      await page.until("document.querySelector('#dossier img').naturalWidth===480");
      assert.equal(await contexts(page),1);
      assert.equal(await page.eval('__syncRead'),0);
      const still=await page.eval("document.querySelector('#dossier img').src");
      await page.eval(toggleQuality+';__step(4)');
      // In stepped mode a <4 ms idle deadline cannot retry until the next frame.
      await page.until(newFinish?`(__step(1),${info}.preloadCount===1)`:`${info}.preloadCount===1`);
      assert.equal((await page.eval(info)).state,'poster');
      assert.equal((await page.eval(info)).composited,0);
      assert.equal(await contexts(page),1);
      assert.equal(await page.eval("document.querySelector('#dossier img').src"),still);
      await page.eval(sel('battlecruiser'));
      assert.equal((await page.eval(info)).state,'loading');
      await page.until(testState('live'));
      const live=await page.eval(info);
      assert.equal(live.stillPaint.kind,'battlecruiser');
      assert.ok(live.stillPaint.time < live.lastMeshRender.time, 'one ordinary portrait frame before the live model');
      assert.ok(live.triangleCount>0&&live.size[0]<=384&&live.size[1]<=192&&live.paint);
      assert.equal(await contexts(page),1);
      assert.equal(await page.eval("document.querySelector('#panel').classList.contains('shared-dossier-window')"),true);
      await page.eval(spin+';__step(2)');
      assert.equal((await page.eval(info)).state,'paused');
      const paused=await page.eval(info);
      await page.eval('__step(4)');
      assert.equal((await page.eval(info)).rendered,paused.rendered);
      assert.equal((await page.eval(info)).angle,paused.angle);
      await page.eval("const orbit=document.querySelector('.shared-dossier-orbit');orbit.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));__step(2)");
      assert.notEqual((await page.eval(info)).angle,paused.angle);
      await page.eval(spin+';__step(4)');
      assert.equal((await page.eval(info)).state,'live');
      if(process.env.BC_DOSSIER_SCREENSHOT)await page.shot(`/tmp/bc-v620-${w}x${h}.png`);
      if(h<500) {
        await page.eval("const infoPanel=document.querySelector('#panel');infoPanel.scrollTop=0;infoPanel.dispatchEvent(new Event('scroll'));__step(1)");
        assert.equal((await page.eval(info)).state,'poster');
        await page.eval(sel('battlecruiser')+';__step(3)');
        assert.equal((await page.eval(info)).state,'live');
      }
      await page.eval(toggleQuality+';__step(4)');
      assert.equal((await page.eval(info)).state,'poster');
      assert.equal((await page.eval(info)).size,null);
      assert.equal(await page.eval("document.querySelector('#panel').classList.contains('shared-dossier-window')"),false);
      // Hold one completed encoding across a unit switch. Its earlier
      // result must not overwrite the latest selection.
      await page.eval("window.__holdPortrait=true;"+sel('dragoon')+';__step(1)');
      await page.until("!!window.__heldPortrait",40000);
      await page.eval(sel('hydralisk')+";window.__holdPortrait=false;window.__heldPortrait()");
      await page.eval("new Promise(resolve=>setTimeout(resolve,40))");
      assert.notEqual(await page.eval("document.querySelector('#dossier img').dataset.stillUnit"),'dragoon');
      await page.eval('__step(1)');
      await page.until("document.querySelector('#dossier img').dataset.stillUnit==='hydralisk'",40000);
      assert.equal(await page.eval("document.querySelector('#dossier').dataset.unit"),'hydralisk');
      await page.eval(toggleQuality+';'+sel('battlecruiser')+';'+closePanel+';__step(4)');
      assert.equal((await page.eval(info)).state,'poster','close during loading must not reveal live content');
      await page.clickOn('#panel-title');
      await page.until(testState('live'));
      assert.equal(await contexts(page),1);
      assertErrors(page);
      console.log(w,h,'equal static portrait; one WebGL context; idle prepare once; loading, live, pause, rotate, clip and close; triangle count',live.triangleCount);
    } finally {await page.close();}
  }
  const page=await browser.open(root+path+'#seed=477&quality=high',{w:390,h:844,stepped:true,prelude:prelude+`;(() => {
    const fn=window.matchMedia.bind(window);window.matchMedia=q=>q==='(prefers-reduced-motion: reduce)'?Object.assign(new EventTarget(),{matches:true}):fn(q);
  })()`});
  try {
    await page.until(ready);await page.eval(start+';'+openPanel);
    const kinds=['marine','dragoon','mutalisk','hydralisk','archon','wraith','battlecruiser','scout','scourge','guardian','valkyrie','warbringer','zealot','firebat','ultralisk'];
    const tri={};
    for (const kind of kinds){
      await page.eval(sel(kind));
      try { await page.until(testState('paused')); }
      catch (err) {
        console.error(kind,await page.eval(info),await page.eval("({match:matchMedia('(prefers-reduced-motion: reduce)').matches,panel:document.querySelector('#panel').getBoundingClientRect().toJSON(),slot:document.querySelector('.shared-dossier').getBoundingClientRect().toJSON(),hidden:document.hidden,open:document.querySelector('#cover').hidden})"),page.errors);
        throw err;
      }
      const view=await page.eval(info);
      tri[kind]=view.triangleCount;assert.ok(tri[kind]>0);
      assert.equal(view.stillPaint.kind,kind);
      assert.ok(view.stillPaint.time<view.lastMeshRender.time);
    }
    assert.equal(await contexts(page),1);
    assertErrors(page);
    console.log('Every public roster entry uses shared context; reduced motion starts stationary:',JSON.stringify(tri));
    const hasLossExtension=await page.eval("!!document.querySelector('#stage').getContext('webgl2').getExtension('WEBGL_lose_context')");
    if (hasLossExtension) {
      await page.eval("document.querySelector('#stage').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()");
      await page.until("(__step(1),__dev02.dossier().state==='poster' && !document.querySelector('#panel').classList.contains('shared-dossier-window'))");
      console.log('Context loss returns to static and removes the cutout');
    }
  } finally {await page.close();}
  async function digestFor(entry){
    const page=await browser.open(root+entry+'#seed=477&quality=high',{stepped:true,prelude});
    try {
      await page.until(ready);await page.eval(start+';'+openPanel+';'+sel('battlecruiser'));
      await page.eval('__step(2,16.67)');await page.eval('__step(18,16.67)');
      assertErrors(page);
      return await page.eval("(({calls,triangles})=>({calls,triangles,digest:__dev02.digest(),tick:__dev02.snapshot().tick} ))(__dev02.info())");
    } finally {await page.close();}
  }
  const baseline=newFinish?'battle_craft-v6-20.html':'battle_craft-v6-19.html';
  const previous=await digestFor(baseline);
  const current=await digestFor(path);
  assert.deepEqual(previous,current);
  console.log(baseline,path,'matched live simulation digest and world renderer counters:',current.digest);
} finally{await browser.close();server.kill();}
