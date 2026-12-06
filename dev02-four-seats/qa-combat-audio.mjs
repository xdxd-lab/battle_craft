import assert from 'node:assert/strict';
import {createCombatAudio} from './combat-audio.mjs';
import {createAudio,LIMIT} from './audio.js';
import {GROUPED_SOUNDS,renderSound} from './audio-synth.mjs';

const q=createCombatAudio(), played=[], near=new Map([[1,{x:1,z:1,kind:'marine'}],[2,{x:25,z:1,kind:'marine'}]]);
function event(type,e={},at=0){q.event({type,tick:20,seat:'N',team:'A',x:1,z:1,...e},near,'N',at);}
function flush(now,tick=20,units=[],ended=false){
 const n=played.length;
 q.flush({now,tick,units,ended,project:(x)=>({visible:x<100,pan:x>8?.6:-.5}),play:(s,o)=>{played.push([s,o.priority,o.pan]);return true;}});
 return played.slice(n);
}
function reset(){q.clear();played.length=0;}
for(let i=0;i<30;i++)event('impact',{body:1});
event('impact',{x:25,shield:1});event('impact',{x:45,body:0,shield:0});event('fizzle',{x:60,body:1});
assert.deepEqual(flush(10),[['hitTick',0,-.5],['hitTick',0,.6]]);
event('impact',{body:1,tick:21},40);assert.deepEqual(flush(50,21),[]);
event('impact',{body:1,tick:22},91);assert.equal(flush(95,22).length,1);
reset();
event('impact',{body:1,tick:18});event('launch',{kind:'marine',from:1,tick:20});event('launch',{kind:'marine',from:1,secondary:true});
assert.deepEqual(flush(20),[['marine',0,-.5]]);
event('impact',{body:1,tick:21},21);assert.deepEqual(flush(121,21),[]);
assert.deepEqual(flush(130,21),[],'expired sounds never return');
reset();
event('death',{unit:5,x:7.8});assert.deepEqual(flush(5,20,[{x:8.2,z:1,hp:20,team:'A'}]),[['unitBurst',0,-.5]]);
event('death',{unit:6,x:7.6,tick:21},40);event('death',{unit:7,x:6.9,tick:21},41);
event('launch',{kind:'scourge',from:1,tick:21},41);
assert.deepEqual(flush(43,21),[['unitBurst',1,-.5]],'last visible death bypasses gap and replaces ordinary representative');
assert.deepEqual(flush(45,21),[]);
reset();
event('death',{x:120});assert.deepEqual(flush(5),[['unitBurst',0,.6]],'offscreen death is not promoted');
reset();
event('fall');event('fall');event('tower-fall',{towerId:2});event('special',{power:'clear',status:'applied'});event('special',{seat:'S',power:'clear',status:'applied'});
event('building-repair',{status:'insufficient'});event('building-repair',{status:'applied'});event('impact',{body:1});
assert.deepEqual(flush(110,20,[],true).map(x=>x.slice(0,2)),[['coreBreak',4],['abilityCue',3],['abilityCue',3],['coreBreak',2]]);
event('death');q.clear();assert.deepEqual(flush(10),[]);
for(const k of Object.keys(GROUPED_SOUNDS))assert(renderSound(k).every(Number.isFinite));

let live=[];
class Context {
  state='running';currentTime=0;destination={};
  resume(){return Promise.resolve();} suspend(){return Promise.resolve();}
  createGain(){return {gain:{value:0},connect:n=>n,disconnect(){}};}
  createBuffer(_,n){return {getChannelData:()=>new Float32Array(n)};}
  createBufferSource(){const v={playbackRate:{},connect:n=>n,start(){live.push(v);},stop(){live=live.filter(x=>x!==v);}};return v;}
  createStereoPanner(){return {pan:{},connect:n=>n,disconnect(){}};}
}
globalThis.window={AudioContext:Context};globalThis.document={hidden:false};
const a=createAudio({music:0,sfx:2},{grouped:true});a.unlock();
assert.equal(a.effectsEnabled(),true);
for(const k of ['marine','dragoon','wraith','hitTick','unitBurst'])assert(a.play(k));
assert.equal(a.info().voices,LIMIT.total-1,'reserve one voice for important events');
assert.equal(a.play('scout'),false);
assert(a.play('unitBurst',{priority:1,pan:.4}));
assert(a.play('coreBreak',{priority:4}));
assert.equal(a.info().voices,LIMIT.total);assert.equal(a.info().stolen,1);
assert.equal(live.length,LIMIT.total);
document.hidden=true;a.sync();assert.equal(live.length,0);assert.equal(a.play('coreBreak',{priority:4}),undefined);
console.log('combat-audio: grouping, expiry, last visible death, priority, cue semantics, six-voice cap and hidden state passed');

