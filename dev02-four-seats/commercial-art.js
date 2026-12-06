// Original geometry. Classic silhouettes inform readability; no StarCraft media is embedded.
import * as THREE from 'three';
import { compactDragoonModels } from './compact-dragoon.js';
import { unitModels } from './unit-models.js';
import { refreshedMaterials, refreshedModels } from './unit-art-refresh.js';
import { terranPolish } from './terran-polish.js';
import { protossPolish } from './protoss-polish.js';
import { zergPolish } from './zerg-polish.js';
import { TRIO_KINDS,trioGeometry } from './v643-unit-art.js';
import { classicGoliathGeometry } from './goliath-classic-art.js';

export const artModels = ['marine','dragoon','mutalisk','hydralisk','archon','wraith','battlecruiser','scout','scourge','guardian','valkyrie','warbringer','zealot','firebat','ultralisk',...TRIO_KINDS];
const terran = new Set(['marine','firebat','wraith','battlecruiser','valkyrie','goliath']);
const protoss = new Set(['dragoon','archon','scout','warbringer','zealot','corsair']);
export function baselineArt(kind, quality) {
  if(TRIO_KINDS.has(kind))return trioGeometry(kind,quality,false);
  return ((kind==='dragoon' && compactDragoonModels[quality]) || refreshedModels[quality][kind] || unitModels[quality][kind])();
}
export function commercialGeometry(kind,quality) {
  if(!artModels.includes(kind))return null;
  if(kind==='goliath' && globalThis.document?.documentElement.dataset.goliathArt==='classic')return classicGoliathGeometry(quality);
  if(TRIO_KINDS.has(kind))return trioGeometry(kind,quality);
  const base = baselineArt(kind,quality);
  const result=(terran.has(kind) ? terranPolish : protoss.has(kind) ? protossPolish : zergPolish)(kind,quality,base);
  const retained=new Set(Object.values(result));
  for(const g of new Set(Object.values(base)))if(!retained.has(g))g.dispose();
  return result;
}
const baseSeat='#7d7774';
const metal=(color,metalness,roughness=.55)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
const tone = {
  marine:[0x647489,0x202837,0xe0f1ff],firebat:[0x92463d,0x2f2e36,0xffb449],
  wraith:[0x7f8e9e,0x25303d,0x98dcff],battlecruiser:[0x697b90,0x313b4d,0xffca8d],
  valkyrie:[0x939da2,0x212b33,0xf89c67],
  corsair:[0xc4ab75,0x30425c,0x75f1ff],goliath:[0x88968f,0x303943,0xffd68a],
  zergling:[0x9b674a,0x4b3031,0xffaa55],
  dragoon:[0xba9263,0x424254,0x7ceaff],scout:[0xbea980,0x454556,0xa9edff],
};
// Paint/body tones are deliberately independent from the four seat chips.
const signatureFinishes={
  wraith:       {hull:[0x536b82,.34,.41],dark:[0x202c3e,.36,.70],lamp:[0x92e9fa]},
  battlecruiser:{hull:[0x6b747a,.45,.59],dark:[0x303948,.38,.66],lamp:[0xffcf8c]},
  valkyrie:     {hull:[0xbabdb0,.30,.56],dark:[0x394955,.30,.62],lamp:[0xffb479]},
  scout:        {hull:[0xd3ac6d,.32,.43],dark:[0x415761,.30,.68],lamp:[0xd2f7ff]},
  // Use pale, cool shell plates on the rounded siege flyer and warmer,
  // darker membranes on the winged skirmisher. Seat colors still live on
  // their existing ridges, not in the unit's species palette.
  guardian:     {hull:[0x9ab3a4,.02,.55],dark:[0x394b47,.02,.79],lamp:[0xc9f187]},
  mutalisk:     {hull:[0x885952,.035,.59],membrane:[0x795061,.02,.77]},
  ultralisk:    {hull:[0x80533f,.03,.77],dark:[0x483d40,.02,.78]},
  zergling:     {hull:[0x9b674a,.025,.7],dark:[0x4b3031,.022,.73]},
};
const finishCache=new Map();
function neutralWithFinish(kind,neutral){
  const finish=signatureFinishes[kind];
  if(!finish)return neutral;
  if(!finishCache.has(kind)){
    const result={...neutral};
    for(const [part,[tone,metalness,roughness]] of Object.entries(finish)){
      const mat=neutral[part].clone();
      mat.color.setHex(tone);
      if(metalness!==undefined)mat.metalness=metalness;
      if(roughness!==undefined)mat.roughness=roughness;
      result[part]=mat;
    }
    finishCache.set(kind,result);
  }
  return finishCache.get(kind);
}
const cache=new Map();
export function commercialMaterials(kind, primary, secondary, quality='std') {
  if(!artModels.includes(kind))return null;
  const key=[kind,primary,secondary,quality].join(':');
  if(cache.has(key))return cache.get(key);
  const original = refreshedMaterials(kind,baseSeat);
  const colors=tone[kind]??[0x8a725b,0x3b3241,0xb5e7f8];
  const neutral=original??{
    hull:metal(colors[0],.36),dark:metal(colors[1],.46),
    lamp:new THREE.MeshBasicMaterial({color:colors[2],toneMapped:false}),
  };
  const biological=!terran.has(kind)&&!protoss.has(kind);
  const m={...neutralWithFinish(kind,neutral),seatPrimary:metal(primary,biological?.08:.21,biological?.66:.45),
    seatSecondary:metal(secondary,.10,.49)};
  if(biological){
    m.seatPrimary.emissive.set(primary);m.seatPrimary.emissiveIntensity=.10;
    m.seatSecondary.emissive.set(secondary);m.seatSecondary.emissiveIntensity=.13;
  } else if(kind==='archon'){
    for(const [p,c] of [['seatPrimary',primary],['seatSecondary',secondary]])
      m[p]=new THREE.MeshBasicMaterial({color:c,toneMapped:false});
  }
  cache.set(key,m);return m;
}
