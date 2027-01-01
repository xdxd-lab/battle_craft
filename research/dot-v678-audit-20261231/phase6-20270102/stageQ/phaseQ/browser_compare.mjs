import * as A from '/A/dev02-four-seats/sim.mjs';import * as Q from '/Q/dev02-four-seats/sim.mjs';
const hex=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),a=>a.toString(16).padStart(2,'0')).join('');
function same(x,y,p='$'){if(Object.is(x,y))return;if(!x||!y||typeof x!=='object'||typeof y!=='object'||Object.getPrototypeOf(x)!==Object.getPrototypeOf(y))throw Error(p+' value/type');const a=Reflect.ownKeys(x),b=Reflect.ownKeys(y);if(a.length!==b.length)throw Error(p+' keys');for(let i=0;i<a.length;i++){if(a[i]!==b[i])throw Error(p+' key order');same(x[a[i]],y[b[i]],p+'.'+String(a[i]));}}
export async function test(label){
 const oracle=await (await fetch('/oracle/'+label)).json(),raw=await(await fetch('/fixture/'+label)).text(),a=JSON.parse(raw),q=JSON.parse(raw);
 if(A.step===Q.step||A.createSim===Q.createSim||a===q)throw Error('alias');if(await hex(JSON.stringify(a))!==oracle.initial.state)throw Error('start digest');
 let firstNode=null,events=0,trans=0,completed=0;for(let i=0;i<120;i++){const o=oracle.rows[i],cmd=i===0?oracle.commands:[],ea=A.step(a,structuredClone(cmd)),eq=Q.step(q,structuredClone(cmd));same(ea,eq);same(a,q);const st=JSON.stringify(a),et=JSON.stringify(ea);if(st!==JSON.stringify(q)||et!==JSON.stringify(eq))throw Error('ordered JSON '+a.tick);
 const x=await hex(st),y=await hex(et);if(!firstNode&&(x!==o[0]||y!==o[1]||ea.length!==o[2]))firstNode={tick:a.tick,i:i+1,stateMatch:x===o[0],eventsMatch:y===o[1],stateChrome:x,stateNode:o[0],eventsChrome:y,eventsNode:o[1]};events+=ea.length;trans+=ea.filter(e=>e.transient).length;completed++;}
 return {label,completed,events,transient:trans,firstNode,initial:oracle.initial,stock:A.digest(a),Q:Q.digest(q),node:oracle.final,userAgent:navigator.userAgent,comparison:'in-Chrome Object.is including signed zero, own keys & order; plus ordered JSON; Node boundary ordered JSON SHA per step'};
}