// Focus candidate shelves assets and UI changes. Only camera coordinates
// classify priority, even when the same points are covered by HTML panels.
const {viewportSound}=await import('./combat-audio.mjs');
assert.deepEqual(viewportSound(.5,-.9,0),{visible:true,pan:.375,gain:1},'buy-row footprint is not a mask');
assert.deepEqual(viewportSound(.9,.5,0),{visible:true,pan:.675,gain:1},'dossier footprint is not a mask');
assert.equal(viewportSound(0,1.1,0).visible,false);
assert(viewportSound(0,1.1,0).gain>viewportSound(0,2,0).gain);
assert.equal(viewportSound(0,8,0).gain,.25);

const focus=createCombatAudio({focus:true}), order=[], map=new Map([[1,{kind:'marine',x:-7,z:0}],[2,{kind:'dragoon',x:18,z:0}]]);
const report=(type,event={})=>focus.event({type,tick:1,seat:'N',team:'A',x:18,z:0,...event},map,'N',0);
report('launch',{from:2,kind:'dragoon'});
report('shot',{from:1,x:19}); // target is offscreen; rifle itself is in view
report('impact',{x:19,body:50});
report('death',{x:-7,kind:'marine'});
focus.flush({now:1,tick:1,units:[],project:x=>viewportSound(x/10,.9,0),play:(name,options)=>{order.push([name,options]);return true;}});
assert.deepEqual(order.map(([s])=>s),['unitBurst','marine','dragoon','hitTick']);
assert.equal(order[0][1].priority,1);assert.equal(order[1][1].inView,true);
assert(order[1][1].pan<0,'fire originates at the shooter; never the far hit');
assert.equal(order[1][1].gain,1);
assert(order[3][1].pan>0&&order[3][1].gain<1,'impact stays at contact');

document.hidden=false;
const b=createAudio({music:0,sfx:2},{grouped:true,focus:true});b.unlock();
for(const k of ['dragoon','wraith','scourge','hitTick','unitBurst'])assert(b.play(k,{gain:.38,inView:false}));
assert.equal(b.play('scout',{gain:.51,inView:false}),false);
assert(b.play('marine',{inView:true}),'visible cue steals lowest-gain ordinary offscreen voice already playing');
assert.equal(b.info().stolen,1);assert.equal(b.info().voices,5);
assert(b.play('unitBurst',{priority:1,inView:true}));
assert(b.play('coreBreak',{priority:4}));
assert.equal(b.info().voices,LIMIT.total);
assert.equal(b.info().played.marine,1);
b.stopEffects();
for(let i=0;i<3;i++)assert(b.play('marine',{gain:.3,inView:false}));
assert(b.play('marine',{inView:true}),'same-clip cap can replace an offscreen voice');
assert.equal(b.info().voices,3);
b.stopEffects();
for(let i=0;i<3;i++)assert(b.play('marine',{inView:true}));
assert.equal(b.play('marine',{inView:true}),false,'does not displace another equally local voice');
console.log('audio-focus: camera plane, HUD independence, muzzle position, near-first admission, across-frame priority and practical voice caps passed');

// Regional deduplication happens before voice admission. A newer cue from
// the same cell must not erase a fresh in-view cue just across the camera edge.
function cameraEdge({reverse=false,separate=false,otherCell=false,staleLocal=false,focus=true,rejectFirst=false}={}){
 const queue=createCombatAudio({focus}), heard=[];
 const inside=otherCell?8.1:7.8,outside=7.9;
 const targets=new Map([[1,{kind:'marine',x:inside,z:1}],[2,{kind:'marine',x:outside,z:1}]]);
 const add=(from,at,tick=20)=>queue.event({type:'shot',from,x:from===1?inside:outside,z:1,tick},targets,'N',at);
 const mix=(now,allow=true)=>queue.flush({now,tick:20,units:[],project:x=>viewportSound(x===outside?1.05:.95,0,0),
   play:(s,o)=>{if(!allow)return false;heard.push(o.inView??(o.pan<.75));return true;}});
 if(separate){add(2,0);mix(1,!rejectFirst);add(1,20);mix(21);}
 else {add(reverse?2:1,0,staleLocal?18:20);add(reverse?1:2,20);mix(25);}
 return heard;
}
assert.deepEqual(cameraEdge(),[true],'visible event wins regardless of insertion order');
assert.deepEqual(cameraEdge({reverse:true}),[true]);
assert.deepEqual(cameraEdge({staleLocal:true}),[false],'an expired event cannot hide a fresh cue');
assert.deepEqual(cameraEdge({separate:true}),[false],'no extra playback within the existing regional 80 ms gap');
assert.deepEqual(cameraEdge({separate:true,otherCell:true}),[false,true],'a different region is not muted globally');
assert.deepEqual(cameraEdge({separate:true,rejectFirst:true}),[true],'a cue that did not play never consumes the gap');
assert.deepEqual(cameraEdge({focus:false}),[false],'formal entry retains legacy tie-breaking');
console.log('audio-focus: camera edge representative and independent regional playback passed');
