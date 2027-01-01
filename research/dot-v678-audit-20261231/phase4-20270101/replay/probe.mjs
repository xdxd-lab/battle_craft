// Isolated Node audit; never modify the pinned worker or production UI.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {Worker} from 'node:worker_threads';
const src=readFileSync(process.argv[2],'utf8');
const sha=(x)=>createHash('sha256').update(x).digest('hex');
assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0').update(src).digest('hex'),'f6d534813a040eb8a8ad67a0be473a6380b99de8');
const engine=process.release.name+' '+process.version+' V8 '+process.versions.v8+' '+process.platform+' '+process.arch;
const api=(source,chunk,self={})=>Function('self','chunk',source+';return {boot:qr,step:Gl,hash:wr,run:ys,verify:vs,file:self.onmessage}')(self,chunk);
function once(s,from,to){assert.equal(s.split(from).length,2);return s.replace(from,to)}
const stock=api(src);
let opt=once(src,'function vs(e){','async function vs(e,ctx){');
opt=once(opt,'Jr(s,0,Wl)','Jr(s,0,ctx.limit)');
opt=once(opt,'}=ys(t);if(d.tick','}=await chunk(t,ctx);if(d.tick');
opt=once(opt,'if(!Jr(s,0,ctx.limit))','if(ctx.extended&&o!==79)return Ce("version","Extended replay is F79 only");if(!Jr(s,0,ctx.limit))');
opt=once(opt,'return Ce("ticks",','return ctx.extended?Ce("ticks","Extended range 0..108000"):Ce("ticks",');
async function workerMain(){
 const {parentPort:p,workerData:d}=await import('node:worker_threads');
 const engine=process.release.name+' '+process.version+' V8 '+process.versions.v8+' '+process.platform+' '+process.arch;
 if(d.extended&&d.expectedEngine!==engine){p.postMessage({type:'result',r:{ok:false,code:'engine'}});return}
 let raw;let api;
 async function chunk(record,ctx){
   const state=api.boot(record),log=[],marks=[];let i=0,next=ctx.stride;
   while(state.mode==='play'&&state.tick<record.ticks){
     const now=[];while(i<record.commands.length&&record.commands[i].tick===state.tick+1)now.push(record.commands[i++]);
     for(const e of api.step(state,now))if(!e.transient)log.push(e);
     if(ctx.audit&&state.tick%30===0)marks.push(api.hash(state));
     if(state.tick===next&&state.tick<record.ticks&&state.mode==='play'){
       p.postMessage({type:'progress',tick:state.tick,total:record.ticks});
       const cmd=await new Promise(res=>p.once('message',res));
       if(cmd!=='continue')throw Object.assign(Error('cancelled'),{cancelTick:state.tick});
       next+=ctx.stride;
     }
   }
   const final=api.hash(state);if(ctx.audit)raw={state,log,marks,final,events:api.hash(log)};
   return {state,log,final};
 }
 const self={postMessage:r=>p.postMessage({type:'result',r})};api=Function('self','chunk',d.src+';return {boot:qr,step:Gl,hash:wr,verify:vs,file:self.onmessage}')(self,chunk);
 if(d.stock){await api.file({data:new Blob([d.json])});return}
 try{
   let r=await api.verify(d.json,{limit:d.extended?108000:54000,extended:d.extended===true,audit:d.audit,stride:d.stride});
   p.postMessage({type:'result',r,raw});
 }catch(e){if(e.cancelTick)p.postMessage({type:'cancelled',tick:e.cancelTick});else throw e}
}
const output={engine,bundleSha256:sha(src),tests:[],boundary:[],errors:[]};
let sessions=0;
function run(json,opts={}){
 ++sessions;return new Promise((resolve,reject)=>{
 const {extended=false,audit=false,stride=2048,cancel=false,hard=false,stock=false,expectedEngine=engine}=opts;
 const w=new Worker('('+workerMain.toString()+')().catch(e=>{console.error(e);process.exitCode=1})',{eval:true,workerData:{json,src:stock?src:opt,extended,expectedEngine,audit,stride,stock}});
 const progress=[];let result;let killing=false;
 const timer=setTimeout(()=>{w.terminate();reject(Error('deadline'))},120000);
 w.on('message',m=>{if(killing)return;if(m.type==='progress'){
 assert(m.tick>(progress.at(-1)??0)&&m.tick<m.total);progress.push(m.tick);
 if(hard){killing=true;w.terminate()}else w.postMessage(cancel?'cancel':'continue')
 }else {assert(!result);result=m}});
 w.on('exit',c=>{clearTimeout(timer);if(killing)return resolve({type:'hard-stop',progress});if(c||!result)reject(Error('worker exit '+c));else resolve({...result,progress})});
 w.on('error',e=>{clearTimeout(timer);reject(e)})
 })}
