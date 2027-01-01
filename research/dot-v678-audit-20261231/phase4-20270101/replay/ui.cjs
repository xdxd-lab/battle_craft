// Actual pinned record-ui.mjs handlers on DOM doubles + real worker_threads; not a browser.
const fs=require('node:fs'),assert=require('node:assert/strict'),{Worker}=require('node:worker_threads'),{createHash}=require('node:crypto');
const src=fs.readFileSync(process.argv[2],'utf8'),uiText=process.env.BC_TEST_UI||fs.readFileSync(process.argv[3],'utf8');
const blobId=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
assert.equal(blobId(src),'f6d534813a040eb8a8ad67a0be473a6380b99de8');assert.equal(blobId(uiText),'8573ab43a1b7330d7a4b98eb5007a0d36a6f5f31');
const patch=(s,a,b)=>{assert.equal(s.split(a).length,2);return s.replace(a,b)};
const sim=Function('self',src+';return ys')({});
const c={version:79,seed:17,bots:['N','W','E'],commands:[[1,0],[20,2]].map(([tick,index])=>({seat:'S',tick,type:'shop',index})),ticks:901};
const file=new Blob([JSON.stringify({...c,digest:sim(c).final})]);
const instrumented=patch(src,'o.tick%30===0&&i.push(wr(o))','o.tick%64===0&&o.tick<s&&self.postMessage({type:"progress",tick:o.tick,total:s});o.tick%30===0&&i.push(wr(o))');
const uiPatched=patch(uiText,'if (worker !== job) return;','if (worker !== job) return; if (data.type === "progress") { result.textContent="進度 "+data.tick+"/"+data.total; return; }');
function make(src,ui){
 let workers=[],texts=[],watch=()=>{};const node=()=>({style:{},textContent:'',scrollIntoView(){},addEventListener(key,cb){this[key]=cb}});
 const els=Object.fromEntries(['record-file','record-import','record-result','card'].map(k=>[k,node()]));
 let status='';Object.defineProperty(els['record-result'],'textContent',{get(){return status},set(v){status=v;texts.push(v);watch(v)}});
 const doc={getElementById:k=>els[k],documentElement:{dataset:{recordWorker:'pinned'}}};
 class Bridge{
 constructor(){this.w=new Worker("const{parentPort:p,workerData:s}=require('node:worker_threads');const self={postMessage:r=>p.postMessage(r)};Function('self',s)(self);p.once('message',file=>self.onmessage({data:file}));",{eval:true,workerData:src});workers.push(this);
 this.w.on('message',data=>this.onmessage?.({data}));this.w.on('error',()=>this.onerror?.());this.terminated=false;}
 postMessage(file){this.w.postMessage(file)}
 terminate(){this.terminated=true;this.w.terminate()}
 }
 Function('document','Worker',ui)(doc,Bridge);
 const button=els['record-import'],input=els['record-file'];
 function load(){input.files=[file];input.onchange()}
 function until(pred,act){return new Promise((res,rej)=>{let timer=setTimeout(()=>rej(Error('timeout '+status)),10000);watch=t=>{if(pred(t)){watch=()=>{};clearTimeout(timer);queueMicrotask(()=>res(t))}};act()})}
 return {workers,texts,button,els,load,until,status:()=>status};
}
(async()=>{
 let a=make(src,uiText);const stock=await a.until(t=>t.startsWith('驗證通過'),a.load);assert(!a.texts.some(t=>t.startsWith('進度 ')));
 let b=make(instrumented,uiText);const mix=await b.until(t=>t.startsWith('驗證未通過'),b.load);assert.match(mix,/undefined/);assert(b.workers[0].terminated);
 let c=make(instrumented,uiPatched);const paired=await c.until(t=>t.startsWith('驗證通過'),c.load);
 assert.equal(paired,stock);const progress=c.texts.filter(t=>t.startsWith('進度 '));assert.equal(progress.length,14);
 await c.until(t=>t==='進度 64/901',c.load);let obsolete=c.workers.at(-1);c.button.onclick();assert.equal(c.status(),'已取消驗證。');assert(obsolete.terminated);
 const restart=c.until(t=>t.startsWith('驗證通過'),c.load);obsolete.onmessage({data:{ok:false,message:'stale'}});assert(!c.status().includes('stale'));assert.equal(await restart,stock);
 c.els.card.click({target:{closest:()=>true}});assert.equal(c.status(),'');
 console.log(JSON.stringify({runtime:process.version,syntheticDOM:true,realWorker:true,stock,mixed:mix,paired,progress,cancelledAfter:64,staleIgnored:true,restarted:true,seatClickCleared:true},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
