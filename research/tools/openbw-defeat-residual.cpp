#include "bwgame.h"
#include <fstream>
#include <iostream>
using namespace bwgame;
int main(int ac,char**av){try{game_player p;data_loading::data_files_loader<> dat;for(auto n:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})dat.add_mpq_file(n);p.init(dat);auto& clean=p.st();game_load_functions L(clean);L.load_map_file(av[1],[&]{for(int i=0;i<4;i++)clean.players[i].controller=player_t::controller_occupied;},false);auto tr=clean.game->triggers[2];for(auto&a:tr.actions)if(a.type==47)a.type=0;for(auto&t:clean.running_triggers)t.clear();
std::ofstream o(av[2]);o<<"kind,fall,hasEnemy,frame,owner,order,x,y,speed,targetX,targetY,locked,foeHP,ammo\n";
for(int kind:{20,78,81,21,44,58})for(int fall:{0,1})for(int hasEnemy:{0,1}){auto q=copy_state(clean);p.set_st(q);auto&s=p.st();auto&f=p.funcs();s.lcg_rand_state=177;
for(int i=0;i<12;i++)for(int j=0;j<12;j++)s.alliances[i][j]=2;s.alliances[2][0]=s.alliances[0][2]=0;
auto mk=[&](int k,int x,int y,int own){xy loc{1504+x,1200+y};auto*u=f.create_completed_unit(f.get_unit_type(UnitTypes(k)),loc,own);if(!u||u->position!=loc)throw std::runtime_error("bad spawn");return u;};
auto*u=mk(kind,0,0,2);unit_t*e=nullptr;
if(kind==81)for(int k=0;k<3;k++){auto*a=mk(85,0,80,2);f.hide_unit(a);a->fighter.parent=u;a->fighter.is_outside=false;u->reaver.inside_units.push_front(*a);++u->reaver.inside_count;}
if(hasEnemy){e=mk(kind==58?21:20,130,0,0);e->hp=fp8::integer(100000);f.set_unit_order(e,f.get_order_type(Orders::Nothing));}
f.set_unit_order(u,f.get_order_type(Orders::AttackMove),xy(1504+450,1200));
bool did=false;for(int t=0;t<=300;t++){if(t){s.trigger_timer=0;p.next_frame();}
bool locked=e&&(u->order_target.unit==e||u->auto_target_unit==e);
if(!did&&fall&&((hasEnemy&&locked&&t>10)||(!hasEnemy&&t==65))){
  unit_t*core=nullptr;for(auto&i:s.player_units[2])if(int(i.unit_type->id)==156)core=&i;if(!core)throw std::runtime_error("no P3 Pylon");
  s.running_triggers[2].emplace_back();s.running_triggers[2].back().t=&tr;s.running_triggers[2].back().flags=tr.execution_flags;f.kill_unit(core);did=true;
}
o<<kind<<","<<fall<<","<<hasEnemy<<","<<t<<","<<u->owner<<","<<int(u->order_type->id)<<","<<u->position.x<<","<<u->position.y<<","<<u->current_speed.raw_value<<","<<u->move_target.pos.x<<","<<u->move_target.pos.y<<","<<locked<<","<<(e?e->hp.raw_value/256:0)<<","<<(kind==81?int(u->reaver.inside_count):-1)<<"\n";}
if(fall&&!did)std::cerr<<"NO LOCK "<<kind<<" "<<hasEnemy<<"\n";
p.set_st(clean);}
}catch(const std::exception&e){std::cerr<<e.what()<<"\n";return 1;}}
