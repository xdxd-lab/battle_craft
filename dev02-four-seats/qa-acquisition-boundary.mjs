// Exact modern acquisition geometry, exercised through the real target selector.
// Run: node dev02-four-seats/qa-acquisition-boundary.mjs
import assert from 'node:assert/strict';
import { KINDS, canTarget } from './roster.mjs';
import { SOURCE_ACQUIRE_TILES, SOURCE_TARGET_PRIORITY_VERSION as V, bwLengthPx,
  reachPx, scanSourceTargets, weaponBoxPx, weaponGapPx, weaponScaleFor } from './combat-reach.mjs';

const px=weaponScaleFor(V);
const kinds=Object.keys(SOURCE_ACQUIRE_TILES);
const radii=[...new Set(Object.values(SOURCE_ACQUIRE_TILES).map(v=>32*v))].sort((a,b)=>a-b);
const reps=radii.map(r=>kinds.find(k=>32*SOURCE_ACQUIRE_TILES[k]===r));
const extent=363;
let exhaustive=0, extra=0;
assert.deepEqual(radii,[96,128,160,192,256,288]);
// Deliberate witness against treating the major axis as monotone.
assert.equal(bwLengthPx(63,24),69);
assert.equal(bwLengthPx(64,24),68);

function checkKind(kind,full) {
  const self={id:1,team:'A',kind,hp:1,x:-7.875*px,z:3.375*px};
  const targetKind=canTarget(KINDS[kind],false)?'marine':'wraith';
  const foe={id:2,team:'B',kind:targetKind,hp:1,x:0,z:0};
  const own=weaponBoxPx(kind,self.x,self.z,V);
  const other=weaponBoxPx(targetKind,foe.x,foe.z,V);
  const w=other.r-other.l, h=other.b-other.t;
  const boxes=new Map([[1,own],[2,other]]), units=[self,foe];
  const acquire=32*SOURCE_ACQUIRE_TILES[kind], weapon=reachPx(kind,KINDS[targetKind].air,V);
  assert(Object.values(own).every(Number.isSafeInteger),'even subpixel, negative world coordinates have integer weapon boxes');

  function sample(dx,dz,sx,sz,overlap=false) {
    // Alternate which side is nearer. For gap zero use either exact touching
    // or a partially overlapping box; preserve each target's asymmetric size.
    other.l=overlap ? own.l+3 : sx>0 ? own.r+dx : own.l-dx-w;
    other.r=other.l+w;
    other.t=overlap ? own.t+3 : sz>0 ? own.b+dz : own.t-dz-h;
    other.b=other.t+h;
    const ref=weaponGapPx(own,other);
    assert.equal(ref,bwLengthPx(dx,dz));
    const {foe:found,inReach}=scanSourceTargets(self,units,boxes,null,null);
    if ((found===foe)!==(ref<=acquire) || inReach!==(ref<=acquire&&ref<=weapon)) {
      throw new Error(JSON.stringify({kind,dx,dz,sx,sz,ref,acquire,weapon,found:found?.id,inReach}));
    }
  }
  if(full)for(let dx=0;dx<=extent;dx++)for(let dz=0;dz<=extent;dz++){
    sample(dx,dz,dx%2?1:-1,dz%2?1:-1);exhaustive++;
  }
  for(const [x,z] of [[0,0],[1,1],[weapon,0],[weapon+1,0],[0,acquire],[0,acquire+1],
      [acquire-1,1],[acquire,acquire],[63,24],[64,24],[24,63],[24,64],
      [1_000_000,0],[0,1_000_000],[1_000_000,1_000_000]]) {
    for(const sx of [-1,1]) for(const sz of [-1,1]) {sample(x,z,sx,sz);extra++;}
  }
  sample(0,0,1,1,true);extra++;
}
for(const kind of kinds)checkKind(kind,reps.includes(kind));
console.log('Acquisition boundaries OK:',exhaustive,'full-selector integer gap pairs over',radii,'px;',
  extra,'additional signed, touching, overlapping and wide-coordinate cases across',kinds.length,'kinds.');
