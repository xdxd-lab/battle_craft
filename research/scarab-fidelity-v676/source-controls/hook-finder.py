from pathlib import Path
p=Path('native-finder-holdout.cpp').read_text()
p=p.replace('#include "bwgame.h"','#include "finder-hooked.h"\nbwgame::unit_t* probeWitness=nullptr;int probeX,probeY,probeDx,probeDy,probeL,probeT,probeR,probeB,probeGap,probeAdmitted,probeCalls;')
p=p.replace('auto *side=mk(kind,owner,B+xy(264,124));','auto *side=mk(kind,owner,B+xy(264,124));probeWitness=side;probeCalls=0;')
p=p.replace('if(t->hp<fp8::integer(5000)){','if(t->hp<fp8::integer(5000)){if(probeCalls!=1)throw std::runtime_error("one #82 splash invocation expected");')
a='side->position.x-blast.x,side->position.y-blast.y,bb.from.x-blast.x,bb.from.y-blast.y,bb.to.x-blast.x,bb.to.y-blast.y,gap,enumerated,'
p=p.replace(a,'probeDx,probeDy,probeL,probeT,probeR,probeB,probeGap,probeAdmitted,')
p=p.replace('%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d\\n",n,','%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d\\n",n,')
p=p.replace('++n;p.set_st(old);','probeWitness=nullptr;++n;p.set_st(old);')
Path('native-finder-impact.cpp').write_text(p)
import sys
h=(Path(sys.argv[1])/'bwgame.h').read_text()
# Declarations after the game_types include, before state methods.
pos=h.index('#include "game_types.h"')+len('#include "game_types.h"')
h=h[:pos]+'''
extern bwgame::unit_t* probeWitness;
extern int probeX,probeY,probeDx,probeDy,probeL,probeT,probeR,probeB,probeGap,probeAdmitted,probeCalls;
'''+h[pos:]
a='void bullet_deal_splash_damage(bullet_t* b) {'
assert h.count(a)==1
h=h.replace(a,a+'''
if((int)b->weapon_type->id==82 && probeWitness){
 auto xy=b->sprite->position;auto bb=probeWitness->unit_finder_bounding_box;
 probeCalls++;probeX=xy.x;probeY=xy.y;probeDx=probeWitness->position.x-xy.x;probeDy=probeWitness->position.y-xy.y;
 probeL=bb.from.x-xy.x;probeT=bb.from.y-xy.y;probeR=bb.to.x-xy.x;probeB=bb.to.y-xy.y;
 probeGap=unit_distance_to(probeWitness,xy);probeAdmitted=0;
 for(auto*u:find_units(square_at(xy,60)))if(u==probeWitness)probeAdmitted=1;
}
''')
Path('finder-hooked.h').write_text(h)
