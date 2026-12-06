// Close-up-only procedural studio models. Never import this from the world model factory.
// Dimensions are expressed in the existing +Z-forward model space. Two extra material
// batches maximum, no maps, canvas, loaders, render loops or per-frame vertex work.
import * as T from 'three';
import {mergeGeometries} from '../vendor/addons/utils/BufferGeometryUtils.js';

const V=a=>new T.Vector3(...a), BOTH=[-1,1], TAU=2*Math.PI;
const C={
  charcoal:0x293342, graphite:0x424d56, titanium:0x9ea8aa, steel:0x687a88,
  ivory:0xede2bb, copper:0xb88457, gold:0xc0904f, champagne:0xe6c486,
  leaf:0x839a80, fern:0x536e64, rind:0x7d5a4c, wine:0x623f49, bone:0xd6b58f,
  violet:0x48394b, obsidian:0x283339, teal:0x376575, ink:0x28333c,
  signal:0xffb777, ice:0x8be1eb, cold:0x6cb8f0, acid:0xb5db78, pale:0xd3edfe,
};
// A short swept profile with an elliptical cross-section. Useful for cuticle
// lips, leather seals, decorative cords and mechanical strokes. Closed tips.
function sweep(points,radii,aspect=1,steps=10,sides=7) {
  const curve=new T.CatmullRomCurve3(points.map(V)), frame=curve.computeFrenetFrames(steps,false);
  const pos=[],ids=[]; let ct=0;
  for(let i=0;i<=steps;i++){
    const t=i/steps,k=t*(radii.length-1),j=Math.min(radii.length-2,Math.floor(k)),r=T.MathUtils.lerp(radii[j],radii[j+1],k-j),c=curve.getPointAt(t);
    for(let h=0;h<sides;h++){
      const u=TAU*h/sides,v=c.clone().addScaledVector(frame.normals[i],r*Math.cos(u)).addScaledVector(frame.binormals[i],r*aspect*Math.sin(u));
      pos.push(v.x,v.y,v.z);ct++;
      if(i){const a=(i-1)*sides+h,b=(i-1)*sides+(h+1)%sides;ids.push(a,b,b+sides,a,b+sides,a+sides);}
    }
  }
  for(const [i,end] of [[0,false],[steps,true]]){
    const c=curve.getPointAt(i/steps),k=ct++;pos.push(c.x,c.y,c.z);
    for(let h=0;h<sides;h++){let a=i*sides+h,b=i*sides+(h+1)%sides;ids.push(...(end?[k,a,b]:[k,b,a]));}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ids);g.computeVertexNormals();return g;
}
// Closed cambered plates with a dark edge and a small domed center. The
// pointed leaf profile and clipped machine panel have distinct silhouettes.
function plate(x,y,z,w,h,d,roll=0,yaw=0,leaf=false) {
  const outline=leaf?[[0,1],[.67,.64],[1,.13],[.84,-.37],[.39,-.79],[0,-1.12],[-.39,-.79],[-.84,-.37],[-1,.13],[-.67,.64]]:
    [[.66,.99],[1,.57],[1,-.50],[.66,-1],[-.66,-1],[-1,-.50],[-1,.57],[-.66,.99]];
  const p=[],id=[],N=outline.length;
  for(const [f,dy] of [[.89,-.16],[1,.16],[.80,.71]]) for(const [u,v] of outline)p.push(w*u*f,h*dy,d*v*f);
  p.push(0,h,leaf?.12*d:0,0,-.17*h,0);
  for(let i=0;i<N;i++){
    const j=(i+1)%N;
    for(let k=0;k<2;k++){let a=k*N+i,b=k*N+j;id.push(a,a+N,b+N,a,b+N,b);}
    id.push(2*N+i,3*N,2*N+j,i,j,3*N+1);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(id);
  // Outward normals are required for the camera to inspect either flank.
  const top=[id[id.length-6],id[id.length-5],id[id.length-4]].map(i=>new T.Vector3().fromArray(p,i*3));
  if(top[1].clone().sub(top[0]).cross(top[2].clone().sub(top[0])).y<0) for(let i=0;i<id.length;i+=3)[id[i+1],id[i+2]]=[id[i+2],id[i+1]];
  g.setIndex(id);g.computeVertexNormals();return g.rotateZ(roll).rotateY(yaw).translate(x,y,z);
}
function sphere(p,a,roll=0,n=12){return new T.SphereGeometry(1,n,Math.max(5,n>>1)).scale(...a).rotateZ(roll).translate(...p);}
function rod(a,b,rA,rB,n=10){a=V(a);b=V(b);let d=b.clone().sub(a);return new T.CylinderGeometry(rB,rA,d.length(),n).applyQuaternion(new T.Quaternion().setFromUnitVectors(V([0,1,0]),d.normalize())).translate(...a.lerp(b,.5).toArray());}
function hoop(p,axis,r,t,n=18){return new T.TorusGeometry(r,t,5,n).applyQuaternion(new T.Quaternion().setFromUnitVectors(V([0,0,1]),V(axis).normalize())).translate(...p);}

// A thin, tapering chitin scute follows an elliptical flank. Its center
// ridge rises from the skin; endpoints sink gently into the existing shell.
function bodyScute(side,section,z,half,theta,arc,rise=.035) {
  const P=[],I=[],rows=9,cols=4;
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    const t=i/rows,q=j/cols*2-1;
    const taper=.07+.93*Math.sin(Math.PI*t)**.65;
    const a=theta+q*arc*taper+.085*Math.sin(Math.PI*t);
    const zz=z+(2*t-1)*half+.022*q*taper;
    const [w,h,cy]=section(zz),dy=rise*(1-.77*q*q)*taper+.012;
    P.push(side*Math.sin(a)*(w+dy),cy+Math.cos(a)*(h+dy),zz);
    if(i&&j){const k=i*(cols+1)+j,b=k-cols-1; const face=[k,b,b-1,k,b-1,k-1];I.push(...(side<0?face:face.reverse()));}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
  const mid=Math.floor(rows/2)*(cols+1)+2,dir=new T.Vector3().fromBufferAttribute(g.attributes.normal,mid);
  if(dir.x*side+dir.y<0){for(let ii=0;ii<I.length;ii+=3)[I[ii+1],I[ii+2]]=[I[ii+2],I[ii+1]];g.setIndex(I);g.computeVertexNormals();} return g;
}
function guardianFlank(z) {
  const rings=[[-1.13,.13,.12,.56],[-.92,.55,.34,.73],[-.72,.744,.48,.80],[-.64,.826,.526,.81],[-.57,.825,.50,.82],[-.49,.87,.52,.84],[-.23,.92,.56,.84],[-.12,.943,.596,.84],[-.065,.930,.562,.84],[.06,.95,.60,.84],[.285,.817,.558,.79],[.35,.804,.548,.77],[.406,.757,.492,.755],[.56,.64,.43,.71],[.85,.28,.23,.59],[.98,.15,.12,.52]];
  const i=Math.max(1,rings.findIndex(([zz])=>zz>=z)),a=rings[i-1],b=rings[i],t=T.MathUtils.clamp((z-a[0])/(b[0]-a[0]),0,1);return [1,2,3].map(j=>T.MathUtils.lerp(a[j],b[j],t));
}
// An opaque, colored optical surface: broad strokes remain legible at
// portrait size without sorting transparency or a postprocessing/bloom pass.
// Rows are [z, topY, halfWidth, camber, centerX]; colors follow the cross cut.
function opticalStrip(rows,palette) {
  const nx=palette.length,positions=[],colors=[],idx=[];
  for(let r=0;r<rows.length;r++){
    const [z,y,w,h,x=0]=rows[r];
    for(let j=0;j<nx;j++){
      const q=2*j/(nx-1)-1;
      positions.push(x+w*q,y-h*q*q,z);
      const v=new T.Color(palette[j]);colors.push(...v.toArray().map(f=>Math.round(65535*f)));
      if(r&&j){const k=r*nx+j;idx.push(k,k-nx,k-1,k-1,k-nx,k-nx-1);}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(idx);g.computeVertexNormals();
  if(g.attributes.normal.getY(nx+1)<0){for(let j=0;j<idx.length;j+=3)[idx[j+1],idx[j+2]]=[idx[j+2],idx[j+1]];g.setIndex(idx);g.computeVertexNormals();}
  g.setAttribute('color',new T.BufferAttribute(new Uint16Array(colors),3,true));return g;
}
function bladeInset(s){ return opticalStrip([[.072,.113,.026,0,s*.024],[.27,.114,.095,0,s*.008],[.58,.113,.105,0,s*.038],[.84,.113,.066,0,s*.023],[1.065,.112,.003,0,s*.032]],[0x26c5cf,0x6de8e4,0xf0ffef,0x85ece8,0x35cbd5]).rotateX(-.21).rotateY(s*.24).translate(s*.52,.85,.47); }
const shapes={sweep,plate,sphere,rod,hoop,bodyScute,opticalStrip,bladeInset};
const lazyShapes=Object.fromEntries(Object.entries(shapes).map(([key,fn])=>[key,(...args)=>()=>fn(...args)]));
function artists(id,a,{sweep,plate,sphere,rod,hoop,bodyScute,opticalStrip,bladeInset}=shapes) {
  let {solid,glow}=a;
  if(id==='marine'){
    // Layered ocular seal and a gunmetal foregrip make the rifle readable
    // against the darker chest without making the helmet a white ball.
    solid('graphite',sphere([0,1.625,.218],[.222,.094,.057]));
    glow('ice',sphere([0,1.621,.254],[.185,.036,.037]));
    solid('steel',plate(0,1.68,.175,.214,.036,.074));
    // Stepped boot lips and generous shoulder trim still read at the real
    // 100 CSS-pixel presentation size; tiny rivets alone disappeared.
    for(const s of BOTH){
      solid('steel',sweep([[s*.287,1.446,.139],[s*.42,1.39,.23],[s*.58,1.27,.22],[s*.65,1.22,.09]],[.029,.042,.037,.018],.65,9));
      solid('graphite',sweep([[s*.563,1.22,.14],[s*.55,1.23,-.11],[s*.43,1.28,-.19]],[.035,.042,.025],.72,7));
      solid('steel',plate(s*.255,.155,.162,.119,.055,.085,-s*.03));
      solid('graphite',sweep([[s*.279,.74,.048],[s*.285,.69,.15],[s*.277,.57,.17]],[.041,.057,.035],.72,7));
    }
    for(const s of BOTH){
      solid('graphite',hoop([s*.227,1.60,.04],[s,0,0],.086,.018,13));
      solid('titanium',rod([s*.542,1.31,.15],[s*.562,1.32,.171],.047,.045));
      solid('steel',plate(s*.15,1.27,.186,.12,.041,.103,-s*.24));
    }
    solid('steel',rod([.2,1.02,.764],[.2,1.02,1.014],.105,.095,12));
    for(let i=0;i<3;i++){solid('charcoal',hoop([.2,1.02,.82+.065*i],[0,0,1],.10-.003*i,.015,14));}
    solid('titanium',hoop([.2,1.015,1.12],[0,0,1],.071,.014,14));
  }else if(id==='dragoon'){
    // Four independent exposed sockets and narrow gold greaves instead of
    // widening the central pod or joining legs into a flat footplate.
    for(const s of BOTH)for(const f of BOTH){
      solid('gold',rod([s*.606,.855,f*.52],[s*.677,.855,f*.52],.125,.118,12));
      solid('charcoal',hoop([s*.676,.855,f*.52],[s,0,0],.080,.023,14));
      glow('ice',sphere([s*.681,.855,f*.52],[.014,.051,.051]));
      solid('champagne',sweep([[s*.631,.745,f*.53],[s*.66,.58,f*.534],[s*.637,.34,f*.482]],[.081,.088,.036],.80,7));
      solid('graphite',sweep([[s*.557,.733,f*.477],[s*.536,.52,f*.41],[s*.564,.31,f*.414]],[.047,.031,.037],.9,7));
    }
    solid('gold',hoop([0,1.02,.647],[0,0,1],.122,.019,16));
    solid('champagne',hoop([0,1.365,-.085],[0,1,0],.181,.014,20));
    for(const s of BOTH){
      solid('gold',sweep([[s*.295,1.143,.36],[s*.295,1.265,.20],[s*.258,1.325,-.021],[s*.237,1.253,-.33]],[.039,.064,.057,.022],.65,10));
      solid('teal',sweep([[s*.182,1.078,.587],[s*.170,1.141,.549],[s*.140,1.182,.503]],[.024,.040,.021],.76,7));
    }
  }else if(id==='firebat'){
    for(const s of BOTH){
      const x=s*.611;
      solid('titanium',hoop([x,.854,1.147],[0,0,1],.170,.021,18));
      for(let i=0;i<4;i++){
        const u=TAU*i/4+.25; solid('copper',rod([x+Math.cos(u)*.14,.854+Math.sin(u)*.14,1.08],[x+Math.cos(u)*.14,.854+Math.sin(u)*.14,1.16],.019,.022,6));
      }
      solid('copper',sweep([[s*.33,1.57,-.62],[s*.446,1.54,-.69],[s*.505,1.33,-.61],[s*.571,1.22,-.32]],[.027,.03,.028,.034],1,10));
      solid('graphite',hoop([s*.326,1.01,-.60],[0,1,-.08],.194,.020,15));
      solid('steel',plate(s*.58,1.385,.214,.144,.038,.079,-s*.13));
    }
    solid('charcoal',sphere([0,1.30,.465],[.138,.111,.051]));
    for(let j=-1;j<=1;j++)solid('titanium',rod([j*.047,1.249,.508],[j*.047,1.326,.51],.010,.012,6));
  }else if(id==='zealot'){
    // Reclaim the face from the tall shoulder line. Classic Protoss cues:
    // smooth mouthless mask, raised brow and a swept-back neural cord.
    solid('teal',sphere([0,1.74,.119],[.153,.201,.139],0,18));
    solid('graphite',sweep([[0,1.79,-.049],[.018,1.78,-.27],[.106,1.60,-.405],[.145,1.32,-.436]],[.084,.067,.044,.011],.71,10));
    for(const s of BOTH){
      // A genuinely tapered white-hot center reads as energy rather than a
      // uniformly cyan plastic paddle. Bank the profile with the blade itself.
      glow(null,bladeInset(s));
      solid('gold',sweep([[s*.046,1.91,.09],[s*.113,1.89,.16],[s*.154,1.81,.184],[s*.135,1.72,.202]],[.026,.035,.034,.010],.73,10));
      glow('ice',sweep([[s*.034,1.788,.259],[s*.076,1.802,.240],[s*.128,1.818,.201]],[.006,.019,.004],.66,6,6));
      solid('champagne',sweep([[s*.061,1.698,.225],[s*.114,1.68,.187],[s*.142,1.71,.129]],[.008,.022,.011],.74,7,5));
      solid('champagne',sweep([[s*.20,1.65,-.04],[s*.201,1.52,.12],[s*.139,1.44,.206]],[.050,.049,.020],.70));
      glow('ice',sweep([[s*.047,1.62,.251],[s*.110,1.628,.246],[s*.169,1.646,.208]],[.009,.016,.005],.65,7));
      solid('gold',sweep([[s*.56,1.53,-.23],[s*.62,1.54,-.008],[s*.55,1.44,.218]],[.038,.046,.019],.7));
      solid('champagne',sweep([[s*.53,.92,.427],[s*.54,.91,.55],[s*.53,.90,.695]],[.11,.119,.07],.66,9));
      solid('teal',hoop([s*.533,.897,.66],[s*.14,-.20,1],.081,.017,12));
      solid('gold',plate(s*.267,.35,.19,.116,.07,.102));
    }
    solid('champagne',sweep([[-.22,1.185,.297],[0,1.058,.36],[.22,1.185,.297]],[.035,.041,.035],.70));
  }else if(id==='archon'){
    // Avoid another transparent shell. Two ribs per hand and sparse white
    // branches establish a shoulder, elbow and knuckle inside the existing aura.
    for(const s of BOTH){
      solid('teal',sweep([[s*.07,1.33,.256],[s*.22,1.46,.28],[s*.37,1.47,.238],[s*.54,1.32,.20]],[.044,.090,.10,.042],.67));
      glow('cold',sweep([[s*.10,1.32,.288],[s*.24,1.46,.323],[s*.42,1.45,.285]],[.010,.024,.006]));
      glow('ice',sweep([[s*.76,1.16,.375],[s*.845,1.13,.382],[s*.91,1.21,.33],[s*.89,1.30,.29]],[.016,.021,.014,.002],.80,8,5));
      glow('pale',sweep([[s*.13,1.68,.291],[s*.087,1.71,.316],[s*.032,1.725,.322]],[.006,.015,.004],.65,6));
    }
    glow('ice',sphere([0,1.20,.302],[.060,.137,.039]));
  }else if(id==='wraith'||id==='scout'){
    if(id==='wraith'){
      glow(null,opticalStrip([[.025,.682,.047,.028],[.14,.738,.122,.043],[.41,.649,.114,.043],[.515,.574,.047,.025]],[0x28404f,0x476a79,0x7eacb6,0xabced0,0x36566b]));
      for(const s of BOTH){
        solid('titanium',sweep([[s*.047,.646,.51],[s*.137,.662,.29],[s*.132,.707,.113],[s*.070,.686,.023]],[.015,.021,.022,.013],.84));
        solid('graphite',hoop([s*.528,.407,-1.222],[0,0,-1],.085,.018,16));
        glow('cold',rod([s*.528,.407,-1.236],[s*.528,.407,-1.242],.060,.050,14));
        solid('steel',plate(s*.513,.485,-.69,.112,.078,.13));
        solid('titanium',sweep([[s*.35,.53,-.60],[s*.49,.49,-.56],[s*.63,.43,-.45]],[.017,.025,.013]));
      }
      solid('steel',sweep([[-.124,.654,.28],[0,.688,.26],[.124,.654,.28]],[.015,.016,.015]));
    }else {
      glow(null,opticalStrip([[-.24,.650,.059,.020],[.02,.717,.126,.057],[.24,.700,.100,.047],[.507,.565,.019,.013]],[0x3e6a71,0x71aaa9,0xf3ebbc,0xadd8ce,0x4f939c]));
      for(const s of BOTH){
        solid('gold',sweep([[s*.05,.561,.51],[s*.116,.637,.31],[s*.157,.657,.082],[s*.13,.647,-.14]],[.014,.018,.019,.009]));
        solid('champagne',sweep([[s*.832,.471,-.514],[s*.838,.47,-.28],[s*.695,.46,-.022],[s*.61,.451,.167]],[.026,.032,.021,.011],.6));
        solid('teal',hoop([s*.736,.363,-.84],[0,0,-1],.061,.013,16));
      }
      glow('ice',sweep([[0,.539,.58],[0,.491,.72],[0,.465,.85]],[.011,.015,.004]));
    }
  }else if(id==='valkyrie'){
    for(const s of BOTH){
      for(const x of [.783,1.055])for(const y of [.354,.506]){
        solid('titanium',hoop([s*x,y,1.223],[0,0,1],.085,.013,14));
        solid('copper',hoop([s*x,y,1.234],[0,0,1],.059,.008,12));
      }
      // The pod shoulders are two separate nacelles across a central keel,
      // not an ivory brick. Three broad overlapping shutters slope back.
      for(const [z,y,w] of [[.82,.659,.204],[.62,.686,.224],[.42,.691,.245]]){
        solid('steel',plate(s*.889,y,z,w,.052,.103,-s*.08,-s*.13));
        solid('titanium',sweep([[s*(.889-w*.7),y+.032,z+.084],[s*.90,y+.060,z+.095],[s*(.889+w*.72),y+.034,z+.055]],[.009,.014,.006],.72,6,5));
      }
      solid('steel',sweep([[s*.37,.65,-.94],[s*.46,.68,-.81],[s*.49,.68,-.51]],[.083,.103,.05],.68,7));
      solid('graphite',sweep([[s*.67,.71,.79],[s*.66,.74,.53],[s*.70,.76,.34]],[.034,.035,.017]));
      for(let j=0;j<3;j++)solid('steel',plate(s*.42,.71,.15+j*.14,.138,.042,.036));
      solid('titanium',hoop([s*.67,.395,-1.231],[0,0,-1],.145,.024,16));
    }
    solid('graphite',sweep([[-.164,.995,-.356],[0,1.026,-.34],[.164,.995,-.356]],[.02,.024,.020]));
  }else if(id==='battlecruiser'){
    for(const s of BOTH){
      solid('steel',sweep([[s*.47,.617,-1.34],[s*.55,.674,-1.14],[s*.56,.669,-.86],[s*.51,.665,-.72]],[.045,.055,.056,.03],.7,12));
      for(let i=0;i<4;i++)solid('graphite',plate(s*.466,.671,-1.27+i*.14,.093,.032,.037));
      solid('titanium',sweep([[s*.67,.615,1.64],[s*.767,.667,1.464],[s*.785,.685,1.285]],[.019,.03,.018]));
      for(let i=0;i<3;i++)glow('signal',sphere([s*(.40+.12*i),.53,1.81-i*.015],[.028,.014,.018]));
    }
    // Stepped bridge glazing, bow armor, service bays and centered heat
    // exchangers drawn from our Blender display study, in unbaked model space.
    for(const s of BOTH) {
      // A sequence of wedge shoulders defines a keel when seen broadside;
      // the long open neck is intentionally not filled into a flat hull.
      for(const [z,pitch] of [[.05,.02],[.30,.006],[.57,-.004]]){
        solid('graphite',plate(s*.186,.663+pitch,z,.107,.039,.18,-s*.25,-s*.14));
        solid('steel',plate(s*.187,.684+pitch,z-.024,.087,.045,.145,-s*.25,-s*.14));
      }
      solid('titanium',sweep([[s*.24,.793,-.59],[s*.33,.902,-.61],[s*.371,.985,-.677]],[.032,.042,.022],.8,8));
      solid('steel',plate(s*.12,1.068,-.466,.097,.040,.082,-s*.07));
      for (let j=0;j<3;j++) {
        const x=s*(.041+j*.048);
        glow('ice',plate(x,1.028,-.379,.019,.018,.016));
        const q=1.19+j*.19;
        solid('graphite',plate(s*.65,.388-j*.018,q,.121,.037,.076,-s*.18));
        glow('signal',plate(s*.682,.390-j*.018,q+.043,.028,.010,.017));
        solid('steel',plate(s*(.67+.036*j),.635-.018*j,1.55+.055*j,.071,.029,.041,-s*.22));
      }
    }
    for(let j=0;j<5;j++) {
      solid('graphite',plate(0,.71-j*.025,-.194+j*.124,.134-j*.006,.021,.033));
      solid('titanium',plate(0,.724-j*.025,-.194+j*.124,.055,.010,.011));
    }
    for(const x of [-.51,0,.51]){
      solid('titanium',hoop([x,.399,-1.636],[0,0,-1],.15,.019,18));
      glow('cold',hoop([x,.399,-1.649],[0,0,-1],.096,.014,16));
    }
  }
  else if(id==='warbringer'){
    // Alternating shell collars and curled tarsal pads stop the segmented
    // chassis reading like one gold tube. No depiction of a live ammunition count.
    for(const [z,w,y] of [[-1.18,.5,.96],[-.70,.75,1.20],[-.12,.85,1.27],[.47,.72,1.10],[.96,.53,.86]]){
      for(const s of BOTH){
        solid('gold',sweep([[s*.055,y+.003,z+.045],[s*w*.34,y-.014,z+.082],[s*w*.65,y-.092,z+.13],[s*w*.82,y-.18,z+.12]],[.012,.021,.027,.012],.72,8));
        solid('teal',sweep([[s*w*.76,.44,z+.03],[s*w*.94,.34,z+.16],[s*w*.94,.23,z+.22]],[.070,.073,.044],.78,7));
      }
    }
    solid('champagne',hoop([0,.45,1.495],[0,0,1],.18,.027,20));
    for(const s of BOTH)solid('champagne',sweep([[s*.507,.63,1.06],[s*.46,.645,1.29],[s*.32,.584,1.48]],[.049,.045,.012],.68));
  }else if(id==='hydralisk'){
    for(const s of BOTH){
      solid('bone',sweep([[s*.208,1.52,.65],[s*.288,1.48,.60],[s*.338,1.45,.51]],[.028,.036,.009],.66));
      solid('wine',sweep([[s*.32,1.39,.39],[s*.36,1.28,.42],[s*.285,1.19,.435]],[.055,.050,.028],.7));
      for(let j=0;j<4;j++){
        const y=.61+j*.127, z=.293+j*.018;
        solid('bone',sweep([[s*.18,y+.067,z],[s*.254,y+.033,z+.014],[s*.285,y-.008,z-.039]],[.010,.025,.008],.55,6,6));
      }
      for(let i=0;i<3;i++){
        const x=s*(.105+i*.042),z=.804-i*.02;
        solid('ivory',sweep([[x,1.363,z],[x+s*.009,1.321,z+.027],[x+s*.016,1.281,z+.018]],[.021,.013,.002],1,5,5));
      }
    }
  }else if(id==='guardian'){
    // Low mouth, palps and folded gill fans point forward, away from the
    // smooth high shell. One asymmetric cuticle pattern is not an aircraft grille.
    solid('fern',sphere([0,.357,1.158],[.212,.145,.140]));
    solid('wine',sphere([0,.334,1.244],[.152,.09,.083]));
    glow('acid',sphere([0,.321,1.303],[.080,.047,.033]));
    for(const s of BOTH){
      // Broad, shell-hugging sea-green side plates. A two-pixel-wide rim
      // disappears in this viewport; overlap larger biological forms instead.
      for(const [z,l,t,c] of [[-.73,.19,.91,'fern'],[-.37,.25,1.00,'leaf'],[.07,.24,1.08,'fern'],[.43,.17,1.01,'leaf']]){
        solid(c,bodyScute(s,guardianFlank,z,l,t,.29,.061));
        solid('leaf',bodyScute(s,guardianFlank,z-l*.11,l*.74,t+.19,.045,.079));
      }
      solid('bone',sweep([[s*.157,.403,1.155],[s*.216,.375,1.241],[s*.196,.286,1.323],[s*.128,.258,1.36]],[.051,.048,.025,.006],.78));
      for(let j=0;j<4;j++){
        const z=-.59+.185*j, w=1-Math.abs(j-2)*.042;
        solid('fern',plate(s*.810*w,.67,z,.100,.048,.117,-s*.63,-s*.22,true));
      }
      for(const [z,y,w] of [[-.68,1.31,.44],[-.22,1.387,.49],[.29,1.298,.40]]){
        solid('leaf',sweep([[s*.10,y+.006,z],[s*w*.67,y-.035,z+.06],[s*w,y-.075,z+.080]],[.010,.023,.009],.62,7));
      }
      solid('rind',sweep([[s*.735,.50,.58],[s*.78,.44,.74],[s*.71,.438,.93]],[.043,.037,.003],.9));
    }
  }else if(id==='mutalisk'){
    const wing=(s,u,v)=>{
      const lead=.33+.34*Math.sin(Math.PI*u)-1.08*u*u,chord=(1-u)*(.74+.60*Math.sin(Math.PI*u)),notch=.27*Math.sin(3*Math.PI*u)**2*Math.sin(Math.PI*u);
      return [s*(.22+1.56*u),.55+.22*Math.sin(Math.PI*u)+.115*u+.10*Math.sin(Math.PI*v)*Math.sin(Math.PI*u)-.11*v*Math.sin(Math.PI*u)+.003,lead-v*(chord-notch)];
    };
    for(const s of BOTH){
      for(const [root,tip,tail] of [[.14,.30,.40],[.30,.48,.54],[.49,.70,.63],[.66,.84,.72]]){
        const pts=[[root,.14],[(root+tip)*.5,.34],[tip,.57],[tip+.025,tail+.13]].map(([u,v])=>wing(s,u,v));
        solid('wine',sweep(pts,[.021,.015,.010,.002],.65,7,5));
      }
      solid('bone',sweep([wing(s,.25,0),[s*.62,.79,.30],[s*.66,.80,.14]],[.047,.026,.003],.80,7));
    }
  }else if(id==='scourge'){
    for(const s of BOTH){
      // Small ribbed pocket wrapping soft abdomen, amber tips lead the eye
      // to the forward prongs; two short folded fins remain distinct.
      const eggSection=z=>{const r=Math.sqrt(Math.max(.015,1-((z+.065)/.34)**2));return [.283*r,.245*r,.46];};
      for(const [z,l,angle,tone] of [[-.25,.072,1.14,'wine'],[-.13,.085,1.09,'rind'],[.01,.078,1.15,'wine']]){
        solid(tone,bodyScute(s,eggSection,z,l,angle,.44,.018));
        solid('bone',bodyScute(s,eggSection,z-.011,.061,angle+.27,.060,.022));
      }
      for(let i=0;i<4;i++){
        const z=.10-i*.097,y=.47-i*.012,w=(1-i*.09);
        solid(i===0?'bone':'rind',sweep([[s*.05,y+.161*w,z+.032],[s*.175*w,y+.11*w,z],[s*.245*w,y+.012,z-.009],[s*.19*w,y-.092*w,z-.031]],[.009,.016,.022,.007],.64,8,5));
      }
      glow('acid',sphere([s*.151,.504,.300],[.025,.018,.036]));
      solid('bone',sweep([[s*.17,.46,.34],[s*.182,.494,.49],[s*.138,.529,.615]],[.037,.030,.004],.8,8));
    }
  }else if(id==='corsair'){
    // Protoss inset wing chevrons and collar-mounted glow, not a conventional jet canopy.
    for(const s of BOTH){
      solid('gold',sweep([[s*.56,.523,.06],[s*.728,.550,.11],[s*.79,.554,.17],[s*.86,.552,.30]],[.008,.018,.017,.006],.63,6,5));
      solid('champagne',sweep([[s*.832,.532,.391],[s*.96,.516,.526],[s*1.049,.492,.68]],[.009,.018,.006],.70,6,5));
      glow('ice',sweep([[s*.109,.548,-.25],[s*.140,.584,.033],[s*.124,.608,.213]],[.006,.011,.005],.64,5,5));
      solid('charcoal',plate(s*.43,.463,-.375,.07,.047,.12,s*.24,-s*.20));
    }
  }else if(id==='goliath'){
    // Distinguishable missile wells, feet with inset tread plates, fastener seams.
    for(const s of BOTH){
      for(const t of BOTH)for(const u of BOTH)
        solid('steel',hoop([s*.65+t*.075,1.185+u*.051,.348],[0,0,1],.036,.010));
      solid('titanium',plate(s*.35,.246,.311,.128,.023,.116));
      for(const z of [-.24,-.107,.025])
        solid('charcoal',rod([s*.483,1.253,z],[s*.513,1.254,z],.020,.020,6));
      glow('signal',sweep([[s*.219,1.238,.483],[s*.209,1.254,.485],[s*.209,1.270,.485]],[.005,.009,.004],.88,4,5));
    }
  }else if(id==='zergling'){
    // Overlapping chitin seams and twin curved fangs. Keep the tiny field model unburdened.
    for(const s of BOTH){
      for(const [z,y] of [[-.44,.542],[-.21,.598],[.04,.590],[.26,.574]])
        solid('rind',sweep([[s*.043,y,z+.033],[s*.139,y-.017,z],[s*.223,y-.069,z-.04]],[.007,.021,.008],.73,5,5));
      solid('bone',sweep([[s*.133,.273,.718],[s*.178,.253,.793],[s*.168,.219,.868]],[.022,.015,.004],.80,6,6));
      glow('signal',sphere([s*.153,.471,.590],[.036,.023,.018]));
    }
  }else if(id==='ultralisk'){
    for(const s of BOTH){
      // Tusk collars seat the ivory in its cheek instead of a floating
      // white crescent. Worn lateral growth lines do not recolor the tips.
      const teeth=[
        [[s*.39,.56,1.06],[s*.51,.56,1.165],[s*.59,.53,1.23]],
        [[s*.60,.55,1.24],[s*.67,.51,1.36],[s*.72,.49,1.45]]];
      for(const [j,pts] of teeth.entries())solid(j?'copper':'rind',sweep(pts,[j?.122:.182,j?.145:.197,j?.095:.17],.77,6,10));
      solid('bone',sweep([[s*.26,.90,1.195],[s*.34,.95,1.142],[s*.42,.92,1.05]],[.023,.039,.012],.77,8));
      for(const [z,y,w] of [[-.81,1.35,.48],[-.37,1.49,.57],[.12,1.49,.53],[.59,1.36,.42]]){
        solid('rind',sweep([[s*.21,y,z+.05],[s*.35,y+.012,z+.025],[s*w,y-.02,z-.07]],[.012,.035,.011],.66,8,6));
      }
    }
  }
}
function batch(entries) {
  if(!entries.length)return null;
  const pieces=entries.map(([key,source])=>{
    const g=source, n=g.getAttribute('position').count;
    if(!g.index)g.setIndex(Array.from({length:n},(_,i)=>i));
    for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal'&&(key!==null||k!=='color'))g.deleteAttribute(k);
    if(key===null)return g;
    const c=new T.Color(C[key]), colors=new Uint16Array(3*n);
    const rgb=c.toArray().map(x=>Math.round(65535*x));
    for(let i=0;i<n;i++)colors.set(rgb,3*i);
    g.setAttribute('color',new T.BufferAttribute(colors,3,true));return g;
  });
  const g=mergeGeometries(pieces);for(const p of pieces)p.dispose();return g;
}
export function polishedDossierModel(kind,base) {
  // Every new vertex is owned by this one portrait. The caller still owns
  // base geometry/materials; never mutate/dispose the battlefield caches.
  const parts=[],lights=[];
  artists(kind,{solid:(k,g)=>parts.push([k,g]),glow:(k,g)=>lights.push([k,g])});
  return finish(kind,base,parts,lights);
}
function finish(kind,base,parts,lights){
  const geometries={...base.geometries},materials={...base.materials},own=[];
  const biological=['guardian','hydralisk','mutalisk','scourge','ultralisk','zergling'].includes(kind);
  for(const [id,entries] of [['studioDetail',parts],['studioLight',lights]]){
    const g=batch(entries);if(!g)continue;
    const m=id==='studioLight'?new T.MeshBasicMaterial({vertexColors:true}):
      new T.MeshStandardMaterial({vertexColors:true,roughness:biological?.61:.43,metalness:biological?.04:.30});
    geometries[id]=g;materials[id]=m;own.push(g,m);
  }
  return {geometries, materials,dispose(){for(const d of own)d.dispose();base.dispose?.();}};
}

// Break only the CPU work of this optional source-art pass into short tasks.
// No simulation callbacks or animation frames are added. A weak/overloaded
// device can keep showing its ordinary still while the selected mesh is made.
export async function polishedDossierModelAsync(kind,base,{
  sliceMs=2.25, stale=()=>false, now=()=>performance.now(),
  yieldWork=()=>globalThis.scheduler?.yield?.()??new Promise(ok=>setTimeout(ok,0)), onSlice=null
}={}){
  const jobs=[],parts=[],lights=[];
  artists(kind,{solid:(key,make)=>jobs.push([parts,key,make]),glow:(key,make)=>jobs.push([lights,key,make])},lazyShapes);
  let start=now();
  const check=()=>{if(stale())throw new Error('Portrait superseded');};
  try{
    check();
    for(let i=0;i<jobs.length;i++){
      const [dest,key,make]=jobs[i];dest.push([key,make()]);
      const t=now()-start;
      if(t>=sliceMs&&i+1<jobs.length){onSlice?.(t);await yieldWork();check();start=now();}
    }
    // Leave material batching for one fresh task after an expensive last part.
    const t=now()-start;if(t>=sliceMs){onSlice?.(t);await yieldWork();check();start=now();}
    const model=finish(kind,base,parts,lights);onSlice?.(now()-start);return model;
  }catch(reason){
    for(const [,g] of [...parts,...lights])g.dispose();
    throw reason;
  }
}
