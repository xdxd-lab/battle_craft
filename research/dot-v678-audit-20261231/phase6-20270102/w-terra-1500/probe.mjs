import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
const BASE=path.resolve('bc_perf_next'),file=BASE+'/ab-w/BattleCraft_679_vs_W_研究診斷.html';
process.env.CHROME=BASE+'/browsers/chrome-headless-shell-linux64/chrome-headless-shell';
const {launch}=await import(pathToFileURL(BASE+'/current/tools/browser.mjs').href);
const browser=await launch({width:390,height:844,args:['--no-sandbox']});
try {
const p=await browser.open(pathToFileURL(file).href,{w:390,h:844});
await p.eval("(()=>{document.querySelector('#fixture').value='1500';document.querySelector('#rounds').value='3';document.querySelector('#mode').value='micro';document.querySelector('#run').click()})()");
let last='',start=Date.now();while(Date.now()-start<10*60*1000){let r=await p.eval("({ready:!document.querySelector('#run').disabled,status:document.querySelector('#status').textContent})");if(last!==r.status){console.error(r.status);last=r.status}if(r.ready)break;await new Promise(r=>setTimeout(r,1500))}
const R=await p.eval('__BC_AB.getReport()');
assert(R.complete,R.error);assert.equal(R.sets[0].trials.length,9);for(let t of R.sets[0].trials){assert.equal(t.final,R.parity['1500'].marks[t.n]);assert.equal(t.events,R.parity['1500'].counts[t.n]);assert.equal(t.n,120)}
assert.equal(p.errors.length,0);
const receipt={...R,errors:p.errors,transport:'file://',note:'cloud headless Chrome 159, taskset CPUs 0-3, pure sim only; not real mobile FPS'};
fs.writeFileSync('/tmp/terra-w-receipt.json',JSON.stringify(receipt));
console.log(JSON.stringify({summary:R.summary,parity:R.parity['1500'],trials:R.sets[0].trials.map(t=>({round:t.round,arm:t.arm,step:t.step,events:t.events,final:t.final,initialUnits:t.initialUnits,endingUnits:t.endingUnits}))}));
} finally {await browser.close()}
