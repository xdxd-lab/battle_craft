// Dimensions are seat-local. All decorative tops stay below the battlefield.
export function orbitalAnnex(dim, { compact = false } = {}) {
  const edge=dim.laneWidth/2+.62, y=-1.68, z=-.69*dim.coreDistance;
  const parts=[];
  const slab=(mat,a,b,t,h,d,zz=z)=>parts.push({mat,x:(a+b)/2,y:t-h/2,z:zz,w:b-a,h,d});
  slab('deck',dim.laneWidth/2-.77,edge+4.3,y,.65,2.5);
  slab('dark',edge+.05,edge+4.3,y-.65,.45,1.92);
  slab('deck',edge+4.1,edge+11.2,y-.035,.83,5.5);
  slab('dark',edge+4.45,edge+10.82,y-.83,.58,4.75);
  if (!compact) {
    slab('deck',edge+11.0,edge+13.95,y-.075,.55,2.04);
    slab('dark',edge+11.12,edge+13.85,y-.55,.44,1.55);
    slab('deck',edge+13.75,edge+19.55,y-.11,.71,4.1);
    slab('dark',edge+14.12,edge+19.22,y-.71,.53,3.53);
  }
  slab('dark',edge+5.95,edge+9.95,y+.56,.55,2.55,z+.28);
  if (!compact) slab('groove',edge+15.05,edge+18.78,y+.34,.33,2.35,z-.23);
  for(const side of [-1,1]){
    for(const [a,b,d] of [[0,4.3,2.5],[4.1,11.2,5.5],[11,13.95,2.04],[13.75,19.55,4.1]].slice(0,compact?2:4)){
      const railZ=z+side*(d/2-.06);
      slab('frame',edge+a+.07,edge+b-.07,y+.12,.23,.22,railZ);
      slab('cool',edge+a+.48,edge+Math.min(b-.28,a+1.53),y+.145,.07,.12,railZ);
    }
    for(const [a,b,raw] of [[.26,4.18,1.6],[4.21,11.05,4.6],[11.05,13.9,1.6],[13.9,19.22,3.25]].slice(0,compact?2:4)) {
      slab('girder',edge+a,edge+b,y-.38,.18,.25,z+side*raw/2);
    }
  }
  for(const a of [6.2,7.1,8,8.9,15.4,16.28,17.16,18.04].slice(0,compact?4:8)){
    const onLarge=a<10;
    slab('frame',edge+a,edge+a+.44,y+(onLarge?.62:.4),.09,onLarge?2.02:1.7,z+(onLarge?.28:-.23));
  }
  return parts;
}
