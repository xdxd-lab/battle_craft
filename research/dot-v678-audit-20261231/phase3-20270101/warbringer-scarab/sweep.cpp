#include <iostream>
#include <array>
#include "bwgame.h"
using namespace bwgame;
static global_state G;static game_state M;static state S;
int main(){S.global=&G;S.game=&M;state_functions f(S);int seed,t,shot,id,ax,ay,bx,by,l,up,r,bot;std::cout<<"seed,tick,shot,blocker,mode,hit\n";while(std::cin>>seed>>t>>shot>>id>>ax>>ay>>bx>>by>>l>>up>>r>>bot){for(int mode=0;mode<10;mode++){
 S.unit_finder_x.clear();S.unit_finder_y.clear();std::array<unit_t,3> U{};std::array<unit_type_t,3> T{};std::array<sprite_t,3> P{};for(int i=0;i<3;i++){auto&u=U[i];u.unit_type=&T[i];u.sprite=&P[i];T[i].id=i?UnitTypes(81):UnitTypes::Protoss_Scarab;u.pathing_flags=1;u.status_flags=(unit_t::status_flags_t)unit_t::status_flag_ground_unit;}
 const int O=4096;U[0].position=P[0].position=xy(ax+2+O,ay+2+O);T[0].dimensions={{2,2},{2,2}};for(int i:{1,2}){int cx=seed?16:0, cy=seed?16:0;T[i].dimensions={{cx,cy},{r-l-1-cx,bot-up-1-cy}};U[i].position=P[i].position=xy(l+cx+O+(mode==2?256:0),up+cy+O);}
 if(mode==3)U[1].pathing_flags=0;if(mode==4)U[1].status_flags=(unit_t::status_flags_t)(unit_t::status_flag_ground_unit|unit_t::status_flag_no_collide);if(mode==5)U[1].status_flags=(unit_t::status_flags_t)0;if(mode==6)U[0].status_flags=(unit_t::status_flags_t)(unit_t::status_flag_ground_unit|unit_t::status_flag_no_collide);
 auto add=[&](int i){f.unit_finder_insert(&U[i],f.unit_sprite_inner_bounding_box(&U[i]));};if(mode==1){add(1);add(0);}else if(mode==7){add(0);add(1);add(2);}else if(mode==8){add(0);add(2);add(1);}else{add(0);if(mode!=9)add(1);}
 state_functions::execute_movement_struct e{};e.position=xy(bx+2+O,by+2+O);auto*hit=f.check_ground_unit_movement_unit_collision(&U[0],e);int out=hit==&U[1]?id:hit==&U[2]?-2:0;std::cout<<seed<<','<<t<<','<<shot<<','<<id<<','<<mode<<','<<out<<'\n';}}
}
