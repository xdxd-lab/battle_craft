// The main crossing keeps its size and climbable surface. Flat trim replaces
// the heavy rails on the floor, leaving four clean breaks aligned to the arms.
export function junctionTrim() {
  const sectors=[], fasteners=[];
  const quarter=Math.PI/2;
  for(let i=0;i<4;i++){
    const a=i*quarter, s=a+.27, sweep=quarter-.54;
    sectors.push({mat:'dark',inner:5.29,outer:5.76,start:s,sweep,segments:12,y:.018});
    sectors.push({mat:'steel',inner:5.39,outer:5.66,start:s+.022,sweep:sweep-.044,segments:12,y:.027});
    // Thin pale metal, not an emissive ring at the center of crowded fights.
    sectors.push({mat:'steel',inner:2.55,outer:2.67,start:a+.11,sweep:quarter-.22,segments:12,y:.06});
    for(const q of [-1,1]){
      const t=a+q*.35;
      fasteners.push({x:Math.cos(t)*4.67,z:-Math.sin(t)*4.67,yaw:t,w:.52,d:.11});
    }
  }
  return {sectors,fasteners};
}
