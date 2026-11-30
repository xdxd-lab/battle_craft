#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <array>
#include <tuple>
#include "bwgame.h"
using namespace bwgame;

const std::array<int,12> soldiers={20,78,55,53,76,21,28,88,47,44,58,81};
bool soldier(int i) {return std::find(soldiers.begin(),soldiers.end(),i)!=soldiers.end();}
int raw(fp8 v) {return v.raw_value;}
struct Prep {const char* name; const std::array<xy,4> flags;};
int main(int argc,char** argv) {
 if(argc!=4) return 3;
 std::setvbuf(stdout, nullptr, _IOLBF, 0);
 game_player p;data_loading::data_files_loader<> files;
 for(auto f: {"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})files.add_mpq_file(f);
 p.init(files);
 game_load_functions lf(p.st()); auto& s=p.st(); auto& f=p.funcs();
 lf.load_map_file(argv[1],[&]{
   lf.setup_info.victory_condition=0;lf.setup_info.tournament_mode=0;lf.setup_info.starting_units=0;
   for(int i=0;i<4;++i)s.players[i].controller=player_t::controller_occupied;
   for(int i=0;i<4;++i)for(int j=0;j<4;++j)s.alliances[i][j]=i/2==j/2?2:0;
 });
 std::cout<<"game,triggers="<<s.game->triggers.size()<<"\n";
 std::array<std::array<int,61>,4> initial{};
 for(int i=0;i<4;++i) {
   std::cout<<"player_"<<i<<",force="<<s.players[i].force<<",gold="<<s.current_minerals[i]<<",gas="<<s.current_gas[i]<<",levels:";
   for(int u=0;u<61;++u) {
     int lev=initial[i][u]=f.player_upgrade_level(i,UpgradeTypes(u));
     if(lev || (u<16))std::cout<<u<<":"<<lev<<"/"<<f.player_max_upgrade_level(i,UpgradeTypes(u))<<";";
   }
   std::cout<<"\n";
 }
 for(auto id:soldiers){
   const auto* u=f.get_unit_type(UnitTypes(id));
   std::cout<<"type,"<<id<<",hp="<<raw(u->hitpoints)/256.0<<",shield="<<u->shield_points<<",a="<<int(u->armor)<<",aid="<<int(UpgradeTypes(u->armor_upgrade));
   for(auto w:{u->ground_weapon,u->air_weapon})if(w)std::cout<<",weapon "<<int(w->id)<<" dmg "<<w->damage_amount<<"/"<<w->damage_bonus<<" upgid "<<int(UpgradeTypes(w->damage_upgrade))<<" effective "<<raw(f.weapon_damage_amount(w,0))/256;
   std::cout<<"\n";
 }
 int moves=0,unlocks=0,contact=0,last_bullets=0;
 std::array<int,4> n_units{};
 const std::array<xy,4> initialShop = std::string(argv[3])=="air" ? std::array<xy,4>{{{195,2281},{718,208},{238,240},{718,240}}} : std::array<xy,4>{{{238,208},{718,208},{238,240},{718,240}}};
 const std::array<xy,4> buyAt = std::string(argv[3])=="air" ? std::array<xy,4>{{{224,2128},{704,320},{368,224},{816,224}}} : std::array<xy,4>{{{176,128},{704,320},{368,224},{816,224}}};
 int frames=std::stoi(argv[2]);
 for(int tick=1;tick<=frames;++tick){
   p.next_frame();
   for(int i=0;i<4;++i)for(int u=0;u<61;++u) {
     int lev=f.player_upgrade_level(i,UpgradeTypes(u));
     if(lev!=initial[i][u]) {std::cout<<"upgrade,"<<tick<<","<<i<<","<<u<<","<<initial[i][u]<<","<<lev<<"\n";++unlocks;initial[i][u]=lev;}
   }
   if(tick==8)for(auto& u:s.visible_units) {
      int ow=u.owner;
      if(ow>3 || int(u.unit_type->id)!=15 || u.position!=initialShop[ow]) continue;
      f.set_unit_order(&u,f.get_order_type(Orders::Move),buyAt[ow]); ++moves;
      std::cout<<"walk,"<<tick<<",owner="<<ow<<",from="<<u.position.x<<":"<<u.position.y<<",to="<<buyAt[ow].x<<":"<<buyAt[ow].y<<"\n";
   }
   std::array<int,4> n{};
   int active=0, owners=0;
   for(auto& u:s.visible_units){
     if(u.owner>3 || !soldier(int(u.unit_type->id))) continue;
     ++n[u.owner];
     if(u.order_target.unit && f.unit_target_is_enemy(&u,u.order_target.unit))owners|=1<<u.owner;
   }
   for(auto& b:s.active_bullets)if(int(b.owner)<=3 && b.bullet_target && int(b.bullet_target->owner)<=3 && b.owner/2!=b.bullet_target->owner/2)++active;
   if(active)contact++;
   if((n!=n_units && tick<=450) || tick%500==0 || (active>0 && last_bullets==0 && contact<30)) {
     std::cout<<"frame,"<<tick<<",army=";
     for(auto val:n) std::cout<<val<<":";
     std::cout<<",gold=";
     for(int i=0;i<4;++i)std::cout<<s.current_minerals[i]<<":";
     std::cout<<",enemyBullets="<<active<<",targetOwners="<<owners<<"\n";
   }
   n_units=n;last_bullets=active;
 }
 std::cout<<"summary,"<<frames<<",moves="<<moves<<",changedUpgradeEntries="<<unlocks<<",framesWithEnemyProjectiles="<<contact<<"\n";
}
