import assert from 'node:assert/strict';
import {
  createSim, dimFor, padRadiusFor, padWorld, padsFor, replay, SEAT_IDS,
  SHOP_TRIO_VERSION as version, step, toLocal, toWorld,
} from './sim.mjs';
import { chooseDefense, defenseTravelSpeed } from './bot-defense.mjs';
import { shopRetreatPath } from './shop-retreat.mjs';
import { TRIO_SHOP_ROWS, TRIO_SHOP_COLS, TRIO_SHOP_COLUMN_PITCH, TRIO_SHOP_ROW_PITCH, trioShopSlots } from './shop-trio-layout.mjs';

const prior=dimFor(60), dim=dimFor(version), radius=padRadiusFor(version);
const pads=padsFor(version);
const ORDER=['zealot','zergling','firebat','ultralisk','marine','hydralisk','dragoon','archon','goliath','warbringer','mutalisk','wraith','scout','battlecruiser','valkyrie','scourge','corsair','guardian'];
assert.deepEqual(trioShopSlots(pads).map(p=>p.kind),ORDER);
assert.equal(new Set(trioShopSlots(pads).map(p=>p.index)).size,18);
assert.equal(padsFor(60).length,15);
assert.equal(TRIO_SHOP_COLS,5);
assert.equal(TRIO_SHOP_ROWS,4);
assert(TRIO_SHOP_ROW_PITCH < 4.8);
assert(Math.min(TRIO_SHOP_ROW_PITCH,TRIO_SHOP_COLUMN_PITCH) > 2*radius+.5);
assert.equal(prior.shopTangent-prior.shopWidth/2,dim.shopTangent-dim.shopWidth/2);
assert.equal(prior.shopRadial-prior.shopDepth/2,dim.shopRadial-dim.shopDepth/2);
const edited=new Set(['shopWidth','shopDepth','shopTangent','shopRadial','shopPadPositions','shopGridColumns','padCount']);
for (const key of Object.keys(prior)) if(!edited.has(key)) assert.deepEqual(dim[key],prior[key],key);

const tap=(seat,index)=>({seat,type:'shop',index});
const goal=(seat,[x,z])=>({seat,type:'goal',x,z});
const fresh=seat=>{
  const state=createSim({version,bots:[],seed:514});
  const own=state.seats[seat];
  own.gold=10000;
  return {state,own};
};
const run=(state,n)=>Array.from({length:n},()=>step(state)).flat();
const buys=events=>events.filter(e=>e.type==='buy');
const onPad=(seat,{x,z})=>pads.some((p,i)=>{
  const [px,pz]=padWorld(seat,i,dim);
  return Math.hypot(x-px,z-pz)<=radius;
});
const marchToBuy=(state,command)=>{
  let purchased=buys(step(state,[command]));
  for(let i=0;i<165&&!purchased.length;i++) purchased=buys(step(state));
  return purchased;
};
const clearance=(start)=>{
  let [ax,az]=start;
  const path=shopRetreatPath(start,dim.shopPadPositions,radius,dim);
  path.forEach(([bx,bz],segment)=>{
    const dx=bx-ax,dz=bz-az,d=dx*dx+dz*dz;
    for(const [px,pz] of dim.shopPadPositions){
      const x=px-ax,z=pz-az;
      if(!segment&&Math.hypot(x,z)<=radius)continue;
      const f=d?Math.max(0,Math.min(1,(x*dx+z*dz)/d)):0;
      assert(Math.hypot(x-dx*f,z-dz*f)>radius,'retreat enters a different beacon');
    }
    ax=bx;az=bz;
  });
  assert(!dim.shopPadPositions.some(([x,z])=>Math.hypot(x-ax,z-az)<=radius),'retreat ends in beacon');
};

