#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <iostream>
#include <stdexcept>
#include <vector>
#include "bwgame.h"
using namespace bwgame;
struct Row { unit_t* u; xy from,to; bool east, commanded; int passed=-1, near=-1, maxlat=0, firstmove=-1; };
int main(int argc,char **argv){ try{
 if(argc!=6)throw std::runtime_error("usage: pairs CASE {same|ally} SEED FRAMECOUNT {states|summary} (set BC_MPQ_DIR / BC_SCX)");
 std::string kind=argv[1]; bool same=std::string(argv[2])=="same",details=std::string(argv[5])=="states";
 int seed=std::stoi(argv[3]), frameCount=std::stoi(argv[4]);
 auto mpqs=std::getenv("BC_MPQ_DIR"), map=std::getenv("BC_SCX");if(!mpqs||!map)throw std::runtime_error("set BC_MPQ_DIR / BC_SCX");
 game_player p;data_loading::data_files_loader<>files; for(auto name:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})files.add_mpq_file(a_string(mpqs)+"/"+name);
 p.init(files);auto&s=p.st();auto&f=p.funcs();game_load_functions loader(s);loader.load_map_file(map,[&]{for(int i=0;i<4;i++)s.players[i].controller=player_t::controller_occupied;},false);
 for(auto&ts:s.running_triggers)ts.clear();for(int i=0;i<12;i++)for(int j=0;j<12;j++)s.alliances[i][j]=2;
 s.lcg_rand_state=seed;constexpr int X=1504,Y=1248;
 std::vector<Row> rows;
 auto put=[&](int id,int offx,int offy,int tx,int ty,int owner,bool east,bool cmd){
   xy q(X+offx,Y+offy), to(X+tx,Y+ty);auto*u=f.create_completed_unit(f.get_unit_type(UnitTypes(id)),q,owner);
   if(!u||u->position!=q)throw std::runtime_error("spawn displaced");if (cmd)f.set_unit_order(u,f.get_order_type(Orders::Move),to);
   rows.push_back({u,q,to,east,cmd});
 };
 size_t peak=0;int owner=same?0:2;
 bool crowd=kind=="crowd12"||kind=="crowd36"||kind=="crowd72";
 if (crowd) {int n=std::stoi(kind.substr(5));for(int i=0;i<n;i++){int lane=(2*(i%6)-5)*39/2,depth=400+i/6*39;
   put(78,-depth,lane,630,lane,0,true,true);put(78,lane,depth,lane,-630,owner,false,true);}}
 else { put(78,-64,0,128,0,0,true,true);
   if(kind=="cross"||kind=="crossEarly"||kind=="crossLate")put(78,0,kind=="cross"?64:kind=="crossEarly"?48:80,0,-128,owner,false,true);
   else if(kind=="still"||kind=="stillOff")put(78,0,kind=="stillOff"?12:0,0,0,owner,true,false);
   else if(kind=="parallel"||kind=="slowLead")put(kind=="slowLead"?81:78,-26,0,128,0,owner,true,true);
   else if(kind!="single")throw std::runtime_error("unknown case");
 }
 std::vector<std::vector<int>> bins(rows.size(),std::vector<int>(36));std::vector<int> oldest(rows.size()), maxCC(rows.size());std::vector<std::vector<int>>lastPass(rows.size(),std::vector<int>(3));
 if(details)std::cout<<"frame,index,id,owner,x,y,order,orderState,moveState,collisionCounter,motionFlag2,runtimeDir,moveTargetX,moveTargetY,wayX,wayY,lastBlockIndex\n";
 for(int t=0;t<=frameCount;t++) { if(t)p.next_frame();size_t here=0;for(size_t i=0;i<rows.size();i++){
    Row&r=rows[i];unit_t*u=r.u;xy q=u->position;int cc=int(u->pathing_collision_counter);int st=int(u->movement_state);bins[i][st]++;maxCC[i]=std::max(maxCC[i],cc);
    if(r.passed<0&&(r.east?q.x>=X+(crowd?160:64):q.y<=Y-(crowd?160:64)))r.passed=t;
    if(r.near<0&&std::abs(q.x-r.to.x)<24&&std::abs(q.y-r.to.y)<24&&r.commanded)r.near=t;
    if(r.firstmove<0&&q!=r.from)r.firstmove=t;
    r.maxlat=std::max(r.maxlat,std::abs(r.east?q.y-r.from.y:q.x-r.from.x));
    if(std::abs(q.x-X)<=160&&std::abs(q.y-Y)<=160)here++;
    if(details) {int b=-1; if(u->path){auto*other=f.get_unit(u->path->last_collision_unit);if(other)for(size_t j=0;j<rows.size();j++)if(rows[j].u==other){b=j;break;}}
      std::cout<<t<<','<<i<<','<<int(u->unit_type->id)<<','<<int(u->owner)<<','<<q.x<<','<<q.y<<','<<int(u->order_type->id)<<','<<int(u->order_state)<<','<<st<<','<<cc<<','<<f.u_movement_flag(u,2)<<','<<int(f.direction_index(u->next_velocity_direction))<<','<<u->move_target.pos.x<<','<<u->move_target.pos.y<<','<<u->next_movement_waypoint.x<<','<<u->next_movement_waypoint.y<<','<<b<<'\n';
    }
   }peak=std::max(peak,here);}
 if(!details){std::cout<<"case,ownership,seed,frames,units,passed,nearGoal,p50Pass,lastPass,maxCenter,maxCC,nEverFix,nEverWait,nEverSlide,nEverRepathMovers,nEverForce,framesFix,framesWait,framesSlide,framesRepathMovers,framesForce,maxLat,moverNear,otherNear\n";
   int near=0,lat=0;std::vector<int>passed;for(const Row&r:rows){if(r.passed>=0)passed.push_back(r.passed);near+=r.near>=0;lat=std::max(lat,r.maxlat);}std::sort(passed.begin(),passed.end());
   std::cout<<kind<<','<<(same?"same":"ally")<<','<<seed<<','<<frameCount<<','<<rows.size()<<','<<passed.size()<<','<<near<<','<<(passed.empty()?-1:passed[passed.size()/2])<<','<<(passed.empty()?-1:passed.back())<<','<<peak<<','<<*std::max_element(maxCC.begin(),maxCC.end());
   for(int mode=0;mode<2;mode++)for(int index:{28,29,32,24,33}){int n=0;for(auto& v:bins)n+=mode?v[index]:!!v[index];std::cout<<','<<n;}
   std::cout<<','<<lat<<','<<rows[0].near<<','<<(rows.size()>1?rows[1].near:-1)<<'\n';}
 }catch(std::exception const&e){std::cerr<<e.what()<<'\n';return 1;} }
