import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as S from './sim.mjs';
import { unitStats } from './roster.mjs';
import { weaponBoxPx, weaponScaleFor } from './combat-reach.mjs';
import { predictedScarabGoal, sourceScarabIntercept } from './scarab-prediction.mjs';
import { stepRoutedScarab } from './scarab-routing.mjs';

const v=S.SCARAB_PREDICTION_VERSION, px=weaponScaleFor(v);
const marine={x:240,z:0,destX:380,destZ:0,dir:64,top:1024,braking:false};
assert.deepEqual(sourceScarabIntercept([24,0],marine),[292,0]);
assert.deepEqual(sourceScarabIntercept([24,0],marine,4096),[264,0]);
assert.deepEqual(sourceScarabIntercept([24,0],{...marine,dir:0}),[240,-52]);
assert.deepEqual(sourceScarabIntercept([24,0],{...marine,dir:128}),[240,52]);
assert.deepEqual(sourceScarabIntercept([24,0],{...marine,braking:true}),[380,0]);
assert.deepEqual(sourceScarabIntercept([24,0],{...marine,destX:240}),[240,0]);
assert.equal(predictedScarabGoal({x:-60*px,z:0},weaponBoxPx('marine',240*px,0,v),v,marine),null);

const x=240*px, box=weaponBoxPx('marine',x,0,v), shot={x:24*px,z:0,moveFrom:0,expires:90};
assert.equal(stepRoutedScarab(shot,{x,z:0},box,0,(a,b)=>[a,b],v,[],null,marine),'fly');
assert.deepEqual(shot.scarabGoal,[292*px,0]);
const turn={...marine,dir:0};
stepRoutedScarab(shot,{x,z:0},box,1,(a,b)=>[a,b],v,[],null,turn);
assert(shot.scarabGoal[1]<0,'original target changed direction');
const last=shot.scarabGoal;
stepRoutedScarab(shot,null,null,2,(a,b)=>[a,b],v,[],null);
assert.equal(shot.scarabGoal,last,'target loss retains prior intended point');

function viaSim(version) {
  const state=S.createSim({version,bots:[]});
  for(const seat of Object.values(state.seats))seat.fixedTowers=[];
  const u={...unitStats('marine',version),id:2,seat:'S',team:state.seats.S.team,
    x:240*px,z:0,target:'E',cd:9999,dx:1,dz:0,lat:0,
    motion:{heading:0,direction:0,speed:4,phase:0}};
  state.units.push(u);
  state.shots.push({id:1,kind:'warbringer',specialFlight:'scarab',target:2,seat:'N',
    team:state.seats.N.team,from:1,hop:0,x:24*px,z:0,tx:u.x,tz:u.z,moveFrom:0,expires:90});
  for(let i=0;i<4;i++){
    S.step(state);
    if(state.shots[0]?.scarabGoal) return state.shots[0].scarabGoal.map(n=>Math.round(n/px));
  }
  assert.fail('Scarab did not advance through the game simulator');
}
assert.deepEqual(viaSim(54),[229,0]);
assert.deepEqual(viaSim(v),[292,0]);

// Optional CSV: PRED frame,fromX,fromZ,targetX,targetZ,destX,destZ,brake,
// velocityDir,targetTop,scarabTop,scarabType,OpenBWGoalX,OpenBWGoalZ. Use actual OpenBW branch inputs.
let compared=0;
const oracles=process.argv.length>2?process.argv.slice(2):[new URL('./fixtures/scarab-prediction-openbw.csv',import.meta.url)];
for(const path of oracles) {
  for(const line of readFileSync(path,'utf8').split('\n').filter(s=>s.startsWith('PRED,'))) {
    const [frame,sx,sz,x,z,destX,destZ,brake,dir,top,scarabTop,scarabType,gx,gz]=line.slice(5).split(',').map(Number);
    assert.equal(scarabType,2);
    assert.deepEqual(sourceScarabIntercept([sx,sz],{x,z,destX,destZ,braking:!!brake,dir,top},scarabTop),[gx,gz],`${path} frame ${frame}`);
    compared++;
  }
}
assert(compared>0);
console.log(`Scarab prediction: helper, turn, loss, range gate, sim54/55, ${compared} OpenBW rows`);
