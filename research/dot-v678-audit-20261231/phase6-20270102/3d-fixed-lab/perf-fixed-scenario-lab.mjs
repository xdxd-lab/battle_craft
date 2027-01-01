// Fixed F79 scenario for an isolated renderer lab; no network or rendering import.
// The caller supplies its own pinned sim module, and receives a fresh state.
const ok=(c,m)=>{if(!c)throw Error(m)};
const clone=x=>structuredClone(x);
const kinds=new Set(['goal','dir','stop','shop','tower','special','repair']);
const seats=new Set(['N','W','S','E']);
// JSON digest alone does not distinguish -0, NaN/Infinity, undefined/hole or alias.
// This seal keeps the JSON insertion order plus an explicit anomaly path list.
export function exactSeal(value){
  const seen=new WeakMap(),path=[],anomalies=[];
  function scan(v){
    if(v===undefined){anomalies.push([path.slice(),'undefined']);return}
    if(typeof v==='number'){if(Object.is(v,-0))anomalies.push([path.slice(),'-0']);else if(!Number.isFinite(v))anomalies.push([path.slice(),String(v)]);return}
    if(v===null||typeof v==='string'||typeof v==='boolean')return;
    ok(typeof v==='object','unsupported state scalar');
    if(seen.has(v)){anomalies.push([path.slice(),'alias',seen.get(v)]);return}
    seen.set(v,path.slice());
    const array=Array.isArray(v),proto=Object.getPrototypeOf(v);
    ok(array?proto===Array.prototype:(proto===Object.prototype||proto===null),'unsupported state prototype');
    if(proto===null)anomalies.push([path.slice(),'null-prototype']);
    const keys=Object.keys(v),own=Reflect.ownKeys(v);
    ok(own.length===keys.length+(array?1:0),'hidden or symbol state property');
    if(array){
      for(const k of keys)ok(/^(0|[1-9][0-9]*)$/.test(k)&&+k<v.length,'non-index array key');
      for(let i=0;i<v.length;i++){path.push(i);if(Object.hasOwn(v,i))scan(v[i]);else anomalies.push([path.slice(),'hole']);path.pop()}
    }else for(const k of keys){path.push(k);scan(v[k]);path.pop()}
  }
  scan(value);return JSON.stringify(value)+'\n'+JSON.stringify(anomalies);
}
export async function prepareFixedScenario(sim,fixture,{steps=300,hashText=null,progress=()=>{},yieldTask=()=>Promise.resolve(),shouldStop=()=>false}={}){
  ok(sim&&typeof sim.step==='function'&&typeof sim.digest==='function','missing pinned sim interface');
  ok(Number.isInteger(steps)&&steps>=30&&steps<=600,'steps must be 30..600');
  ok(fixture?.state?.version===79&&fixture.state.mode==='play'&&Number.isSafeInteger(fixture.state.tick)&&fixture.state.tick>=0,'not a playing F79 snapshot');
  ok(typeof fixture.initialDigest==='string'&&/^[a-f0-9]{8}$/.test(fixture.initialDigest),'bad initial digest');
  const sourceSeal=exactSeal(fixture.state),initial=clone(fixture.state),tick0=initial.tick;
  ok(exactSeal(initial)===sourceSeal,'structuredClone changed full fixture state');
  ok(sim.digest(initial)===fixture.initialDigest,'initial digest mismatch');
  ok(Array.isArray(fixture.commands),'missing command array');
  const map=new Map();let prev=tick0+1;
  for(const c of fixture.commands){
    ok(c&&Number.isSafeInteger(c.tick)&&c.tick>=prev&&seats.has(c.seat)&&!!initial.seats[c.seat]&&!Object.hasOwn(initial.bots,c.seat)&&kinds.has(c.type),'bad fixed command order/seat/type');
    if(c.type==='goal'||c.type==='dir')ok(Number.isFinite(c.x)&&Number.isFinite(c.z),'bad fixed coordinate');
    if(c.type==='shop')ok(Number.isInteger(c.index)&&c.index>=0,'bad shop index');
    const list=map.get(c.tick)??[];list.push(clone(c));map.set(c.tick,list);prev=c.tick;
  }
  const commandsAt=tick=>clone(map.get(tick)??[]),s=clone(initial),marks=[sim.digest(s)],counts=[0],stateSHA=[],eventSHA=[];
  let events=0,peak=s.units.length;
  if(hashText)stateSHA.push(await hashText(exactSeal(s)));
  for(let i=0;i<steps;i++){
    if(shouldStop())throw Error('preparation cancelled');
    ok(s.mode==='play','fixture reaches terminal before requested fixed prefix');
    const e=sim.step(s,commandsAt(s.tick+1));
    ok(Array.isArray(e)&&s.tick===tick0+i+1,'unexpected sim step result');
    events+=e.length;marks.push(sim.digest(s));counts.push(events);peak=Math.max(peak,s.units.length);
    if(hashText){stateSHA.push(await hashText(exactSeal(s)));eventSHA.push(await hashText(exactSeal(e)))}
    if(hashText||i%8===7){progress(i+1,steps);await yieldTask();}
  }
  const proof={schema:'F79-fixed-prefix-v1',fixtureId:String(fixture.id??'local'),sourceSHA:fixture.sourceSHA??null,seed:initial.seed,tick0,initialUnits:initial.units.length,n:steps,events,peak,final:marks.at(-1),marks,counts,strongSeal:!!hashText,stateSHA,eventSHA};
  return {
    cloneInitial:()=>clone(initial),commandsAt,proof,
    verify(actual,actualEvents){const n=actual.tick-tick0;return {ok:Number.isInteger(n)&&n>=0&&n<=steps&&sim.digest(actual)===marks[n]&&actualEvents===counts[n],steps:n,expectedDigest:marks[n]??null,actualDigest:sim.digest(actual),expectedEvents:counts[n]??null,actualEvents};}
  };
}
