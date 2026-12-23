#include "bwgame.h"
#include <iostream>
#include <set>
#include <vector>
#include <map>
#include <algorithm>
using namespace bwgame;
int main(int argc,char**argv){try{
game_player p;data_loading::data_files_loader<> files;for(auto n:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})files.add_mpq_file(n);
p.init(files);auto& clean=p.st();game_load_functions loader(clean);loader.load_map_file(argv[1],[&]{for(int i=0;i<4;i++)clean.players[i].controller=player_t::controller_occupied;},false);
for(auto&t:clean.running_triggers)t.clear();for(auto&a:clean.alliances)for(auto&b:a)b=2;
const int ids[]={55,21,28,88,47,44,58,60};std::map<int,const trigger::action*> makes,dest;
for(size_t i=0;i<clean.game->triggers.size();i++){const auto&tr=clean.game->triggers[i];for(auto&a:tr.actions){if(a.flags&2)continue;if(a.type==44&&a.location==26)makes[a.extra_n]=&a;
if(a.type==39&&a.location==26&&a.group2_n){std::cerr<<i+1<<" depart="<<a.location<<" dest="<<a.group2_n<<" owner="<<a.group_n<<" type="<<a.extra_n<<" q="<<a.num_n<<" active=";for(size_t j=0;j<tr.enabled.size();j++)if(tr.enabled[j]){std::cerr<<j<<",";if(j<4)dest[j]=&a;}std::cerr<<"\n";}}}
std::cout<<"seat,kind,density,seed,group,rank,frame,cx,cy,x,y,L,T,R,B\n";
for(int owner=0;owner<4;owner++)for(int type:ids)for(int crowded=0;crowded<3;crowded++)for(int seed:{17,91}){
auto state=copy_state(clean);p.set_st(state);state.lcg_rand_state=seed;auto&f=p.funcs();auto* dep=dest.at(owner),*make=makes.at(type);
auto ln=state.locations.at(dep->group2_n-1);xy center=(ln.area.from+ln.area.to)/2;auto loc=state.locations.at(25);std::set<unit_t*> old;std::vector<std::pair<int,xy>> before;
auto out=[&](const char*g,int i,int t,unit_t*u){auto d=u->unit_type->dimensions;std::cout<<owner<<","<<type<<","<<crowded<<","<<seed<<","<<g<<","<<i<<","<<t<<","<<center.x<<","<<center.y<<","<<u->position.x<<","<<u->position.y<<","<<d.from.x<<","<<d.from.y<<","<<d.to.x<<","<<d.to.y<<"\n";};
if(crowded>0)before.push_back({44,{9,-7}});if(crowded==2){before.push_back({60,{56,5}});before.push_back({47,{-44,31}});before.push_back({21,{6,72}});}
for(auto [id,delta]:before){auto pos=center+delta;auto*u=f.trigger_create_unit(f.get_unit_type(UnitTypes(id)),pos,owner);if(!u||u->position!=pos)throw std::runtime_error("existing controlled air position was not legal");f.set_unit_order(u,f.get_order_type(Orders::Nothing));}
int rank=0;for(auto&u:state.visible_units){old.insert(&u);auto dv=u.position-center;if(f.u_flying(&u)&&u.sprite&&std::abs(dv.x)<256&&std::abs(dv.y)<256&&!f.unit_dead(&u)&&!f.u_no_collide(&u))out("blocker",rank++,0,&u);}
state_functions::execute_trigger_struct ets{}; running_trigger rt{}; running_trigger::action ra{};f.execute_trigger_action(ets,owner,rt,ra,*make);
std::vector<unit_t*> movers;
for(unit_t*u:f.find_units(loc.area)){if(old.count(u))continue;if(!f.unit_is_at_elevation_flags(u,loc.elevation_flags)||!f.trigger_unit_pred(owner,u,dep->group_n,dep->extra_n))continue;movers.push_back(u);}
if(int(movers.size())!=make->num_n)throw std::runtime_error("stage count differs");
std::vector<unit_t*> landed;
for(int i=0;i<int(movers.size());i++){auto*u=movers[i];out("stage",i,0,u);auto ret=f.find_unit_placement(u,center,false);if(!ret.first){out("failed",i,0,u);continue;}f.move_unit(u,ret.second);f.set_unit_order(u,f.get_order_type(Orders::Nothing));out("land",i,0,u);landed.push_back(u);}
for(int i=1;i<=30;i++){p.next_frame();if(i==1||i==8||i==30)for(size_t j=0;j<landed.size();j++)out("idle",j,i,landed[j]);}
p.set_st(clean);
}}catch(const std::exception&e){std::cerr<<e.what()<<"\n";return 2;}}
