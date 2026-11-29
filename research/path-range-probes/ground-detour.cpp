#include <iostream>
#include <string>
#include "bwgame.h"
using namespace bwgame;
// ./path-probe MAP MPQ_DIRECTORY scenario Fenix|Dragoon|Hunter Move|AttackMove >trace.csv
int main(int argc, char** argv) {
 if(argc!=6)return 2;
 game_player p; data_loading::data_files_loader<> files;
 for(auto f:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})files.add_mpq_file(a_string(argv[2])+"/"+f);
 p.init(files); game_load_functions loader(p.st()); loader.load_map_file(argv[1],{},true);
 auto &s=p.st(); for(auto& t:s.running_triggers)t.clear(); // Isolate movement from unrelated UMS economy/spawn actions; retain original map bytes and terrain.
 state_functions fn(s);
 const std::string scenario=argv[3],kind=argv[4];
 auto type=kind=="Fenix"?UnitTypes::Hero_Fenix_Dragoon:kind=="Hunter"?UnitTypes::Hero_Hunter_Killer:UnitTypes::Protoss_Dragoon;
 auto make=[&](UnitTypes typ,int x,int y){
  auto u=fn.create_unit(typ,xy(x,y),0); if(!u)throw std::runtime_error("spawn"); fn.finish_building_unit(u); fn.complete_unit(u); return u;};
 for(int i=0;i<2;i++)p.next_frame();
 auto *u=make(type,1504,640); const xy goal(1504,960); int spawn=-1;
 auto wall=[&](){
  if (scenario=="lateU") {
   const auto hold=fn.get_order_type(Orders::HoldPosition);
   for(int y=640;y<=768;y+=32)for(int x:{1440,1568})fn.set_unit_order(make(UnitTypes::Hero_Fenix_Dragoon,x,y),hold);
   for(int x=1472;x<=1536;x+=32)fn.set_unit_order(make(UnitTypes::Hero_Fenix_Dragoon,x,768),hold);
   spawn=s.current_frame;return;
  }
  for(int i=0;i<10;++i){
   if(scenario=="gap32"&&i==8)continue;
   if((scenario=="gap64"||scenario=="late64"||scenario=="left64")&&((scenario=="left64"&&i>=1&&i<=2)||(scenario!="left64"&&i>=7&&i<=8)))continue;
   if(scenario=="slit24" && i==8)continue;
   int x=1359+32*i; if(scenario=="slit24"&&i==9)x-=8;
   auto b=make(UnitTypes::Hero_Fenix_Dragoon,x,768);
   fn.set_unit_order(b,fn.get_order_type(Orders::HoldPosition));
  }
  spawn=s.current_frame;
 };
 if(scenario!="clear"&&scenario!="late64"&&scenario!="lateU")wall();
 fn.set_unit_order(u,fn.get_order_type(std::string(argv[5])=="AttackMove"?Orders::AttackMove:Orders::Move),goal);
 std::cout<<"frame,x,y,movement_state,next_x,next_y,collision_count,path_birth,short_index,n_short,ord,target_x,target_y\n";
 for(int f=0;f<420;f++){
  if((scenario=="late64"||scenario=="lateU")&&spawn<0&&u->sprite->position.y>=708)wall();
  p.next_frame();
  if(!u->sprite){std::cerr<<"unit gone at "<<s.current_frame<<"\n";return 3;}
  auto pos=u->sprite->position;auto w=u->next_movement_waypoint;
  std::cout<<s.current_frame<<","<<pos.x<<","<<pos.y<<","<<(int)u->movement_state<<","<<w.x<<","<<w.y<<","<<(int)u->pathing_collision_counter<<","<<(u->path?u->path->creation_frame:-1)<<","<<(u->path?(int)u->path->current_short_path_index:-1)<<","<<(u->path?(int)u->path->short_path.size():0)<<","<<(int)u->order_type->id<<","<<u->order_target.pos.x<<","<<u->order_target.pos.y<<"\n";
 }
 std::cerr<<"wall spawned frame="<<spawn<<"\n";
}
