from pathlib import Path
def sub(s,a,b):
 assert a in s,a
 return s.replace(a,b)
s=Path('kit/make.mjs').read_text()
for a,b in [('[117,853]','[2099,4007]'),('[320,900,1500]','[1500]'),('[50,5]','[50]'),('[0,50,100]','[0,100]'),("['front','mix']","['front']"),('results/cells.json','results/holdout-cells.json')]:s=sub(s,a,b)
Path('kit/holdout-make.mjs').write_text(s)
s=Path('kit/strict.mjs').read_text().replace('results/cells.json','results/holdout-cells.json').replace('results/strict.jsonl','results/holdout-strict.jsonl');Path('kit/holdout-strict.mjs').write_text(s)
s=Path('kit/worker.mjs').read_text().split(' let w=')[0]+""" let w=JSON.parse(raw);for(let j=0;j<100;j++)step(w);w=null;
 const times=[],walls=[],hashes=[],bcounts=[],blive=[];for(let k=0;k<5;k++){const z=JSON.parse(raw),ev=[],li=[],st=performance.now();
  for(let j=0;j<36;j++){let t=performance.now(),e=step(z);times.push(performance.now()-t);ev.push(e.length);li.push(z.units.length);}
  walls.push(performance.now()-st);hashes.push(await H(JSON.stringify(z)));bcounts.push(ev);blive.push(li);}
 for(let k=1;k<5;k++)if(hashes[k]!==hashes[0]||JSON.stringify(bcounts[k])!==JSON.stringify(bcounts[0])||JSON.stringify(blive[k])!==JSON.stringify(blive[0]))throw Error('identical reset diverges');
 const q=times.slice().sort((a,b)=>a-b),wall=walls.reduce((a,b)=>a+b,0);postMessage({steps:36,batches:5,avg:wall/180,wall,p50:q[89],p95:q[170],times,walls,finalSHA:hashes[0],evs:bcounts[0],live:blive[0]});}catch(e){postMessage({err:e.stack})}};"""
Path('kit/holdout-worker.mjs').write_text(s)
s=Path('kit/browser.mjs').read_text()
s=s.replace('results/cells.json','results/holdout-cells.json').replace("file='kit/worker.mjs'","file='kit/holdout-worker.mjs'").replace("results/timing-plan.json","results/holdout-plan.json")
i=s.index('const base=fields.filter');j=s.index('const seen=new Map()',i)
s=s[:i]+"""const plan=[];const base=fields.filter(c=>c.seed===2099);for(let rep=0;rep<6;rep++)for(let i=0;i<2;i++){const c=base[(i+rep)%2];const seed=rep<3?2099:4007;plan.push({rep,id:c.id.replace(/2099$/,String(seed)),order:perms[(rep+i)%3+(rep<3?0:3)]});}fs.writeFileSync('results/holdout-plan.json',JSON.stringify(plan));"""+s[j:]
i=s.index('try {for(const v of plan)');j=s.index('finally{fs.writeFileSync',i)
s=s[:i]+"""try{for(const v of plan){const o=by.get(v.id);for(const arm of [...(seen.has(v.id)?[]:['parity']),...v.order]){const bc=await launch({args});try{const p=await bc.open('http://127.0.0.1:'+srv.address().port+'/');let x=await p.eval('(async()=>{const w=new Worker("/worker.mjs",{type:"module"});try{return await new Promise((ok,no)=>{w.onmessage=e=>ok(e.data);w.onerror=e=>no(Error(e.message));w.postMessage('+JSON.stringify({id:v.id,arm,sh:o.sha})+');});}finally{w.terminate()}})()');if(x.err)throw Error(x.err);
 if(arm==='parity'){seen.set(v.id,x);fs.appendFileSync('results/holdout-parity.jsonl',JSON.stringify({id:v.id,...x})+'\\n')}else{const ref=seen.get(v.id);assert.equal(x.steps,36);assert.equal(x.batches,5);assert.equal(x.finalSHA,ref.finalSHA);assert.deepEqual(x.evs,ref.evs);assert.deepEqual(x.live,ref.live);fs.appendFileSync('results/holdout-timing.jsonl',JSON.stringify({id:v.id,rep:v.rep,arm,pos:v.order.indexOf(arm),...x})+'\\n')}assert.deepEqual(p.errors,[]);await p.close()}finally{await bc.close()}}console.log('holdout',v.id,v.rep)}}\n"""+s[j:]
s=s.replace("perms[(rep+i)%3+(rep<3?0:3)]","perms[(rep+base.indexOf(c))%3+(rep<3?0:3)]").replace('results/outside.json','results/holdout-outside.json')
Path('kit/holdout-browser.mjs').write_text(s)
