import fs from 'node:fs';import path from 'node:path';import v8 from 'node:v8';import {gunzipSync} from 'node:zlib';import {pathToFileURL} from 'node:url';import {fileURLToPath} from 'node:url';import {fork} from 'node:child_process';import {performance} from 'node:perf_hooks';import assert from 'node:assert/strict';
const F={'1500':'F79_seed193_natural_26146_live1500','1169':'v678_natural97late25000','1201':'v678_mixedLegal1200','929':'v678_legal900','325':'holdout-seed20270101'},self=fileURLToPath(import.meta.url),args=process.argv.slice(2),armPath={A:'current',D:'current',W:'phase4/witness',C:'phase4/cols'};
if(args[0]==='worker'){
 const S=await import(pathToFileURL(path.resolve(armPath[args[1]],'dev02-four-seats/sim.mjs')));let s,c,raw,done=0,evs=0;
 process.on('message',m=>{if(m.type==='load'){const file=F[m.label];raw=gunzipSync(fs.readFileSync('fixtures/'+file+'.v8.gz'));let w=v8.deserialize(raw);c=/legal/i.test(file)?Object.values(w.seats).filter(q=>Number.isInteger(q.shopChoice)&&q.shopChoice>=0).map(q=>({seat:q.id,type:'shop',index:q.shopChoice})):[];for(let i=0;i<100;i++)S.step(w,i===0?c:[]);w=null;process.send({ok:true})}
 else if(m.type==='reset'){s=v8.deserialize(raw);done=0;evs=0;process.send({ok:true,start:S.digest(s)})}
 else if(m.type==='step'){const a=process.cpuUsage(),t=performance.now(),times=[];for(let j=0;j<m.n;j++){let t0=performance.now();evs+=S.step(s,done===0?c:[]).length;done++;times.push(performance.now()-t0)}const end=performance.now(),b=process.cpuUsage(a);process.send({cpuMs:(b.user+b.system)/1000,wallMs:end-t,stepMs:times,tick:s.tick,live:s.units.length,evs});}
 else if(m.type==='end')process.send({evs,digest:S.digest(s),steps:done});});process.send({ready:true});
}else{
 const labels=args.slice(1);const repeats=Number(args[0]||2),arms=['A','W','C','D'],p={},quiet='phase4/quiet.until',batches=8,chunk=15,tag=process.env.BC_TAG||'quiet';
 fs.writeFileSync(quiet,String(Date.now()+12*60000));
 const once=(cp,kind,action)=>new Promise((res,rej)=>{const h=x=>{clean();res(x)},he=(c,s)=>{clean();rej(Error('child '+c+' '+s))};function clean(){cp.off(kind,h);cp.off('exit',he)}cp.once(kind,h);cp.once('exit',he);if(action)action()});
 const send=async(a,m)=>{let cp=p[a];cp.kill('SIGCONT');try{return await once(cp,'message',()=>cp.send(m));}finally{cp.kill('SIGSTOP');}};
 try {
 for(const a of arms){p[a]=fork(self,['worker',a],{stdio:['ignore','inherit','inherit','ipc']});await once(p[a],'message');p[a].kill('SIGSTOP');}
 for(const label of labels){for(const a of arms)await send(a,{type:'load',label});
  for(let r=0;r<repeats;r++){const id=label+'-'+tag+'-'+r;let starts=[];for(const a of arms)starts.push((await send(a,{type:'reset'})).start);assert.equal(new Set(starts).size,1);const rows=[];
   for(let j=0;j<batches;j++){const offset=(r*3+j)%4,ord=j%2===r%2?arms:arms.slice().reverse();const results={};
    for(let k=0;k<4;k++){let a=ord[(offset+k)%4];results[a]=await send(a,{type:'step',n:chunk});}
    assert.equal(new Set(Object.values(results).map(x=>x.tick+'/'+x.live+'/'+x.evs)).size,1);
    rows.push({j,results});
   }
   const receipts={};for(const a of arms)receipts[a]=await send(a,{type:'end'});assert.equal(new Set(Object.values(receipts).map(x=>x.digest+'/'+x.evs)).size,1);
   const o={label,replicate:r,tag,node:process.version,dedicatedByAffinity:process.env.BC_CORES||'unspecified',arms:armPath,chunk,batches,starts,receipts,rows};fs.writeFileSync('phase4/receipts/'+id+'.switch.json',JSON.stringify(o)+'\n');console.log(id,Object.fromEntries(arms.map(a=>[a,rows.reduce((s,row)=>s+row.results[a].cpuMs,0)/120])));
  }
 }
 }finally{for(const cp of Object.values(p)){cp.kill('SIGCONT');cp.kill('SIGTERM');}fs.writeFileSync(quiet,'0');}
}
