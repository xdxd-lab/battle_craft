const root={A:'/A/dev02-four-seats/',D:'/A/dev02-four-seats/',W:'/W/dev02-four-seats/',M:'/M/dev02-four-seats/'};
const H=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join(''),read=async u=>(await fetch(u,{cache:'no-store'})).json();
function exact(a,b){if(Object.is(a,b))return true;if(!a||!b||typeof a!=='object'||typeof b!=='object'||Object.getPrototypeOf(a)!==Object.getPrototypeOf(b))return false;const x=Reflect.ownKeys(a),y=Reflect.ownKeys(b);if(x.length!==y.length)return false;for(let k=0;k<x.length;k++)if(x[k]!==y[k]||!exact(a[x[k]],b[y[k]]))return false;return true;}
const eq=(a,b,m)=>{if(!exact(a,b)||JSON.stringify(a)!==JSON.stringify(b))throw Error(m)};
function ledger(s){const ids=new Set(),pending={};for(const u of s.units){if(ids.has(u.id))throw Error('duplicate active');ids.add(u.id);}for(const w of s.paidDeployments){if(!s.seats[w.seat].alive)throw Error('fallen pending');for(const u of w.units){if(ids.has(u.id)||u.seat!==w.seat)throw Error('duplicate pending');ids.add(u.id);pending[u.seat]=(pending[u.seat]||0)+1;}}
 for(const[k,v]of Object.entries(s.seats))if(v.paidUnits!==v.deployed+v.pendingDeployment+v.forfeitedDeployment||v.pendingDeployment!==(pending[k]||0))throw Error('paid ledger');}
async function input(label){
 const c=await read('/fixture/'+label),raw=await(await fetch('/state/'+label,{cache:'no-store'})).text();if(await H(raw)!==c.stateSHA)throw Error('snapshot integrity');const s=JSON.parse(raw);if(JSON.stringify(s)!==raw||s.tick!==c.tick||s.units.length!==c.live)throw Error('snapshot roundtrip');
 return {c,raw,s};
}
export async function parity(label){
 const {c,raw,s}=await input(label),eng=await Promise.all(['A','W','M'].map(x=>import(root[x]+'sim.mjs'))),states=[s,structuredClone(s),structuredClone(s)];
 for(let i=0;i<3;i++){if(eng[i].digest(states[i])!==c.stateFNV)throw Error('initial digest');ledger(states[i]);}
 let rows=[],events=0,transient=0;
 for(let i=0;i<120;i++){
  const ev=eng.map((x,j)=>x.step(states[j]));for(let j=1;j<3;j++){eq(states[j],s,'state '+s.tick);eq(ev[j],ev[0],'events '+s.tick);}states.forEach(ledger);
  events+=ev[0].length;transient+=ev[0].filter(x=>x.transient).length;
  rows.push({tick:s.tick,sha:await H(JSON.stringify(s)),eventSHA:await H(JSON.stringify(ev[0])),events:ev[0].length,live:s.units.length});
 }
 return {label,steps:120,events,transient,paidSeatArmChecks:121*12,orderedStateEventExact:true,digests:eng.map((x,j)=>x.digest(states[j])),rows};
}
export async function bench(label,arm){
 const {c,raw,s}=await input(label),S=await import(root[arm]+'sim.mjs'),ref=await read('/oracle/'+label);if(S.digest(s)!==c.stateFNV)throw Error('initial digest mismatch');
 let w=JSON.parse(raw);for(let i=0;i<100;i++)S.step(w);w=null;let times=[],live=[],events=[],start=performance.now();
 for(let i=0;i<120;i++){const t=performance.now(),e=S.step(s);times.push(performance.now()-t);events.push(e.length);live.push(s.units.length);}
 const wall=performance.now()-start,last=ref.at(-1),q=times.slice().sort((a,b)=>a-b),p=f=>q[Math.ceil(f*120)-1];
 if(s.tick!==last.tick||await H(JSON.stringify(s))!==last.sha||events.some((x,i)=>x!==ref[i].events)||live.some((x,i)=>x!==ref[i].live))throw Error('timing trajectory mismatch');
 return {label,arm,steps:120,warm:100,start:c.live,final:s.units.length,events:events.reduce((a,b)=>a+b,0),finalSHA:last.sha,finalDigest:S.digest(s),wallMs:wall,wallMsPer:wall/120,p50:p(.5),p95:p(.95),p99:p(.99),over33:times.filter(x=>x>1000/30).length,times,live};
}
