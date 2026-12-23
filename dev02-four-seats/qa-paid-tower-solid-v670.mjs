// v6-70 format 71: test the production step, not just a mock obstruction.
// Both teams, all rotations, live/dead/empty/replaced slots, fixed positive control,
// air fly-through, no extra block in legacy 69/70. No runtime test hooks.
import assert from 'node:assert/strict';
import {createSim,dimFor,step,padsFor,padWorld,RULES} from './sim.mjs';
import {buyTower,TOWER_VARIANTS,towerForHit} from './defense-tower.mjs';
import {movementExtents,createGroundTerrain} from './ground-occupancy.mjs';
import {SPEED_WEB_PX as PX} from './motion.mjs';
import {seatById} from '../dev05-layout/layout.mjs';
const dirs=['N','W','S','E'],kinds=['photon','spore','sunken'];
const body=(kind)=>TOWER_VARIANTS[kind].extents.map(v=>(v+.5)*PX);
function crossed(u,t,gh,th){
 const dx=u.x-t.x,dz=u.z-t.z,e=1e-8;
 return dx<gh[0]+th[2]-e && -dx<gh[2]+th[0]-e && dz<gh[1]+th[3]-e && -dz<gh[3]+th[1]-e;
}
function fixture(v,id,towerKind,configuration,mover){
 const s=createSim({version:v,bots:[],seed:30313}),dim=dimFor(v),seat=s.seats[id],rad=seatById(id).dir;let evs=[];
 const paid=()=>{seat.gold=500;const total=seat.spent;assert(buyTower(s,seat,dim,(...a)=>evs.push(a),towerKind));assert.equal(seat.gold,0);assert.equal(seat.spent,total+500);assert.equal(evs.at(-1)[0],'tower-build');return seat.tower;};
 let t=paid();if(configuration==='replacement'){const old=t;t=paid();assert.notEqual(old.id,t.id);assert.equal(towerForHit(seat,t.id),t);}
 if(configuration==='fixed'){t=seat.fixedTowers[2];towerKind='photon';}
 if(configuration==='wreck')t.hp=0;if(configuration==='empty')seat.tower=null;
 const pos=JSON.stringify([t.x,t.z]),extent=body(towerKind),ticket=padsFor(v).findIndex(a=>a.kind===mover);
 seat.gold=1000;[seat.commander.x,seat.commander.z]=padWorld(id,ticket,dim);seat.shopChoice=ticket;
 for(let i=0;i<5&&!s.units.length;i++)step(s);assert(s.units.length);seat.shopChoice=-1;
 const u=s.units[0];s.units=[u];u.lat=0;u.foe=0;delete u.motion;u.dx=-rad[0];u.dz=-rad[1];
 // The notional Marine box is only a consistent screen marker for the air control;
 // the actual flying movement never requests ground occupancy.
 const gh=movementExtents('marine',dim),axis=rad[0]?0:1,sgn=rad[axis],th=extent;
 const gap=((axis===0?(sgn>0?th[2]+gh[0]:th[0]+gh[2]):(sgn>0?th[3]+gh[1]:th[1]+gh[3]))/PX)+1;
 u.x=t.x+rad[0]*gap*PX;u.z=t.z+rad[1]*gap*PX;const terrain=createGroundTerrain(dim,RULES);
 assert(terrain.fits('marine',u.x,u.z),`valid start ${id}/${configuration}`);assert(!crossed(u,t,gh,th));
 let touched=false,path=[];for(let i=0;i<32;i++){step(s);assert(s.units.includes(u));const hit=crossed(u,t,gh,th);if(hit)touched=true;path.push([u.x,u.z]);}
 assert.equal(pos,JSON.stringify([t.x,t.z]));return {touched,path};
}
let n=0;for(const seat of dirs){
 for(const k of kinds){for(const v of [69,70,71]){
  const live=fixture(v,seat,k,'live','marine'),empty=fixture(v,seat,k,'empty','marine'),dead=fixture(v,seat,k,'wreck','marine'),replaced=fixture(v,seat,k,'replacement','marine');
  assert(empty.touched&&dead.touched,`empty/wreck ${seat} ${k} v${v}`);assert.deepEqual(empty.path,dead.path);
  assert.equal(live.touched,v<71,`live ${seat} ${k} v${v}`);assert.deepEqual(live.path,replaced.path);
  if(v<71)assert.deepEqual(live.path,empty.path);else assert.notDeepEqual(live.path,empty.path);
  const air=fixture(v,seat,k,'live','wraith'),airEmpty=fixture(v,seat,k,'empty','wraith');assert(air.touched,`flight crosses ${seat}/${k}`);assert.deepEqual(air.path,airEmpty.path);
  n+=6;
 }}
 for(const v of [69,70,71]){const fixed=fixture(v,seat,'photon','fixed','marine');assert(!fixed.touched,`fixed cannon ${seat} v${v}`);n++;}
}
console.log(`paid ground-tower integration: ${n} production-step scenarios passed`);
