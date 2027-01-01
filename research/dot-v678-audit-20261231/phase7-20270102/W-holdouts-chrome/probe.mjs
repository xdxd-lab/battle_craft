import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';import {deserialize} from 'node:v8';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
const BASE=path.resolve('bc_phase7'),dir=BASE+'/terra-input',file=dir+'/BattleCraft_679_vs_W_研究診斷.html',sha=x=>createHash('sha256').update(x).digest('hex');
const selected=JSON.parse(fs.readFileSync(BASE+'/w_holdout/receipts/selected.json')).chosen;assert.equal(selected.length,2);assert.equal(sha(fs.readFileSync(file)),'7875c3236fc33845b72e0ddd2b0bf25617f364b5c9636e6ea110cb9a295b76c4');
const fixtures=selected.map((c,i)=>{let gz=fs.readFileSync(BASE+'/'+c.file);assert.equal(sha(gz),c.gzipSHA);let v=gunzipSync(gz);assert.equal(sha(v),c.v8SHA);let s=deserialize(v),text=JSON.stringify(s);assert.deepStrictEqual(JSON.parse(text),s);assert.equal(sha(text),c.stateSHA);assert.equal(s.tick,c.tick);assert.equal(s.units.length,c.live);return {id:'w_holdout_'+i,label:c.name,seed:c.seed,state:s,initialDigest:c.digest,portableSHA:sha(text),sourceSHA:c.gzipSHA,commands:[]};});
process.env.CHROME=BASE+'/browsers/chrome-headless-shell-linux64/chrome-headless-shell';
const {launch}=await import(pathToFileURL(BASE+'/current/tools/browser.mjs').href);
const results=[];
for (const fixture of fixtures) {
const browser=await launch({width:390,height:844,args:['--no-sandbox']});
try{
const p=await browser.open(pathToFileURL(file).href,{w:390,h:844});const f=fixture;
const init=await p.eval(`(()=>{let f=${JSON.stringify(f)}; FS[f.id]=f;__BC_AB.payload.fixtures.push(f);let o=document.createElement('option');o.value=f.id;o.textContent=f.label;document.querySelector('#fixture').append(o);return {id:f.id,n:f.state.units.length,stock:__BC_AB.engine('A1').digest(f.state),candidate:__BC_AB.engine('B').digest(f.state)}})()`);
assert.equal(init.stock,f.initialDigest);assert.equal(init.candidate,f.initialDigest);assert.equal(init.n,f.state.units.length);
await p.eval(`(()=>{document.querySelector('#fixture').value=${JSON.stringify(f.id)};document.querySelector('#rounds').value='3';document.querySelector('#mode').value='micro';document.querySelector('#run').click()})()`);
let last='',start=Date.now();while(Date.now()-start<10*60*1000){let s=await p.eval("({ready:!document.querySelector('#run').disabled,status:document.querySelector('#status').textContent})");if(last!==s.status){console.error(s.status);last=s.status}if(s.ready)break;await new Promise(r=>setTimeout(r,1500))}
let R=await p.eval('__BC_AB.getReport()');assert(R.complete,R.error);assert.equal(R.sets[0].trials.length,9);for(let t of R.sets[0].trials){assert.equal(t.final,R.parity[f.id].marks[t.n]);assert.equal(t.events,R.parity[f.id].counts[t.n]);assert.equal(t.n,120)}
assert.equal(p.errors.length,0);results.push({name:f.label,inputSHA:f.sourceSHA,portableSHA:f.portableSHA,init,report:R,errors:p.errors});fs.writeFileSync('/tmp/terra-holdouts-receipt.json',JSON.stringify({results,note:'Chrome159 file:// CPU0-3 pure sim; separate fresh browser per fixture; no commands; JSON round-trip exact; not CPU/FPS/phone'}));console.log(JSON.stringify({name:f.label,summary:R.summary,parity:{n:R.parity[f.id].n,events:R.parity[f.id].events,final:R.parity[f.id].final}}));
}finally{await browser.close()}
}
