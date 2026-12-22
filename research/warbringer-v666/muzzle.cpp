#include "bwgame.h"
#include <iostream>
using namespace bwgame;
int main(int ac,char**av){try{
 if(ac!=5)return 2;int id=atoi(av[2]),dx=atoi(av[3]),dy=atoi(av[4]);game_player p;data_loading::data_files_loader<> files;for(auto n:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})files.add_mpq_file(n);p.init(files);auto&s=p.st();auto&f=p.funcs();game_load_functions loader(s);loader.load_map_file(av[1],[&]{for(int i=0;i<4;i++)s.players[i].controller=player_t::controller_occupied;},false);for(auto&t:s.running_triggers)t.clear();for(int i=0;i<12;i++)for(int j=0;j<12;j++)s.alliances[i][j]=2;s.alliances[2][0]=s.alliances[0][2]=0;xy base(1504,1200),off(dx,dy);
 auto* r=f.create_completed_unit(f.get_unit_type(UnitTypes(id)),base,2);auto* foe=f.create_completed_unit(f.get_unit_type(UnitTypes(20)),base+off,0);
 if(!r||!foe)return 3;if(r->position!=base||foe->position!=base+off)return 4;f.set_unit_order(foe,f.get_order_type(Orders::Nothing));f.set_unit_heading(r,f.xy_direction(off));auto *a=f.create_completed_unit(f.get_unit_type(UnitTypes(85)),base+xy(0,80),2);if(!a)return 5;f.hide_unit(a);a->fighter.parent=r;a->fighter.is_outside=false;r->reaver.inside_units.push_front(*a);r->reaver.inside_count++;f.set_unit_order(a,f.get_order_type(Orders::Nothing));f.set_unit_order(r,f.get_order_type(Orders::ReaverFight),foe);
 for(int t=1;t<100;t++){p.next_frame();if(!r->reaver.inside_count){auto d=a->position-r->position;auto expected=f.to_xy(f.direction_xy(r->heading,25));std::cout<<id<<","<<dx<<","<<dy<<","<<t<<","<<d.x<<","<<d.y<<","<<expected.x<<","<<expected.y<<"\n";return 0;}}return 6;
 }catch(const std::exception&e){std::cerr<<e.what()<<"\n";return 1;}}
