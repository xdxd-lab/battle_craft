#include <iostream>
#include "bwgame.h"
using namespace bwgame;
int main(int argc,char**argv){try{if(argc!=3)throw std::runtime_error("arguments: MPQ_DIR SCX");game_player p;data_loading::data_files_loader<> files; for(auto n:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})files.add_mpq_file(a_string(argv[1])+"/"+n);p.init(files);p.load_map_file(argv[2],false);
auto&f=p.funcs();auto&s=p.st();for(auto&q:s.running_triggers)q.clear();for(int j=0;j<12;j++)p.next_frame();
const xy pos{1504,1256};auto make=[&](int id,xy where,int owner){auto*u=f.create_completed_unit(f.get_unit_type(UnitTypes(id)),where,owner);if(!u)throw std::runtime_error("create");f.move_unit(u,where);f.set_unit_order(u,f.get_order_type(Orders::Nothing));return u;};
auto *c=make(60,pos-xy{160,0},0),*a=make(8,pos,2),*b=make(8,pos+xy{0,56},2);
auto*w=f.unit_air_weapon(c);
int shifted=0, threshold=0,nil=0;for(int seed=1;seed<=1024;seed++){
 for(auto*u:{c,a,b}){u->hp=fp8::integer(10000);f.set_unit_order(u,f.get_order_type(Orders::Nothing));}
 f.move_unit(c,pos-xy{160,0});f.move_unit(a,pos);f.move_unit(b,pos+xy{0,56});
 c->order_target.unit=a;s.lcg_rand_state=seed;auto canonical=f.get_bullet_appear_at_target_pos(c,a);
 auto*pr=f.create_bullet(w,c,canonical,0,f.xy_direction(xy{1,0}));if(!pr){nil++;continue;}
 if(pr->hit_flags&1){++shifted;auto delta=pr->position-canonical;std::cout<<"shiftSeed,"<<seed<<','<<delta.x<<','<<delta.y<<','<<f.unit_distance_to(a,pr->position)<<'\n';if(f.unit_distance_to(a,pr->position)>5)++threshold;}
 p.next_frame();
 }std::cout<<"total,"<<shifted<<','<<threshold<<','<<nil<<"\n";return 0;
}catch(std::exception const&e){std::cerr<<e.what()<<'\n';return 1;}}
