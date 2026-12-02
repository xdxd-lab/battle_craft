// CSS-pixel geometry only; does not change units, hit boxes, or the camera.
export function placeCoreHud(core, direction, group, safe, gap=5, obstacles=[]) {
  const length=Math.hypot(...direction);
  const dx=length>1e-6 ? direction[0]/length : 0;
  const dy=length>1e-6 ? direction[1]/length : 1;
  const {left,right,top,bottom}=safe;
  const cx=(core.left+core.right)/2, cy=(core.top+core.bottom)/2;
  const ww=(core.right-core.left+group.width)/2, hh=(core.bottom-core.top+group.height)/2;
  const clamp=(v,lo,hi)=>lo>hi?(lo+hi)/2:Math.max(lo,Math.min(hi,v));
  let winner=null;
  for(const turn of [0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI]) {
    const ux=dx*Math.cos(turn)-dy*Math.sin(turn), uy=dx*Math.sin(turn)+dy*Math.cos(turn);
    const step=Math.min((ww+gap)/Math.max(1e-9,Math.abs(ux)),(hh+gap)/Math.max(1e-9,Math.abs(uy)));
    const tx=cx+ux*step, ty=cy+uy*step, gx=group.width/2, gy=group.height/2;
    // Try clearing an actual control rectangle without reversing the tower's side.
    const candidates=[[tx,ty]];
    for(const o of obstacles){
      candidates.push([o.left-gx-3,ty],[o.right+gx+3,ty],[tx,o.top-gy-3],[tx,o.bottom+gy+3]);
    }
    for(const [xx,yy] of candidates){
      const x=clamp(xx,left+gx,right-gx);
      const y=clamp(yy,top+gy,bottom-gy);
      const ax=x-cx, ay=y-cy;
      const overlap=Math.max(0,ww+gap*.4-Math.abs(ax))*Math.max(0,hh+gap*.4-Math.abs(ay));
      const outward=ax*dx+ay*dy;
      // Prefer an unobstructed radial placement, with a tangent fallback at an edge.
      const obstruction=obstacles.reduce((area,o)=>area+
        Math.max(0,Math.min(x+gx,o.right)-Math.max(x-gx,o.left))*
        Math.max(0,Math.min(y+gy,o.bottom)-Math.max(y-gy,o.top)),0);
      const score=(obstruction>1e-6?1e6+obstruction:0)+(overlap>1e-6?1e5+overlap:0)+
        (outward<-1e-6?1e4:0)+Math.abs(turn)*28+Math.hypot(x-tx,y-ty);
      if(!winner||score<winner.score)winner={x,y,outward,score};
    }
  }
  return winner;
}
