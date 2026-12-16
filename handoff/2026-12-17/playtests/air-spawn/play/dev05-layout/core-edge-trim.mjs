// The straight edge is already structural in v43. All decorative coordinates
// are at or on the inside of that plane; none change terrain or tower clearance.
export function platformEdgeTrim(radius,cut) {
  if(cut==null)return [];
  const chordHalf=radius*Math.cos(Math.PI/8)*Math.SQRT2-cut;
  const front=-cut, pieces=[];
  const box=(mat,x,y,z,w,h,d)=>pieces.push({type:'box',mat,x,y,z,w,h,d});
  const plate=(mat,x,y,w,h)=>pieces.push({type:'plate',mat,x,y,z:front,w,h});
  // Dark rubber seam under brushed deck steel, and a thin lip flush with the cut.
  box('dark',0,.198,front+.26,2*chordHalf-.3,.050,.49);
  box('steel',0,.225,front+.11,2*chordHalf-.45,.045,.19);
  for(const sign of [-1,1]){
    box('dark',sign*(chordHalf-.51),.223,front+.32,.52,.035,.26);
    box('trim',sign*(chordHalf-.51),.254,front+.32,.23,.035,.13);
    for(const x of [1.6,3.6]) box('dark',sign*x,.25,front+.108,.035,.013,.16);
  }
  // Uses the same metal textures as the walkway, with three restrained inset panels.
  plate('steel',0,-.29,2*chordHalf-.42,.69);
  plate('dark',0,-.30,1.52,.26);
  for(const sign of [-1,1]){
    plate('dark',sign*(chordHalf-1.13),-.29,1.47,.48);
    plate('trim',sign*(chordHalf-1.13),-.29,.56,.09);
  }
  return pieces;
}
