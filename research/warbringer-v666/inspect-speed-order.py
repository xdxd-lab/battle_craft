#!/usr/bin/env python3
"""Offline, read-only audit. Supply an extracted SPEED scenario.chk or pipe its bytes to stdin.
Does not distribute game/map data. Prints the verified trigger relation, not a runtime replay.
"""
import sys,struct,hashlib,json
d=(open(sys.argv[1],'rb') if len(sys.argv)>1 else sys.stdin.buffer).read()
chunks={}; offset=0
while offset+8<=len(d):
    k,size=struct.unpack_from('<4sI',d,offset); chunks.setdefault(k,[]).append(d[offset+8:offset+8+size]);offset+=8+size
assert len(chunks[b'TRIG'])==len(chunks[b'MRGN'])==len(chunks[b'UNIx'])==1
tr=chunks[b'TRIG'][0];mr=chunks[b'MRGN'][0];uu=chunks[b'UNIx'][0];pu=chunks[b'PUNI'][0]
def rect(n):return list(struct.unpack_from('<IIII',mr,20*(n-1)))
def decode(i):
 t=tr[(i-1)*2400:i*2400]; return dict(num=i,owner=[j for j,x in enumerate(t[2372:2400]) if x],acts=[dict(action=a[7],location=a[0],owner=a[4],value=a[5],unit=a[6],n=a[8]) for j in range(64) if (a:=struct.unpack_from('<IIIIIIHBBBBH',t,320+j*32))[7] not in (0,3,47) and not(a[9]&2)])
rows=[decode(i) for i in range(1,1+len(tr)//2400)]
g=lambda n:rows[n-1]['acts']
assert g(4)==[dict(action=53,location=64,owner=13,value=10,unit=81,n=0)]
assert g(35)[0]==dict(action=44,location=26,owner=13,value=0,unit=81,n=12)
trans=[(r['num'],a) for r in rows for a in r['acts'] if a['action']==39 and a['location']==26 and a['unit'] in (229,230,81)]
assert [i for i,a in trans]==[18,19,20,21]
assert all(a['owner']==j and a['unit']==229 and a['n']==0 for j,(i,a) in enumerate(trans))
def inside(big,small):return all([big[0]<=small[0],big[1]<=small[1],big[2]>=small[2],big[3]>=small[3]])
def separated(p,q):return p[2]<q[0] or q[2]<p[0] or p[3]<q[1] or q[3]<p[1]
assert inside(rect(64),rect(26)) and all(separated(rect(26),rect(a['value'])) for _,a in trans)
uid=85; word=lambda offset:struct.unpack_from('<H',uu,offset+2*uid)[0]
# UNIx: 228 flags, 228 32-bit HP, 228 16-bit shields, 228 armor bytes, 228 each time/min/gas words.
fg=[pu[228*13+i*228+uid] for i in range(4)]; local=[pu[228*i+uid] for i in range(4)]; glob=pu[12*228+uid]
print(json.dumps(dict(chk_sha256=hashlib.sha256(d).hexdigest(),UNIx_sha256=hashlib.sha256(uu).hexdigest(),PUNI_sha256=hashlib.sha256(pu).hexdigest(),id85=dict(useDefault=uu[uid],buildTime=word(1824),minerals=word(2280),gas=word(2736),allowedBySeat=[glob if v else a for a,v in zip(local,fg)]),trigCount=len(rows),refill=g(4),purchase=g(35),stage=rect(26),transfer=[dict(num=i,owner=a['owner'],destLoc=a['value'],dest=rect(a['value'])) for i,a in trans],otherActiveTransfersFromStage=[]),indent=2))
