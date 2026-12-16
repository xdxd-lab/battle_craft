// Independent render-only retrofit. Local +Z is forward; X/Z dimensions do not
// feed pathing, range or footprint. Use broad tapered markings, not recolored hulls.
import * as T from 'three';
import {mergeGeometries} from '../vendor/addons/utils/BufferGeometryUtils.js';
import {armor} from './detail-models.js';

// Ring loft with a ridged, flattened carapace, UVs and closed tips. Stations run
// aft to fore as [x,y,z,halfWidth,halfHeight]. No negative-scale mirror faces.
function loft(rows,n=6,band=false) {
  const p=[], uv=[], idx=[], crest=[];
  const a=(x,y,z,u,v)=>{p.push(x,y,z);uv.push(u,v)};
  rows.forEach(([x,y,z,w,h],i)=>{
    for(let j=0;j<n;j++){
      const t=2*Math.PI*j/n; a(x+w*Math.sin(t),y+h*Math.cos(t),z,j/n,i/(rows.length-1));
    }
  });
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<n;j++){
    const a=i*n+j,b=i*n+(j+1)%n,c=a+n,d=b+n;
    // Give the plate a contrasting dark edge out of the existing facets.
    // No duplicate faces, outline passes or triangles.
    (band&&Math.min(j,n-1-j)<(n>=8?2:1)?crest:idx).push(a,c,b,b,c,d);
  }
  for(const [i,front] of [[0,false],[rows.length-1,true]]){
    const [x,y,z]=rows[i],c=p.length/3; a(x,y,z,.5,.5);
    for(let j=0;j<n;j++){const u=i*n+j,v=i*n+(j+1)%n;
      if(front)idx.push(c,v,u);else idx.push(c,u,v);}
  }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(band?idx.concat(crest):idx);g.computeVertexNormals();
  if(!band)return g;
  const top=g.clone();top.setIndex(crest);g.setIndex(idx);return [g,top];
}
function egg(x,y,z,w,h,d,n){return new T.SphereGeometry(1,n,Math.max(4,n>>1)).scale(w,h,d).translate(x,y,z)}
function arc(points,r,n){
  const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
  return new T.TubeGeometry(curve,n,r,4,false);
}
// Keep insertion order and the renderer's vertex-color contract even when
// the main hull is rebuilt. Cached baseline geometries belong to the caller.
function addTo(base, additions, rebuilt) {
  const out={...base};
  for(const [key,extra] of Object.entries(additions)){
    if(!extra.length)continue;
    const original=base[key], retained=original&&!rebuilt.has(key)?original:null;
    const needsColor=!!original?.getAttribute('color');
    const owned=new Set(extra);
    try{
      const pieces=(retained?[retained,...extra]:extra).map(g=>{
        const q=g.index?g.toNonIndexed():g;
        if(q!==g)owned.add(q);
        if(needsColor&&!q.hasAttribute('color')){
          const n=q.attributes.normal,c=new Float32Array(n.count*3);
          for(let i=0;i<n.count;i++){
            const y=Math.abs(n.getY(i)),v=y>.93?.9:y>.2?1.34:.68;
            c.fill(v,i*3,i*3+3);
          }
          q.setAttribute('color',new T.BufferAttribute(c,3));
        }
        return q;
      });
      const geometry=mergeGeometries(pieces);
      if(!geometry)throw new Error(`Incompatible Protoss geometry: ${key}`);
      out[key]=geometry;
    }finally{
      for(const g of owned)g.dispose();
    }
  }
  return out;
}
export function protossPolish(kind,quality,base){
  if(!['dragoon','archon','scout','warbringer','zealot'].includes(kind))return base;
  const high=quality==='high',n=high?10:7;
  const A={hull:[],dark:[],lamp:[],seatPrimary:[],seatSecondary:[]};
  const rebuilt=new Set();
  const ridge=(key,s,rows,band=false)=>{
    const result=loft(rows.map(([x,y,z,w,h])=>[x*s,y,z,w,h]),high?8:6,band);
    if(band){A.dark.push(result[0]);A[key].push(result[1]);}else A[key].push(result);
  };
  if(kind==='dragoon'){
    // Low central pod meets four outboard hip sockets. The gold thigh and shin
    // overlap their graphite joints, leaving an actual load path to each foot.
    for(const key of ['hull','dark','lamp'])rebuilt.add(key);
    const strut=(a,b,rA,rB,k)=>{
      const start=new T.Vector3(...a),end=new T.Vector3(...b),v=end.clone().sub(start);
      return new T.CylinderGeometry(rB,rA,v.length(),k,1,true)
        .applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()))
        .translate(...start.lerp(end,.5).toArray());
    };
    ridge('hull',1,[[0,.99,-.65,.12,.089],[0,1.042,-.48,.405,.197],[0,1.07,-.23,.465,.305],
      [0,1.056,.063,.456,.307],[0,1.022,.32,.369,.222],[0,1.00,.51,.255,.154],[0,1.001,.63,.15,.095]]);
    ridge('dark',1,[[0,.859,-.424,.24,.095],[0,.866,-.155,.402,.155],
      [0,.875,.151,.388,.148],[0,.924,.425,.19,.115]]);
    A.dark.push(egg(0,1.319,-.108,.229,.096,.238,n));
    A.lamp.push(egg(0,1.369,-.085,.158,.078,.175,n),egg(0,1.005,.64,.125,.105,.103,n));
    for(const s of [-1,1]){
      ridge('dark',s,[[.19,1.171,-.469,.07,.06],[.29,1.239,-.285,.119,.106],
        [.305,1.235,.007,.112,.115],[.257,1.21,.247,.106,.087],[.174,1.093,.49,.036,.043]]);
      ridge('seatPrimary',s,[[.214,1.258,-.392,.024,.011],[.288,1.329,-.266,.076,.026],
        [.306,1.339,-.085,.070,.027],[.287,1.318,.112,.058,.024],[.238,1.257,.269,.018,.012]]);
      for(const f of [-1,1]){
        const hip=[s*.286,.927,f*.259],knee=[s*.620,.859,f*.523],
          ankle=[s*.600,.238,f*.457],toe=[s*.651,.090,f*.553];
        A.hull.push(strut(hip,knee,.136,.158,high?7:6),
          strut([s*.617,.763,f*.514],ankle,.122,.079,high?7:6));
        A.dark.push(egg(...knee,.154,.135,.138,6),
          strut(ankle,toe,.077,.082,6));
        // One wide contact pad reads as a digit, not a tripod wire.
        ridge('hull',s,[[.625,.093,f*.557-.106,.041,.054],
          [.642,.10,f*.557,.092,.081],[.652,.065,f*.557+.119,.074,.047]]);
        if(f>0)ridge('seatSecondary',s,[[.588,.954,.448,.024,.014],[.608,.988,.518,.073,.023],[.632,.950,.594,.032,.013]]);
      }
    }
  }else if(kind==='archon'){
    // Retain the neutral blue aura material, smooth its perimeter and trim
    // bright lower rails. The broad outer halo is energetically irregular but
    // doesn't read as a hard team-colored shield or faceted transparent die.
    rebuilt.add('hull'); rebuilt.add('lamp');
    const aura=egg(0,1.17,-.04,1.08,1.01,.64,high?28:18),p=aura.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),fade=Math.sin(Math.PI*(y-.16)/2.02);
      p.setXYZ(i,x*(.971+.045*Math.sin(z*6+y*3)*fade)+.032*fade,y,z+.041*Math.sin(y*5+x*4)*fade);
    }
    // Preserve analytical sphere normals for smooth broad highlights, even at
    // the duplicated UV seam and poles.
    A.hull.push(aura);
    A.lamp.push(egg(0,1.17,.237,.135,.218,.073,n));
    for(const s of [-1,1]){
      A.dark.push(egg(s*.735,1.07,.27,.172,.235,.143,n));
      A.lamp.push(egg(s*.085,1.736,.308,.041,.024,.017,n));
      A.lamp.push(arc([[s*.67,.97,.31],[s*.75,1.10,.37],[s*.80,1.24,.25],[s*.89,1.34,.18]],.020,high?8:5));
      A.seatPrimary.push(arc([[s*.245,1.58,.137],[s*.366,1.62,.08],[s*.515,1.534,.015]],.060,high?7:4));
      A.seatSecondary.push(egg(s*.76,1.137,.374,.071,.094,.032,n));
    }
    if(high){
      for(const [x,y,z,k] of [[.86,1.20,-.12,.036],[-.78,.66,.24,.029],[.12,2.14,-.12,.032],[.54,.41,.18,.024]])
        A.lamp.push(new T.OctahedronGeometry(k).scale(.66,1.42,.72).translate(x,y,z));
    }
  }else if(kind==='scout'){
    // Remove the filled triangle. The swept arms join at the rear and leave
    // broad clear bays alongside the forward fuselage; no single-pixel struts.
    rebuilt.add('hull');
    ridge('hull',1,[[0,.416,-.791,.099,.073],[0,.42,-.52,.233,.124],[0,.412,-.178,.258,.14],
      [0,.421,.233,.20,.106],[0,.438,.561,.10,.071],[0,.439,.85,.047,.037],[0,.407,1.0,.012,.013]]);
    ridge('dark',1,[[0,.49,-.53,.072,.045],[0,.55,-.17,.232,.112],[0,.549,.24,.19,.092],[0,.48,.65,.045,.051]]);
    ridge('lamp',1,[[0,.595,-.24,.064,.037],[0,.639,.02,.124,.059],[0,.631,.24,.094,.050],[0,.54,.51,.018,.012]]);
    for(const s of [-1,1]){
      const spar=[[.117,-.42],[.276,-.573],[.978,-.785],[1.02,-.704],
        [.872,-.445],[.68,-.256],[.451,-.196],[.231,-.092]].map(([x,z])=>[x*s,z]);
      A.hull.push(armor(s>0?spar:spar.reverse(),0,.332,0,high?1.053:1,1,.085,.018));
      ridge('hull',s,[[.736,.36,-.829,.088,.069],[.802,.421,-.648,.158,.118],[.749,.444,-.382,.149,.129],
        [.628,.452,-.069,.117,.098],[.519,.443,.214,.079,.066],[.454,.405,.48,.049,.042],[.428,.367,.693,.013,.016]]);
      // Inset the seat stripe in a graphite rail, leaving a dark boundary
      // even for the amber seat on gold plating. Reuse the loft's side faces.
      ridge('seatPrimary',s,[[.775,.518,-.746,.052,.025],[.803,.548,-.604,.139,.044],[.744,.573,-.355,.138,.042],[.655,.556,-.115,.067,.025]],true);
      ridge('seatSecondary',s,[[.632,.556,-.108,.035,.019],[.564,.538,.106,.075,.026],[.497,.495,.287,.039,.019]]);
      A.lamp.push(egg(s*.735,.36,-.843,.053,.043,.022,n));
    }
  }else if(kind==='warbringer'){
    // Scarab launch cleft framed by two swept mandibles; three colored
    // segmented shoulder shields mark a slow broad crawler, not a gunship.
    for(const s of [-1,1]){
      ridge('dark',s,[[.54,.49,.71,.12,.112],[.55,.556,1.01,.154,.145],[.48,.59,1.27,.093,.118],[.29,.56,1.52,.037,.048]]);
      for(const [z,y,w] of [[-.72,.77,.76],[-.12,.81,.86],[.47,.70,.73]]){
        ridge('seatPrimary',s,[[w*.42,y+.309,z-.19,.026,.022],[w*.47,y+.396,z-.084,.154,.069],[w*.52,y+.361,z+.059,.137,.065],[w*.54,y+.267,z+.158,.021,.026]],true);
      }
      ridge('seatSecondary',s,[[.52,.681,.91,.044,.034],[.54,.694,1.048,.106,.045],[.484,.686,1.238,.039,.033]]);
    }
  }else if(kind==='zealot'){
    // Raised shoulder guards with open neck line, descending neural braid and
    // raised vambraces. Keep the original pair of forward psi blades dominant.
    ridge('dark',1,[[0,1.04,-.41,.031,.042],[0,1.27,-.38,.081,.093],[0,1.51,-.279,.104,.103],[0,1.73,-.138,.061,.083]]);
    for(const s of [-1,1]){
      // The raised guard is a graphite socket; its gold lower shoulder remains.
      ridge('dark',s,[[.525,1.42,-.3,.04,.04],[.492,1.479,-.168,.164,.158],[.451,1.475,.018,.182,.168],[.428,1.41,.232,.108,.113],[.42,1.35,.314,.035,.044]]);
      ridge('seatPrimary',s,[[.513,1.515,-.236,.032,.025],[.482,1.634,-.122,.13,.033],[.453,1.65,.024,.126,.037],[.429,1.559,.181,.048,.026]]);
      ridge('seatSecondary',s,[[.497,1.046,.264,.041,.025],[.527,1.038,.394,.105,.04],[.542,.976,.555,.066,.028]]);
      ridge('hull',s,[[.111,1.64,-.136,.052,.059],[.143,1.77,-.125,.077,.094],[.12,1.80,.035,.051,.080],[.072,1.73,.179,.018,.036]]);
    }
  }
  return addTo(base,A,rebuilt);
}
