// Build with g++ -std=c++17 -O2 -I/path/to/openbw-speed-trace this.cpp -o arrival.
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <vector>
#include "engine.h"
std::array<int,4> probe_mining_curve_total{};
using namespace bwgame;
void bwgame::trace_suicide(const bullet_t*,int,const unit_t*,const unit_t*,int){}
namespace {int traceSeat,traceKind,traceGoal;std::vector<xy> landed;unsigned landingFrame;}
void bwgame::trace_move(int frame,const unit_t* u,int src,int dst){
 if(src==26 && dst==traceGoal && u->owner==traceSeat && int(u->unit_type->id)==traceKind){
  landed.push_back(u->position);landingFrame=frame;
 }
}
int main(int argc,char**argv) {try{
 if(argc!=4)throw std::runtime_error("usage: arrival MPQ_DIR SCX PLAYER_0_TO_3");
 const int own=std::stoi(argv[3]), unit=28;
 if(own<0||own>3)throw std::runtime_error("invalid player");
 game_player p;data_loading::data_files_loader<>files;
 for(auto n:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})files.add_mpq_file(a_string(argv[1])+"/"+n);
 p.init(files);auto&s=p.st();auto&f=p.funcs();game_load_functions loader(s);
 loader.load_map_file(argv[2],[&]{for(int i=0;i<4;i++)s.players[i].controller=player_t::controller_occupied;},false);
 traceSeat=own;traceKind=unit;traceGoal=std::array<int,4>{8,4,2,6}[own];
 const trigger* buy=nullptr;int loc=0,selector=0,count=0;
 for(auto &t:s.game->triggers)for(auto &a:t.actions)if(!(a.flags&2)&&a.type==44&&a.location==26&&a.extra_n==unit){buy=&t;loc=t.conditions[0].location;selector=t.conditions[0].unit_id;count=a.num_n;}
 if(!buy||!loc)throw std::runtime_error("buy trigger missing");
 for(int i=0;i<12;i++){
    auto&rt=s.running_triggers[i];
    rt.erase(std::remove_if(rt.begin(),rt.end(),[&](auto e){return !(e.t==buy||std::any_of(e.t->actions.begin(),e.t->actions.end(),[&](auto a){return !(a.flags&2)&&((a.type==39&&a.location==26)||a.type==46);}));}),rt.end());
 }
 p.next_frame();
 unit_t* cmd=nullptr;
 for(auto &u:s.visible_units)if(u.owner==own&&int(u.unit_type->id)==selector)cmd=&u;
 if(!cmd)throw std::runtime_error("commander missing");
 auto q=s.locations.at(loc-1).area;
 f.move_unit(cmd,(q.from+q.to)/2);s.current_minerals[own]=10000;
 for(int i=0;i<240;i++){
  p.next_frame();
  if(count>0 && int(landed.size())>=count){
    for(int j=0;j<count;j++) std::cout<<own+1<<','<<unit<<','<<landingFrame<<','<<landed[j].x<<','<<landed[j].y<<'\n';
    return 0;
  }
 }
 throw std::runtime_error("no wave");
 }catch(const std::exception&e){std::cerr<<e.what()<<'\n';return 1;}}
