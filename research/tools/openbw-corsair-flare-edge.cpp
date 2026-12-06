#include <iostream>
#include "bwgame.h"
using namespace bwgame;
int main(int argc,char**argv){try{if(argc!=3)throw std::runtime_error("arguments: MPQ_DIR SCX");game_player p;data_loading::data_files_loader<> files; for(auto n:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})files.add_mpq_file(a_string(argv[1])+"/"+n);p.init(files);p.load_map_file(argv[2],false);
auto&f=p.funcs();auto&s=p.st();for(auto&q:s.running_triggers)q.clear();for(int j=0;j<12;j++)p.next_frame();
const xy pos{1504,1256};auto make=[&](int id,xy where,int owner){auto*u=f.create_completed_unit(f.get_unit_type(UnitTypes(id)),where,owner);if(!u)throw std::runtime_error("create");f.move_unit(u,where);f.set_unit_order(u,f.get_order_type(Orders::Nothing));return u;};
auto *c=make(60,pos-xy{160,0},0),*a=make(8,pos,2),*b=make(8,pos+xy{0,56},2);
auto*w=f.unit_air_weapon(c);bullet_t shell{};sprite_t sprite{};shell.sprite=&sprite;shell.owner=0;shell.weapon_type=w;shell.bullet_owner_unit=c;
for(int dx:{0,40})for(int original:{0,1}){sprite.position=pos+xy{dx,0};shell.bullet_target=original?a:nullptr;for(int seed:{1,2,3,4}){s.lcg_rand_state=seed;for(auto*u:{a,b}){u->hp=fp8::integer(1000);u->shield_points=fp8::integer(0);}f.bullet_deal_splash_damage<true>(&shell);std::cout<<dx<<','<<original<<','<<seed<<','<<(fp8::integer(1000)-a->hp).raw_value/256.0<<','<<(fp8::integer(1000)-b->hp).raw_value/256.0<<'\n';}}
}catch(std::exception const&e){std::cerr<<e.what()<<'\n';return 1;}}
