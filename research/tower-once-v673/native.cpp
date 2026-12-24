// Controlled replay of the original shop triggers. Requires owner-supplied MPQs and same-family SPEED SCX.
#include "bwgame.h"
#include <iostream>
#include <array>
#include <stdexcept>
using namespace bwgame;
int main(int argc,char** argv){
 if(argc!=2)return 2;
 try{
  game_player p;data_loading::data_files_loader<> files;for(auto s:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})files.add_mpq_file(s);p.init(files);
  auto& base=p.st();game_load_functions loader(base);loader.load_map_file(argv[1],[&]{for(int i=0;i<4;i++)base.players[i].controller=player_t::controller_occupied;},false);
  const int id[3]={162,144,146},shop[3]={62,53,51},trig[3][4]={{42,43,44,45},{46,48,49,50},{47,51,53,52}};
  std::cout<<"seat,permutation,phase,kind,trig,beginFrame,endFrame,mineralsBefore,mineralsAfter,remainingTrigger,expectedPurchase,liveTowerBefore,liveTowerAfter,priorCondition,hpBefore256,shieldBefore256\n";
  int tests=0;
  for(int seat=0;seat<4;seat++){std::array<int,3>order={0,1,2};int perm=0;do{for(int condition=0;condition<(order[0]==0?4:1);condition++){
   auto st=copy_state(base);p.set_st(st);auto& f=p.funcs();
   auto loc=[&](int i){auto&a=st.locations.at(i-1).area;return(a.from+a.to)/2;};
   for(int pl=0;pl<8;pl++){auto& q=st.running_triggers[pl];for(auto j=q.begin();j!=q.end();){int num=j->t-st.game->triggers.data()+1;if(pl==seat&&(num==trig[0][seat]||num==trig[1][seat]||num==trig[2][seat]))++j;else j=q.erase(j);}}
   auto tower=[&]()->unit_t*{for(auto& u:st.player_units[seat])if(!f.unit_dying(&u)&&std::find(std::begin(id),std::end(id),int(u.unit_type->id))!=std::end(id)&&u.position==loc(50+seat*2))return &u;return nullptr;};
   auto rem=[&](int k){for(auto& r:st.running_triggers[seat])if(r.t-st.game->triggers.data()+1==trig[k][seat])return !(r.flags & 8);return false;};
   auto round=[&](const char* phase,int k,int gold,bool expect,bool expectRem,bool destroy=false){
    if(destroy)if(auto* t=tower())f.kill_unit(t);
    for(auto& u:st.player_units[seat])if(int(u.unit_type->id)==15&&!f.unit_dying(&u))f.kill_unit(&u);
    for(int j=0;j<32;j++)p.next_frame();
    st.current_minerals[seat]=gold;
    if(order[0]==0&&(std::string(phase)=="same"||std::string(phase)=="replace")){
     if(auto* q=tower()){
      if(condition==1)q->hp=fp8::integer(3000);
      else if(condition==2)q->shield_points=fp8::integer(3000);
      else if(condition==3)f.kill_unit(q);
     }
    }
    auto* old=tower();int previous=old?int(old->unit_type->id):-1;
    auto* c=f.create_completed_unit(f.get_unit_type(UnitTypes(15)),loc(shop[k]),seat);if(!c)throw std::runtime_error("civilian");f.set_unit_order(c,f.get_order_type(Orders::Nothing));
    // This probes eligibility, not beacon travel or scheduling: position the selector
    // on the beacon and evaluate a native trigger pass before it can walk away.
    f.move_unit(c,loc(shop[k]));
    const auto& tr=st.game->triggers.at(trig[k][seat]-1);
    if(!f.test_trigger_condition(tr.conditions[0],seat))throw std::runtime_error("fixture selector outside flag");
    int hp=old?old->hp.raw_value:-1,shield=old?old->shield_points.raw_value:-1;auto start=st.current_frame;st.trigger_timer=0;f.process_triggers();for(int j=0;j<20;j++)p.next_frame();
    auto* t=tower();int seen=t?int(t->unit_type->id):-1;
    std::cout<<seat<<","<<perm<<","<<phase<<","<<id[k]<<","<<trig[k][seat]<<","<<start<<","<<st.current_frame<<","<<gold<<","<<st.current_minerals[seat]<<","<<rem(k)<<","<<expect<<","<<previous<<","<<seen<<","<<condition<<","<<hp<<","<<shield<<"\n";
    if(st.current_minerals[seat]!=gold-(expect?500:0)||rem(k)!=expectRem||(!expect&&previous!=seen))throw std::runtime_error("native assertion");
    ++tests;
   };
   round("short",order[0],499,false,true);round("first",order[0],500,true,false);
   round("same",order[0],1500,false,false);round("replace",order[1],1500,true,false);
   round("return",order[0],1500,false,false);round("third",order[2],1500,true,false);
   round("after_wreck",order[2],1500,false,false,true);p.set_st(base);}++perm;
  }while(std::next_permutation(order.begin(),order.end()));}
  std::cerr<<tests<<" controls passed\n";return tests==336?0:4;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 3;}
}
