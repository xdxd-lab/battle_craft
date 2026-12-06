#!/usr/bin/env python3
"""Emit only the four relevant CHK landmark records (not the game archive)."""
import hashlib
import json
from pathlib import Path
import struct
import sys

def parse(data):
    sections = {}
    off = 0
    while off + 8 <= len(data):
        name, size = struct.unpack_from('<4sI', data, off)
        off += 8
        if off + size > len(data):
            raise ValueError(f'Invalid chunk length for {name}')
        sections.setdefault(name, []).append(data[off:off+size])
        off += size
    required = (b'MRGN', b'UNIT', b'TRIG')
    if not all(k in sections for k in required):
        raise ValueError('Requires extracted scenario.chk, not SCX/MPQ')
    return sections

def measure(data):
    sections = parse(data)
    loc = list(struct.iter_unpack('<IIIIHH', sections[b'MRGN'][-1]))
    units = sections[b'UNIT'][0]
    units = [(*struct.unpack_from('<HHH', units, i+4), units[i+16]) for i in range(0,len(units),36)]
    trig = b''.join(sections[b'TRIG'])
    moved = {}
    for i in range(len(trig)//2400):
        for a in struct.iter_unpack('<IIIIIIHBBBBH', trig[i*2400+320:i*2400+2368]):
            start, _, _, _, player, goal, group, action, count, flags, *_ = a
            if action == 39 and start == 26 and not flags&2 and group == 229 and player in range(4):
                if player in moved:
                    raise ValueError(f'Multiple transfers found for player {player+1}')
                moved[player] = (i+1, goal)
    out = {}
    for i, seat in enumerate('NWSE'):
        trigger, target = moved[i]
        l,t,r,b,*_ = loc[target-1]
        [[px,py]] = [[x,y] for x,y,k,p in units if p == i and k == 156]
        cannons = sorted([x,y] for x,y,k,p in units if p == i and k == 162)
        assert len(cannons) == 6
        addon = loc[49+2*i]
        out[seat] = {'pylon':[px,py], 'cannons':cannons,
                     'transfer_trigger':trigger, 'arrival_region':target,
                     'arrival_bounds':[l,t,r,b], 'arrival_center':[(l+r)//2,(t+b)//2],
                     'purchased_tower_region':50+2*i,
                     'purchased_tower_center':[(addon[0]+addon[2])//2,(addon[1]+addon[3])//2]}
    return {'chk_sha256':hashlib.sha256(data).hexdigest(),'triggers':len(trig)//2400,'seats':out}

if __name__ == '__main__':
    for file in sys.argv[1:]:
        print(json.dumps(measure(Path(file).read_bytes()),ensure_ascii=False))
