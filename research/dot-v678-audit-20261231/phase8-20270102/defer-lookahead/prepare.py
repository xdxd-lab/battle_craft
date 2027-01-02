from pathlib import Path
import shutil,hashlib,json,difflib
src=Path('baseline'); pat=Path('dev02-four-seats/ground-occupancy.mjs'); a=(src/pat).read_text()
def rep(a,f,t):
 assert a.count(f)==1,f
 return a.replace(f,t)
start=a.index('    const direct=floor && !hit, length=Math.hypot(dx,dz);')
end=a.index('    // Actual swept contact',start)
direct='    const direct=floor && !hit;\n'
b=a[:start]+direct+a[end:]
old="    if (direct && !trafficAhead) return result(u,dx,dz,side,false,'straight');"
late="""    if (direct) {
      // A look-ahead is read only when considering a straight move after wait handling.
      const length=Math.hypot(dx,dz);
      const k=allowSidestep && length>=pxThreshold ? Math.max(1,lookAhead/length) : 1;
      if (!(k>1) || !blocked(u,u.x,u.z,dx*k,dz*k,envelope(u,u.x,u.z,dx*k,dz*k)))
        return result(u,dx,dz,side,false,'straight');
    }"""
b=rep(b,old,late)
patstr=str(pat)
Path('defer-lookahead.patch').write_text(''.join(difflib.unified_diff(a.splitlines(True),b.splitlines(True),fromfile='a/'+patstr,tofile='b/'+patstr)))
for name,code in [('candidate',b),('counters',a)]:
 shutil.copytree(src,name,dirs_exist_ok=True)
 if name=='counters':
  code=rep(code,'  function blocked(m,x,z,dx,dz,envelope,identify=false,ignore=null) {','  function blocked(m,x,z,dx,dz,envelope,identify=false,ignore=null) {\n    stats.total++;')
  code=rep(code,'    const trafficAhead = k>1 && blocked','    if(k>1){stats.before++;if(!direct)stats.blockedDirect++;else if(candidate && u.wait?.id!=null)stats.resume++;else stats.needed++;}\n    const trafficAhead = k>1 && blocked')
  code+="\nexport const stats={total:0,before:0,blockedDirect:0,resume:0,needed:0};\n"
 (Path(name)/pat).write_text(code)
h=lambda x:hashlib.sha256(x.encode()).hexdigest()
print('baseline/candidate',h(a),h(b))

# Keep an intentionally incorrect negative control in a separate root.
shutil.copytree(src,'negative',dirs_exist_ok=True)
(Path('negative')/pat).write_text(rep(a,'if (direct && !trafficAhead)','if (direct)'))
