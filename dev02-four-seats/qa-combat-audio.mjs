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
