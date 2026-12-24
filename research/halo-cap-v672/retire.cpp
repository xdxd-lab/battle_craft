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

int freeFrame=0;
for(int mode=0;mode<3;mode++){
 auto st=copy_state(clean);g.set_st(st);auto&f=g.funcs();auto mk=[&](int type,int owner,int x,int y){auto u=f.create_completed_unit(f.get_unit_type(UnitTypes(type)),origin+xy(x,y),owner);if(!u)throw std::runtime_error("spawn");f.move_unit(u,origin+xy(x,y));f.set_unit_order(u,f.get_order_type(Orders::Nothing));u->heading=64_dir;return u;};auto h=mk(58,0,-65,0),w=mk(21,1,-65,32),v=mk(21,3,0,0);
 for(auto u:{h,w}){u->order_target.unit=v;u->order_target.pos=v->position;}
 auto hw=f.unit_air_weapon(h),ww=f.unit_air_weapon(w);
 for(int i=0;i<80;i++)f.fire_weapon(w,ww);
 for(fr=1;fr<=120;fr++){
 v->hp=100000_fp8;v->ground_weapon_cooldown=200;v->air_weapon_cooldown=200;
 if(mode==1&&fr==freeFrame){auto before=st.active_bullets_size;f.fire_weapon(h,hw);std::cout<<"before retirement F"<<fr<<" "<<before<<" -> "<<st.active_bullets_size<<"\n";break;}
 g.next_frame();
 if(mode==0 && st.active_bullets_size<80){freeFrame=fr;std::cout<<"first retirement F"<<fr<<" remaining "<<st.active_bullets_size<<"\n";break;}
 if(mode==2&&fr==freeFrame){auto before=st.active_bullets_size;f.fire_weapon(h,hw);std::cout<<"after retirement F"<<fr<<" "<<before<<" -> "<<st.active_bullets_size<<"\n";break;}
 }
 g.set_st(clean);
}
}
