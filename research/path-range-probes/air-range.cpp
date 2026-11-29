// Controlled anti-air boundary measurement, OpenBW 4b046d5.
// Compile with pinned bwgame.h beside this source; other headers from same revision.
// Args: StarEdit_archive_directory map.scx|map.chk attacker_id axis(E|W|S|N|SE) offsetPx order(hold|attack)
#include <iostream>
#include <fstream>
#include <iterator>
#include "bwgame.h"
using namespace bwgame;
int main(int argc,char **argv){
 if(argc!=7)return 2;
 try{
 game_player p;data_loading::data_files_loader<> files;
 for(auto n:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})files.add_mpq_file(a_string(argv[1])+"/"+n);
 p.init(files);game_load_functions load(p.st()); std::string path=argv[2],dir=argv[4],mode=argv[6];
 if(path.substr(path.size()-4)==".chk"){std::ifstream in(path,std::ios::binary);if(!in)return 3;std::vector<uint8_t> b((std::istreambuf_iterator<char>(in)),{});load.load_map_data(b.data(),b.size(),{},true);}
 else load.load_map_file(argv[2],{},true);
 auto &s=p.st();state_functions f(s);int id=std::stoi(argv[3]),offset=std::stoi(argv[5]);
 // Controlled fixture: the complete original SCX is loaded first; quiesce map
 // scenario trigger execution (it would issue orders or destroy isolated targets).
 for(auto &q:s.running_triggers)q.clear();
 s.alliances[0][2]=s.alliances[2][0]=0;
 for(int j=0;j<12;j++)p.next_frame();
 const xy origin={1504,1256}, vector={dir=="E"||dir=="SE"?1:dir=="W"?-1:0,dir=="S"||dir=="SE"?1:dir=="N"?-1:0};
 auto *u=f.create_completed_unit(f.get_unit_type(UnitTypes(id)),origin,0);
 auto *t=f.create_completed_unit(f.get_unit_type(UnitTypes(47)),origin+vector*40,2);
 if(!u||!t)return 4;
 const auto *w=f.unit_air_weapon(u);int max=f.weapon_max_range(u,w);
 auto ra=f.unit_sprite_bounding_box(u),rb=f.unit_sprite_bounding_box(t);
 rb.from-=t->sprite->position; rb.to-=t->sprite->position;
 int d=0;for(;;){auto b=rb;b.from+=origin+vector*(d+1);b.to+=origin+vector*(d+1);if(f.xy_length(f.rect_difference(ra,b))>max)break;++d;if(d>1000)return 6;}
 xy target=origin+vector*(d+offset); f.move_unit(t,target);
 f.set_unit_order(t,f.get_order_type(Orders::Nothing));
 f.set_unit_heading(u,f.xy_direction(target-origin));
 f.set_unit_order(u,f.get_order_type(mode=="hold"?Orders::HoldPosition:Orders::AttackUnit),t);
 int start=f.units_distance(u,t),gate=f.unit_can_fire_weapon(u,w),wind=-1,wr=-1,bullet=-1,br=-1,hit=-1,hr=-1,srcmove=0,dstmove=0;auto hp=t->hp;
 for(int j=1;j<=100;j++){
  p.next_frame();
  if(u->position!=origin)srcmove=1;if(t->position!=target)dstmove=1;
  if(wind<0&&u->air_weapon_cooldown){wind=j;wr=f.units_distance(u,t);}
  if(bullet<0)for(auto &b:s.active_bullets)if(b.bullet_owner_unit==u && b.weapon_type && b.weapon_type->id==w->id){bullet=j;br=f.units_distance(u,t);break;}
  if(t->hp<hp){hit=j;hr=f.units_distance(u,t);break;}
 }
 std::cout<<path<<','<<id<<','<<dir<<','<<offset<<','<<mode<<','<<f.player_upgrade_level(0,UpgradeTypes::Singularity_Charge)<<','<<f.player_upgrade_level(0,UpgradeTypes::Grooved_Spines)<<','<<max<<','<<d+offset<<','<<start<<','<<gate<<','<<wind<<','<<wr<<','<<bullet<<','<<br<<','<<hit<<','<<hr<<','<<srcmove<<','<<dstmove<<'\n';
 }catch(std::exception const&e){std::cerr<<e.what()<<'\n';return 1;}
}
