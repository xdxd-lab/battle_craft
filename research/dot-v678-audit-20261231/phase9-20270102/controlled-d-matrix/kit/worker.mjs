const H=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x))),x=>x.toString(16).padStart(2,'0')).join('');
self.onmessage=async({data:{id,arm,sh}})=>{try{
 const raw=await(await fetch('/i/'+id)).text();if(await H(raw)!==sh)throw Error('fixture bytes');
 const root=arm==='D'?'D':'A',{step}=await import('/'+root+'/dev02-four-seats/sim.mjs');
 const s=JSON.parse(raw),t0=s.tick;if(arm==='parity'){const b=JSON.parse(raw),dstep=(await import('/D/dev02-four-seats/sim.mjs')).step;const evs=[],live=[];let events=0;
  for(let j=0;j<36;j++){const a=step(s),d=dstep(b);if(JSON.stringify(s)!==JSON.stringify(b)||JSON.stringify(a)!==JSON.stringify(d))throw Error('state or event difference '+j);evs.push(a.length);live.push(s.units.length);events+=a.length;}return postMessage({finalSHA:await H(JSON.stringify(s)),events,evs,live,steps:s.tick-t0});}
 let w=JSON.parse(raw);for(let j=0;j<60;j++)step(w);w=null;
 const times=[],evs=[],live=[];let st=performance.now();for(let j=0;j<36;j++){const a=performance.now(),e=step(s),b=performance.now();times.push(b-a);evs.push(e.length);live.push(s.units.length);}const wall=performance.now()-st;
 const q=times.slice().sort((a,b)=>a-b),p=v=>q[Math.ceil(v*q.length)-1];
 postMessage({finalSHA:await H(JSON.stringify(s)),evs,live,wall,avg:wall/36,p50:p(.5),p95:p(.95),times,steps:s.tick-t0});}catch(e){postMessage({err:e.stack})}};
