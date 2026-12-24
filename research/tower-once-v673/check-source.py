"""Summarize only 12 relevant trigger properties; pass an extracted, authorized scenario.chk."""
import pathlib,struct,sys
raw=pathlib.Path(sys.argv[1]).read_bytes()
o=0;seen=[]
while o+8<=len(raw):
 tag,size=struct.unpack_from('<4sI',raw,o); section=raw[o+8:o+8+size];o+=8+size
 if tag!=b'TRIG': continue
 for i in range(41,53):
  t=section[i*2400:(i+1)*2400]
  cond=[struct.unpack_from('<IIIHBBBBH',t,j*20) for j in range(16) if t[j*20+15]]
  act=[struct.unpack_from('<IIIIIIHBBB',t,320+32*j) for j in range(64) if t[320+32*j+26]]
  owner=[j for j in range(27) if t[2372+j]]
  assert len(owner)==1 and owner[0] in range(4);s=owner[0]
  assert [c[5] for c in cond]==[3,4] and cond[0][1:6]==(s,1,15,0,3) and cond[1][1:7]==(s,500,0,0,4,0)
  assert [a[7] for a in act]==[26,23,23,44,47] and act[0][4:9]==(s,500,0,26,9)
  assert act[1][0]==cond[0][0] and act[1][4:9]==(s,0,15,23,0)
  assert act[2][0]==50+s*2 and act[2][4:9]==(17,0,229,23,0)
  assert act[3][0]==50+s*2 and act[3][4]==s and act[3][8]==1
  kind=act[3][6];assert cond[0][0]=={162:62,144:53,146:51}[kind]
  seen.append((s,kind));print(f'#{i+1}: P{s+1} tower={kind}; flag={cond[0][0]}; tower slot={act[2][0]}; 500, no HP/SP condition, no preserve.')
assert sorted(seen)==sorted((s,k) for s in range(4) for k in [162,144,146])
