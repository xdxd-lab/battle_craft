#include "actions.h"
#include <iostream>
using namespace bwgame;
int main(int ac,char**av){try{
 if(ac<4)return 2;game_player p;data_loading::data_files_loader<> files;for(auto n:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})files.add_mpq_file(n);p.init(files);auto&s=p.st();auto&f=p.funcs();game_load_functions loader(s);loader.load_map_file(av[1],[&]{for(int i=0;i<4;i++)s.players[i].controller=player_t::controller_occupied;},false);
 const bool enable=*av[3]=='1';for(auto &tr:s.running_triggers)tr.clear(); // Manual production isolated from stock grants.
 const int owner=0;int id=atoi(av[2]);const auto*typ=f.get_unit_type(UnitTypes(85));
 // Positive control affects only the allowance; engine, price and build time stay unchanged.
 std::cout<<"id="<<id<<" allowed="<<(int)s.game->unit_type_allowed[owner][UnitTypes(85)]<<" baseCost="<<typ->mineral_cost<<" gas="<<typ->gas_cost<<" build="<<typ->build_time;
 if(enable)const_cast<game_state*>(s.game)->unit_type_allowed[owner][UnitTypes(85)]=true;
 auto*r=f.create_completed_unit(f.get_unit_type(UnitTypes(id)),xy(1504,1038),owner);
 if(!r)return 3; f.set_unit_order(r,f.get_order_type(Orders::Nothing)); s.current_minerals[owner]=1000;
 action_state as{};action_functions action(s,as);as.selection[owner].push_back(r);bool ok=action.action_train_fighter(owner);bool ok2=action.action_train_fighter(owner);
 std::cout<<" forced="<<enable<<" enqueued="<<ok<<","<<ok2<<" minerals="<<s.current_minerals[owner]<<" cap="<<f.unit_max_scarab_count(r)<<" events=";
 int prev=0; for(int i=1;i<=500;i++){p.next_frame();if(int(r->reaver.inside_count)!=prev){std::cout<<i<<":"<<r->reaver.inside_count<<";";prev=r->reaver.inside_count;}} std::cout<<"\n";return 0;
 }catch(const std::exception&e){std::cerr<<e.what()<<"\n";return 1;}}