const base={version:79,seed:1077,bots:[],commands:[]};
const ctrl=(type,tick,args={})=>({seat:'S',tick,type,...args});
for(const [name,record] of [
 ['zero',{...base,ticks:0}],['one',{...base,ticks:1}],
 ['legacy',{...base,version:18,ticks:65,commands:[ctrl('stop',1)]}],
 ['paid-and-combat',{...base,seed:17,bots:['N','W','E'],ticks:901,commands:[ctrl('shop',1,{index:0}),ctrl('shop',20,{index:2})]}],
 ['same-tick-toggle',{...base,ticks:300,commands:[ctrl('shop',1,{index:0}),ctrl('shop',1,{index:0})]}],
 ['long-idle',{...base,ticks:54001}]
 ]){
 const ref=stock.run(record),fixed={...record,digest:ref.final},j=JSON.stringify(fixed);
 assert.equal(ref.state.tick,record.ticks,'ended unexpectedly '+name);
 const packaged=await run(j,{stock:true});
 const cand=await run(j,{extended:record.version===79,audit:true,stride:name==='long-idle'?4096:32});
 assert.deepEqual(cand.raw,ref);assert(cand.r.ok);
 if(name==='long-idle'){assert.equal(packaged.r.code,'ticks');const implicit=await run(j);assert.equal(implicit.r.code,'ticks');
   const missing=await run(j,{extended:true,expectedEngine:'unavailable'});assert.equal(missing.r.code,'engine');
   output.boundary.push({ticks:54001,stock:packaged.r.code,noOpt:implicit.r.code,explicit:cand.r.actual,engineMismatch:missing.r.code});
 }else assert.deepEqual(cand.r,packaged.r);
 output.tests.push({name,ticks:ref.state.tick,digest:ref.final,eventDigest:ref.events,count:ref.log.length,marks:ref.marks.length,progress:cand.progress,types:Object.fromEntries([...new Set(ref.log.map(x=>x.type))].map(t=>[t,ref.log.filter(x=>x.type===t).length]))});
}
const r54000={...base,ticks:54000};r54000.digest=stock.run(r54000).final;const s54=await run(JSON.stringify(r54000),{stock:true});assert(s54.r.ok);output.boundary.push({ticks:54000,stock:s54.r.actual});
const long={...base,ticks:54001,digest:'00000000'};
for(const [name,j,options,expected] of [
 ['malformed','{',{},'json'],['unknown-key',JSON.stringify({...long,x:0}),{extended:true},'format'],
 ['bad-command',JSON.stringify({...long,commands:[ctrl('shop',2,{index:999})]}),{extended:true},'command'],
 ['extended-ceiling',JSON.stringify({...long,ticks:108001}),{extended:true},'ticks'],
 ['old-extended',JSON.stringify({...long,version:78}),{extended:true},'version'],
 ['digest-change',JSON.stringify({...long,ticks:7}),{},'mismatch']
 ]){let z=await run(j,options);assert.equal(z.r.code,expected);assert.equal(z.progress.length,0);output.errors.push([name,z.r.code])}
const cc=await run(JSON.stringify(long),{extended:true,cancel:true,stride:64});assert.deepEqual(cc,{type:'cancelled',tick:64,progress:[64]});
const hard=await run(JSON.stringify(long),{extended:true,hard:true,stride:64});assert.deepEqual(hard,{type:'hard-stop',progress:[64]});
const retry=await run(JSON.stringify({...base,ticks:1,digest:output.tests[1].digest}));assert(retry.r.ok);
output.cancel={cooperative:cc,terminated:hard,restarted:retry.r.actual};output.sessions=sessions;console.log(JSON.stringify(output,null,2));
