import assert from 'node:assert/strict';
import {launch} from '../../tools/browser.mjs';
const base=(process.argv[2]??'http://127.0.0.1:8874').replace(/\/$/,'');

const prelude=`(()=>{let t=1000;Object.defineProperty(performance,'now',{value:()=>t});window.advanceTest=(n,ms)=>{while(n--){t+=ms;__step(1,ms)}};const W=window.Worker;window.workerUrls=[];window.Worker=class extends W{constructor(url,opts){super(url,opts);workerUrls.push(String(url))}}})();`;
const load=async(p,text)=>{await p.eval(`(()=>{const d=new DataTransfer;d.items.add(new File([${JSON.stringify(text)}],'match.json'));const input=document.querySelector('#record-file');input.files=d.files;input.dispatchEvent(new Event('change'))})()`);await p.until("document.querySelector('#record-result').textContent.includes('驗證通過')",30000)};
const args=process.argv.slice(3), seats=args.length?args:['S','N','W','E'];let prev;
for(const [ver,seat] of [[72,'S'],...seats.map(s=>[73,s])]){
 const browser=await launch({args:JSON.parse(process.env.BC_CHROME_ARGS??'[]')});
 try{
 const p=await browser.open(base+'/dev02-four-seats/battle_craft-v6-'+ver+'.html#seed=177&quality=std',{stepped:true,prelude,w:390,h:844});
 try{
  await p.until("!!window.__dev02 && !!document.querySelector('[data-seat]')",30000);await p.eval('advanceTest(2,34)');await p.clickOn('[data-seat="'+seat+'"]');
  const sel=k=>'button[data-tower-kind="'+k+'"]', props=k=>p.eval(`(()=>{let b=document.querySelector(${JSON.stringify(sel(k))});return [b.disabled,b.dataset.affordable,b.textContent,b.getAttribute('aria-label')]})()`);
  for(const kind of ['photon','spore']){
    for(let i=0;i<100 && (await props(kind))[1]!=='true';i++)await p.eval('advanceTest(3,400)');
    assert.equal((await props(kind))[1],'true');await p.clickOn(sel(kind));await p.eval('advanceTest(2,34)');
    const ui=await props(kind);assert.equal(ui[0],ver===73); if(ver===73){assert.match(ui[2],/已購買/);assert.match(ui[3],/無法再購/);}
  }
  assert.equal((await props('photon'))[0],ver===73);assert.equal((await props('sunken'))[0],false);
  const record=await p.eval(`(()=>{const r=__dev02.record(),s=__dev02.snapshot();return JSON.stringify({...r,ticks:s.tick,digest:__dev02.digest()})})()`);
  assert.equal(JSON.parse(record).version,ver===72?73:74);
  await load(p,record);if(ver===72)prev=record;else await load(p,prev);
  assert.match(await p.eval('workerUrls[0]'),new RegExp('v6'+ver+'\\.worker'));
  console.log(JSON.stringify({ver,seat,photon:await props('photon'),spore:await props('spore'),sunken:await props('sunken'),errors:p.errors}));assert.deepEqual(p.errors,[]);
 }finally{}
 }finally{await browser.close()}
}
