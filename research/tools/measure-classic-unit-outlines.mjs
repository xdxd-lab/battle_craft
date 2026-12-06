// Node 24: node research/tools/measure-classic-unit-outlines.mjs
// Compare the standard meshes' rest pose projections to measured classic sprite bounds.
import {registerHooks} from 'node:module';
import {CLASSIC_SPRITE_BOUNDS, silhouetteCalibration} from '../../dev02-four-seats/field-unit-size.mjs';
registerHooks({resolve(specifier,ctx,next){
  return next(specifier==='three' ? new URL('../../vendor/three.module.js',import.meta.url).href : specifier,ctx);
}});
const {commercialGeometry}=await import('../../dev02-four-seats/commercial-art.js');
function project(kind,stretch=1){
  const model=commercialGeometry(kind,'std');
  const dims=[0,Math.PI/4,Math.PI/2].map(turn=>{
    const c=Math.cos(turn),s=Math.sin(turn), e=Math.SQRT1_2;
    let loX=Infinity,loY=Infinity,hiX=-Infinity,hiY=-Infinity;
    for(const g of Object.values(model)){
      const p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i)*stretch;
        const right=x*c+z*s, up=e*(y+z*c-x*s);
        loX=Math.min(loX,right);loY=Math.min(loY,up);
        hiX=Math.max(hiX,right);hiY=Math.max(hiY,up);
      }
    }
    return [hiX-loX,hiY-loY];
  });
  for(const g of Object.values(model))g.dispose();
  return dims;
}
const displayed={};
for(const [kind,sprite] of Object.entries(CLASSIC_SPRITE_BOUNDS)){
  const raw=project(kind);
  // Leave other silhouettes intact. For the crawler alone, match its end/side width ratio.
  const length=kind==='warbringer' ? (sprite[2][0]/sprite[0][0])/(raw[2][0]/raw[0][0]) : 1;
  displayed[kind]=[length,...project(kind,length).flat()];
}
const round=n=>Number(n.toFixed(4));
const result={};
for(const [kind,[length,...dims]] of Object.entries(displayed)){
  const scale=round(silhouetteCalibration(kind,dims,displayed.dragoon.slice(1)));
  result[kind]=[scale,scale,round(scale*length)];
}
console.log(JSON.stringify(result,null,2));
