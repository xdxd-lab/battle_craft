// Cut the back of a core platform in seat-local space (negative z is outward).
// Preserve per-face textures/normals and close the deck with a planar cap.
export function clipPlatformGeometry(T, input, limit, cap=false) {
  const g=input.index?input.toNonIndexed():input;
  const {position:p,normal:n,uv}=g.attributes, positions=[], normals=[], uvs=[], edge=new Map();
  const read=i=>[p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),uv.getX(i),uv.getY(i)];
  const write=v=>{
    const length=Math.hypot(v[3],v[4],v[5])||1;
    positions.push(v[0],v[1],v[2]);normals.push(v[3]/length,v[4]/length,v[5]/length);uvs.push(v[6],v[7]);
  };
  const tri=(a,b,c)=>{write(a);write(b);write(c);};
  for(let i=0;i<p.count;i+=3){
    const src=[read(i),read(i+1),read(i+2)], poly=[];
    for(let j=0;j<3;j++){
      const a=src[j],b=src[(j+1)%3],inside=a[2]>=-limit,next=b[2]>=-limit;
      if(inside)poly.push(a);
      if(inside!==next){
        const f=(-limit-a[2])/(b[2]-a[2]);
        const c=a.map((v,k)=>v+(b[k]-v)*f);
        c[2]=-limit;poly.push(c);
        if(cap)edge.set(`${c[0].toFixed(6)},${c[1].toFixed(6)}`,c);
      }
    }
    for(let j=1;j+1<poly.length;j++)tri(poly[0],poly[j],poly[j+1]);
  }
  if(edge.size>=3){
    const e=[...edge.values()], x=e.reduce((s,v)=>s+v[0],0)/e.length,y=e.reduce((s,v)=>s+v[1],0)/e.length;
    e.sort((a,b)=>Math.atan2(b[1]-y,b[0]-x)-Math.atan2(a[1]-y,a[0]-x));
    const face=(x,y)=>[x,y,-limit,0,0,-1,x/7,y/7];
    for(let i=0;i<e.length;i++)tri(face(x,y),face(e[i][0],e[i][1]),face(e[(i+1)%e.length][0],e[(i+1)%e.length][1]));
  }
  if(g!==input)g.dispose();
  input.dispose();
  return new T.BufferGeometry()
    .setAttribute('position',new T.Float32BufferAttribute(positions,3))
    .setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    .setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
}
