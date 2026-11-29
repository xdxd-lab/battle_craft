"""Replace scmJS 96x96 Space Platform blank template cells with walkable tile 106. No game/upgrade entries changed."""
import struct,sys,pathlib
b=bytearray(pathlib.Path(sys.argv[1]).read_bytes()); off=0
while off<len(b):
 k,n=struct.unpack_from('<4sI',b,off);off+=8
 if k in (b'MTXM',b'TILE'): b[off:off+n]=struct.pack('<H',106)*(n//2)
 off+=n
pathlib.Path(sys.argv[2]).write_bytes(b)