for(const seat of SEAT_IDS){
  for(const {kind,index} of trioShopSlots(pads)){
    const p=pads[index];
    const {state,own}=fresh(seat);
    const farX=p.x>0?-6.9:6.9,farZ=p.z>0?-6.2:6.2;
    [own.commander.x,own.commander.z]=toWorld(seat,farX,farZ,dim);
    const command=tap(seat,index);
    const result=marchToBuy(state,command);
    assert.deepEqual(result.map(e=>[e.seat,e.kind,e.cost,e.count]),[[seat,kind,p.cost,p.count]],seat+' '+kind);
    assert.equal(own.pad,index);
    own.nextBuy=state.tick+1;
    assert(!buys(step(state,[command])).length,'cancel must block a purchase due this step');
    assert.equal(own.pad,-1);
    assert.equal(own.shopChoice,-1);
    assert(!buys(run(state,65)).length);
    assert(!onPad(seat,own.commander));
    clearance(toLocal(seat,own.commander.x,own.commander.z,dim));

    // A physical beacon tap from the opposite side still cannot buy across intermediates.
    const second=fresh(seat);
    [second.own.commander.x,second.own.commander.z]=toWorld(seat,farX,farZ,dim);
    assert.deepEqual(marchToBuy(second.state,goal(seat,padWorld(seat,index,dim))).map(e=>e.kind),[kind]);
    second.own.nextBuy=second.state.tick+1;
    assert(!buys(step(second.state,[{seat,type:'stop'}])).length,'explicit stop must block purchases');
    assert(!buys(run(second.state,5)).length);
  }
  for(const index of [18,19]){
    const {state,own}=fresh(seat);
    [own.commander.x,own.commander.z]=toWorld(seat,6.9,6.55,dim);
    const before={...own.commander};
    assert(!buys(step(state,[tap(seat,index)])).length);
    assert.deepEqual(own.commander,before,'no command for an empty cell');
    const empty=toWorld(seat,-TRIO_SHOP_COLUMN_PITCH*(index%5-2),-1.5*TRIO_SHOP_ROW_PITCH,dim);
    assert(!buys(step(state,[goal(seat,empty)])).length);
    assert.equal(own.shopChoice,-1);
    assert(!buys(run(state,130)).length,'walking to empty floor must not buy');
    assert(!onPad(seat,own.commander));
  }
  const {state,own}=fresh(seat);
  assert(!buys(step(state,[tap(seat,0),tap(seat,0)])).length);
  assert(!buys(run(state,60)).length,'double tap must not place a buy');
  assert.equal(own.shopChoice,-1);
}

for(const [x,z] of dim.shopPadPositions)
  for(const dx of [-.8,0,.8])for(const dz of [-.8,0,.8])clearance([x+dx,z+dz]);

for(const kind of ['corsair','goliath','zergling']){
  const p=pads.find(p=>p.kind===kind);
  const point={x:0,z:0}, foe={x:1,z:1,id:1,kind:kind==='corsair'?'guardian':'marine'};
  assert(defenseTravelSpeed(kind,version)>0);
  assert.equal(chooseDefense({core:point,commander:point,entry:point,version,
    gold:p.cost,threats:[foe],pads:[{...p,...point}]} )?.kind,kind,'NPC defense '+kind);
}
const seedOptions=new Set();
for(let seed=1;seed<=500 && seedOptions.size<pads.length;seed++){
  const s=createSim({version,bots:['N'],seed});
  s.tick=1;
  step(s);
  assert.equal(s.seats.N.shopChoice,s.bots.N.pad);
  seedOptions.add(pads[s.bots.N.pad].kind);
}
assert.deepEqual([...seedOptions].sort(),[...ORDER].sort(),'all 18 are NPC purchase options');
const sample={version,bots:[],seed:5514,ticks:500,commands:[
  {tick:1,...tap('N',15)}, {tick:1,...tap('N',15)}, {tick:58,...tap('S',17)},
  {tick:256,...tap('N',16)}, {tick:330,...tap('N',16)},
]};
const a=replay(sample),b=replay(sample);
assert.deepEqual([a.final,a.events,a.marks],[b.final,b.events,b.marks]);
console.log('v6-43 shop: 72 toolbar purchases, 72 beacon purchases, cancellation & stop, 8 empty cells, 162 retreat starts, 3 NPC counters, 18 NPC purchase options, deterministic replay.');
