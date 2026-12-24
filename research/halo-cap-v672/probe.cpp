#include <iostream>
#include <map>
#include <set>
void mark(void*,int);
#include "observed.h"
using namespace bwgame;
static int fr;static bool recording;static std::string sc;
void mark(void* p,int e){if(!recording)return;auto*b=(bullet_t*)p;std::cout<<sc<<','<<fr<<','<<e<<','<<b->index<<','<<(int)b->weapon_type->id<<"\n";}
int main(int ac,char**av){game_player g;data_loading::data_files_loader<> files;for(auto fn:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})files.add_mpq_file(fn);g.init(files);auto&clean=g.st();game_load_functions load(clean);load.load_map_file(av[1],[&]{for(int i=0;i<4;i++)clean.players[i].controller=player_t::controller_occupied;},false);for(auto&t:clean.running_triggers)t.clear();for(int i=0;i<4;i++)for(int j=0;j<4;j++)clean.alliances[i][j]=(i<2)==(j<2)?2:0;
xy origin(1504,1248);
for(int n:{78,79,80,81}){auto st=copy_state(clean);g.set_st(st);auto&f=g.funcs();auto mk=[&](int type,int owner,int x,int y){auto u=f.create_completed_unit(f.get_unit_type(UnitTypes(type)),origin+xy(x,y),owner);if(!u)throw std::runtime_error("spawn");f.move_unit(u,origin+xy(x,y));f.set_unit_order(u,f.get_order_type(Orders::Nothing));u->heading=64_dir;return u;};auto h=mk(58,0,-180,0),w=mk(21,1,-180,32),v=mk(21,3,0,0);
 for(auto u:{h,w}){u->order_target.unit=v;u->order_target.pos=v->position;}
 auto hw=f.unit_air_weapon(h),ww=f.unit_air_weapon(w);
 for(int i=0;i<n;i++)f.fire_weapon(w,ww);
 auto before=st.active_bullets_size;auto k=h->next_hit_near_target_position_index;f.fire_weapon(h,hw);f.fire_weapon(h,hw);auto after=st.active_bullets_size;auto k2=h->next_hit_near_target_position_index;f.fire_weapon(w,ww);
 std::cerr<<"mixed "<<n<<" before "<<before<<" after "<<after<<" offset "<<int(k)<<" "<<int(k2)<<" nonhalo "<<st.active_bullets_size<<"\n";
 g.set_st(clean);}
std::cout<<"case,frame,event,index,weapon\n";
for(int id:{20,78,55,53,76,21,28,88,47,44,58,77,10,48,81,60,17,54,162,146,144})for(int targ:{20,21})for(int seed:{17,42}){auto st=copy_state(clean);g.set_st(st);auto&f=g.funcs();st.lcg_rand_state=seed;
auto mk=[&](int type,int owner,int x){auto u=f.create_completed_unit(f.get_unit_type(UnitTypes(type)),origin+xy(x,0),owner);if(!u)throw std::runtime_error("spawn");f.move_unit(u,origin+xy(x,0));f.set_unit_order(u,f.get_order_type(Orders::Nothing));u->heading=64_dir;return u;};
auto a=mk(id,0,-65),t=mk(targ,2,0);
auto w=targ==21?f.unit_air_weapon(a):f.unit_ground_weapon(a);if(!w){g.set_st(clean);continue;}
sc=std::to_string(id)+"-"+std::to_string(targ)+"-"+std::to_string(seed);f.set_unit_order(a,f.get_order_type(Orders::AttackUnit),t);a->order_process_timer=0;
recording=true;for(fr=1;fr<=105;fr++){ if(a->sprite){f.move_unit(a,origin+xy(-65,0));if(fr>1){a->ground_weapon_cooldown=200;a->air_weapon_cooldown=200;}}if(t->sprite){f.move_unit(t,origin);t->hp=10000_fp8;t->ground_weapon_cooldown=200;t->air_weapon_cooldown=200;}g.next_frame();}
recording=false;g.set_st(clean);}
}
