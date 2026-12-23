import assert from 'node:assert/strict';
import {unitStats,kindFor,weaponOf,framesAt,rosterFor,HYPERION_ATA_NORMAL_FROM as V} from './roster.mjs';
import {createSim,step} from './sim.mjs';
import {DAT_EXTENTS,weaponScaleFor,reachPx} from './combat-reach.mjs';
// Interleaved lookups verify old and current virtual weapon caches never leak.
for(const v of [V-1,V,69,32,V,V-2,31,V+1,V-1]){
 const c=weaponOf('battlecruiser',true,v);
 if(v>=32){assert.deepEqual([c.weaponId,c.damage,c.cooldown,c.attack],[24,200,22,v>=V?'N':'E']);assert.equal(kindFor('battlecruiser',v).vsAir.attack,c.attack);}
 else assert.equal(c.attack,'N');
 assert.equal(weaponOf('battlecruiser',false,v).attack,'N');
}
for(const k of rosterFor(V))if(k!=='battlecruiser')for(const air of [false,true])assert.deepEqual(weaponOf(k,air,V),weaponOf(k,air,V-1));
function first(v,k,shield){
 const s=createSim({version:v,seed:17,bots:[]});s.units=[];s.serial=5;
 const mu=(i,kind,seat,z,dir)=>({id:i,seat,team:s.seats[seat].team,...unitStats(kind,v),kind,cd:i===1?0:99999,x:0,z,lat:0,target:null,foe:0,dx:0,dz:dir,motion:{heading:dir===-1?1.5*Math.PI:.5*Math.PI,direction:dir===-1?1.5*Math.PI:.5*Math.PI,speed:0,phase:0}});
 const px=weaponScaleFor(v),R=reachPx('battlecruiser',kindFor(k,v).air,v);const z=-6,az=z-(DAT_EXTENTS.battlecruiser[1]+DAT_EXTENTS[k][3]+1+R-7)*px;
 const u=mu(1,'battlecruiser','S',z,-1),a=mu(2,k,'N',az,1);if(shield!==undefined)a.sh=shield;s.units.push(u,a);
 for(let t=1;t<=30;t++){a.x=0;a.z=az;a.cd=99999;const ev=step(s,[]);const hit=ev.find(e=>e.type==='impact'&&e.target===2);if(hit)return [hit.body,hit.shield,framesAt(t)];}throw new Error('No first shot: '+k);
}
const rows=[
 ['mutalisk',undefined,100,200,0],['scourge',undefined,95,190,0],
 ['corsair',1,148.5,198,1],['corsair',0,149.25,199,0],
 ['wraith',undefined,200,200,0],['valkyrie',undefined,198,198,0],
 ['marine',undefined,175,175,0],['hydralisk',undefined,175,175,0],['dragoon',undefined,175,175,0],
];
for(const [k,sh,legacy,now,sd] of rows){const old=first(V-1,k,sh),fresh=first(V,k,sh);assert.deepEqual(old.slice(0,2),[legacy,sd],k+' old');assert.deepEqual(fresh.slice(0,2),[now,sd],k+' new');assert.equal(fresh[2],old[2],k+' timing');}
console.log('Hyperion #24: 9 paired first-impact controls; target size, shield and armor; unchanged launch/arrival, other units & interleaved historic caches.');
