import assert from 'node:assert/strict';
import { createReinforcementUi } from './reinforcement-ui.mjs';
import { createSim, dimFor, padsFor, padWorld, step, NO_LOCAL_WAIT_VERSION as VERSION } from './sim.mjs';

const dim = dimFor(VERSION), pads = padsFor(VERSION), pad = pads.findIndex(x => x.kind === 'marine');
const state = createSim({version:VERSION,bots:[]}), owner = 'N';
let at = 1000, timer = 0;
const tasks = new Map();
class Node {
  constructor() { this.children = []; this.dataset = {}; this.attrs = {}; }
  append(...children) { this.children.push(...children); }
  setAttribute(key, val) { this.attrs[key] = val; }
}
const dock = new Node(), head = new Node(), button = new Node();
const ui = createReinforcementUi({
  dock, doc: {head,createElement:() => new Node()}, shop: {querySelector: selector => {
    assert.equal(selector,`button[data-pad="${pad}"]`);return button;
  }},
  pads, unitName:()=>'陸戰隊', deploymentUnit:()=>'名', now:()=>at,
  later:(fn, ms)=>{tasks.set(++timer,{fn,at:at+ms});return timer;},
  cancel:id=>tasks.delete(id),
});
const [notice] = dock.children;
assert.equal(notice.children[1].textContent, '援軍已部署');
assert.match(head.children[0].textContent,/prefers-reduced-motion:reduce/);
assert.match(head.children[0].textContent,/pointer-events:none/);
function advance(ms) {
  at+=ms;
  for (const [id,t] of tasks) if (t.at <= at) {tasks.delete(id);t.fn();}
}
const context = {seat:owner,mode:'play',hidden:false};
function place(id) {
  const [x,z] = padWorld(id,pad,dim);
  Object.assign(state.seats[id].commander,{x,z});
  state.seats[id].shopChoice = pad;
}
place(owner);
const waiting = step(state);
assert(waiting.some(e=>e.type==='wait') && waiting.every(e=>!ui.event(e,context)));
assert.equal(notice.hidden,true);
place('E');
state.seats.E.gold = pads[pad].cost;
const enemy = step(state).find(e=>e.type==='buy');
assert.equal(enemy.seat,'E');
assert.equal(ui.event(enemy,context),false);
assert.equal(notice.hidden,true);
state.seats[owner].gold = pads[pad].cost;
const own = step(state).find(e=>e.type==='buy' && e.seat===owner);
assert(own && own.count === own.units.length);
assert.equal(ui.event(own,{...context,seat:null}),false);
assert.equal(ui.event(own,{...context,mode:'menu'}),false);
assert.equal(ui.event(own,{...context,hidden:true}),false);
assert.equal(ui.event({...own,units:[]},context),false);
assert.equal(ui.event(own,context),true);
assert.equal(notice.hidden,false);
assert.equal(notice.children[2].textContent,`陸戰隊 × ${own.count} 名`);
assert.equal(button.dataset.reinforcementPulse,'');
const [firstPulse] = tasks;
advance(125);
assert.equal(ui.event(own,context),true);
assert.equal(notice.children[2].textContent,`陸戰隊 × ${own.count * 2} 名`);
assert(tasks.has(firstPulse[0]),'rapid purchases do not restart scan animation');
advance(600);
assert(!('reinforcementPulse' in button.dataset));assert.equal(notice.hidden,false);
advance(1100);assert.equal(notice.hidden,true);
ui.event(own,context);
ui.reset();
assert.equal(notice.hidden,true);assert.equal(tasks.size,0);assert(!('reinforcementPulse' in button.dataset));
console.log('v6-57: actual wait, other-seat buy, local buy, observer/menu/background, rapid batch aggregation and reset.');
