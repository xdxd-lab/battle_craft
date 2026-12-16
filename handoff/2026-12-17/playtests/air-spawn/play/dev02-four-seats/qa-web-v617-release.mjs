import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {launch} from '../tools/browser.mjs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1'],{cwd:root});
let browser;
try{
 const port=await new Promise((ok,no)=>{server.once('error',no);server.stdout.on('data',d=>{const m=String(d).match(/port (\d+)/);if(m)ok(+m[1]);});});
 const local='http://127.0.0.1:'+port;
 const base=process.env.BC_PAGES_URL??local;
 const args=process.env.BC_CHROME_NO_SANDBOX==='1'?['--no-sandbox','--disable-dev-shm-usage']:[];
 browser=await launch({args});
 for(const [w,h,cols] of [[390,844,3],[844,390,5],[1280,800,5]]){
  const page=await browser.open(base+'/dev02-four-seats/battle_craft-v6-17.html#seed=11&quality=std',{stepped:true,w,h});
  try{
   await page.until("!!window.__dev02 && !!document.querySelector('[data-seat=N]')");
   await page.clickOn('[data-seat=N]');
   await page.eval('__step(2)');
   assert.equal(await page.eval('__dev02.snapshot().version'),37);
   const info=await page.eval(`(()=>{const shop=document.querySelector('#shop');return {columns:getComputedStyle(shop).gridTemplateColumns.split(' ').length,keys:Array.from(shop.querySelectorAll('button'),b=>b.getAttribute('aria-keyshortcuts')),names:Array.from(shop.querySelectorAll('button'),b=>b.textContent)}})()`);
   assert.equal(info.columns,cols);
   assert.equal(info.keys.length,15);
   assert.equal(await page.eval("document.querySelectorAll('#shop button[data-faction]').length"),15);
   await page.eval("document.querySelector('#opt-bars').click()");
   if(w===390){await page.eval('__step(2)');assert.equal(await page.eval('__dev02.display().bars'),false);
   assert.ok(await page.eval('__dev02.display().structureBarsDrawn')>0);}

   assert.equal(info.keys.join('').toLowerCase(),'1234567890-=jkl');
   for(const [i,name] of ['狂戰士','火蝙蝠','雷獸'].entries())assert.ok(info.names[cols+i].includes(name));
   assert.ok(info.names.findIndex(x=>x.includes('刺蛇'))<info.names.findIndex(x=>x.includes('飛螳')));
   const key=String(cols+1);
   await page.down(key);await page.up(key);await page.eval('__step(2)');
   assert.equal(await page.eval('__dev02.snapshot().seats.N.shopChoice'),12);
   await page.down(key);await page.up(key);await page.eval('__step(2)');
   assert.equal(await page.eval('__dev02.snapshot().seats.N.shopChoice'),-1);
   assert.deepEqual(page.errors.filter(e=>!e.includes('AudioContext')),[]);
   console.log(w,h,'WebGL ready, correct row and key, selection and cancellation passed');
  }finally{await page.close();}
 }
 for(const version of ['v6-16','v6-17']){
  const p=await browser.open(base+'/dev02-four-seats/battle_craft-'+version+'.html#seed=773&quality=std',{stepped:true,w:844,h:390});
  try{
   await p.until("!!window.__dev02 && !!document.querySelector('[data-seat=none]')");
   await p.eval("document.querySelector('[data-seat=none]').click()");
   const digest=await p.eval("(()=>{__step(90,250);return __dev02.digest()})()");
   assert.ok(digest);
   if(version==='v6-16') globalThis.baselineDigest=digest;
   else assert.deepEqual(digest,globalThis.baselineDigest);
  }finally{await p.close();}
 }
 console.log('v6-16/v6-17 same-seed observation digest matches');
 const gallery=await browser.open(base+'/dev02-four-seats/unit-art-gallery.html');
 try{
  await gallery.until("document.querySelectorAll('canvas').length>0");
  assert.deepEqual(gallery.errors,[]);
 }finally{await gallery.close();}
}finally{
 if(browser)await browser.close();
 server.kill();
}
