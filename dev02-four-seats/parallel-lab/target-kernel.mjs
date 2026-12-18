// A snapshot is a contiguous structure-of-arrays; all IDs, coordinates and
// scores retain JS Number precision. A signed 1-based output encodes a row,
// not an ID: +row is in weapon range, -row is a pursuit, zero means no target.
import {bwLengthPx} from '../combat-reach.mjs';
export const LANES=16;
export function scanPacked(d,n,from,to){
  const out=new Int32Array(to-from);
  const id=0,team=n,alive=2*n,air=3*n,mask=4*n,l=5*n,t=6*n,r=7*n,b=8*n,cx=9*n,cz=10*n,max=11*n,rg=12*n,ra=13*n,lock=14*n,prev=15*n;
  for(let i=from;i<to;i++){
    const m=d[max+i];if(m<0)continue; // special Scourge path is never speculated
    const dom=d[air+i],attacks=d[mask+i],who=d[team+i],ll=d[l+i],tt=d[t+i],rr=d[r+i],bb=d[b+i],x=d[cx+i],z=d[cz+i];
    const eligible=j=>j>=0 && d[alive+j] && d[team+j]!==who && (attacks & (1<<d[air+j]));
    const gap=j=>bwLengthPx(Math.max(0,ll-d[r+j],d[l+j]-rr),Math.max(0,tt-d[b+j],d[t+j]-bb));
    const reach=j=>d[(d[air+j]?ra:rg)+i],tier=j=>(d[mask+j]&(1<<dom))?0:d[mask+j]?2:3;
    const locked=d[lock+i],old=d[prev+i];if(eligible(locked)&&gap(locked)<=reach(locked)){out[i-from]=locked+1;continue;}
    const pg=eligible(old)?gap(old):Infinity,keep=pg<=m,inRange=keep&&pg<=reach(old),rank=keep?tier(old):Infinity;
    if(inRange&&rank===0){out[i-from]=old+1;continue;}
    let win=-1,bestRank=Math.max(rank,inRange?0:1),bestDist=Infinity;
    for(let j=0;j<n;j++){
      if(!d[alive+j]||d[team+j]===who||!(attacks&(1<<d[air+j])))continue;
      const k=(d[mask+j]&(1<<dom))?0:d[mask+j]?2:3;
      if(k>bestRank || (keep&&win<0&&k===bestRank))continue;
      const xx=Math.max(0,ll-d[r+j],d[l+j]-rr);if(xx>m)continue;
      const zz=Math.max(0,tt-d[b+j],d[t+j]-bb);if(zz>m||bwLengthPx(xx,zz)>m)continue;
      const center=bwLengthPx(Math.abs(d[cx+j]-x),Math.abs(d[cz+j]-z));
      if(k<bestRank||center<bestDist||(center===bestDist&&d[id+j]<d[id+win])){win=j;bestRank=k;bestDist=center;}
    }
    out[i-from]=win>=0?(gap(win)<=reach(win)?win+1:-(win+1)):keep?(inRange?old+1:-(old+1)):0;
  }
  return out;
}
