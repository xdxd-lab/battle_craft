#include <iostream>
#include <fstream>
#include <iterator>
#include "bwgame-instrumented.h"
using namespace bwgame;
static const unit_t *shooter=nullptr,*victim=nullptr;
static int start_frame=0;
static void trace_probe(const char* phase,int frame,const unit_t* u,const unit_t* t,int weapon,int arg){
 if((u!=shooter && !(shooter && u==shooter->subunit) && !(phase[0]=='H' && weapon==55 && t==victim)) || (phase[0]=='H' && t!=victim))return;
 std::cout<<phase<<','<<frame-start_frame<<','<<weapon<<','<<arg<<'\n';
}
void bwgame::trace_bridge(const char* p,int f,const unit_t* u,const unit_t* t,int w,int a){trace_probe(p,f,u,t,w,a);}
int main(int argc,char **argv){
 if(argc!=7)return 2;
 try{
  game_player p;data_loading::data_files_loader<> files;
  for(auto n:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})files.add_mpq_file(a_string(argv[1])+"/"+n);
  p.init(files);p.load_map_file(argv[2],false);
  auto &s=p.st();auto& f=p.funcs();int id=std::stoi(argv[3]), tid=std::stoi(argv[4]), seed=std::stoi(argv[5]), angle=std::stoi(argv[6]);
  for(auto &q:s.running_triggers)q.clear();
  s.alliances[0][2]=s.alliances[2][0]=0;
  for(int j=0;j<12;j++)p.next_frame();
  const xy origin={1504,1256},d={1,0};
  auto *u=f.create_completed_unit(f.get_unit_type(UnitTypes(id)),origin,0);
  if(!u)return 4;
  auto *actor=u->subunit?u->subunit:u;
  auto *t=f.create_completed_unit(f.get_unit_type(UnitTypes(tid)),origin+d*40,2);
  if(!u||!t)return 4;
  const auto *w=f.u_flying(t)?f.unit_air_weapon(actor):f.unit_ground_weapon(actor);
  if(!w&&id!=81)return 5;
  
  auto *ut=u->unit_type;auto *fly=u->flingy_type; auto box=ut->dimensions;
  std::cout<<"BODY,"<<(int)ut->id<<','<<u->hp.raw_value/256<<','<<u->shield_points.raw_value/256<<','<<f.unit_armor(u).raw_value/256<<','<<ut->unit_size<<','<<box.from.x<<','<<box.from.y<<','<<box.to.x<<','<<box.to.y<<','<<fly->movement_type<<','<<fly->top_speed.raw_value<<','<<fly->acceleration.raw_value<<','<<fly->halt_distance.raw_value<<','<<fly->turn_rate.raw_value<<','<<u->flingy_top_speed.raw_value<<','<<u->flingy_acceleration.raw_value<<','<<u->flingy_turn_rate.raw_value<<','<<f.u_speed_upgrade(u)<<','<<f.u_cooldown_upgrade(u)<<','<<ut->sight_range<<','<<ut->target_acquisition_range<<"\n";
  std::cout<<"W,"<<(int)w->id<<','<<f.weapon_damage_amount(w,u->owner).raw_value/256<<','<<w->damage_bonus<<','<<w->damage_type<<','<<w->cooldown<<','<<f.get_modified_weapon_cooldown(actor,w)<<','<<w->bullet_count<<','<<w->bullet_type<<','<<w->hit_type<<','<<w->max_range<<','<<f.weapon_max_range(actor,w)<<','<<w->attack_angle.raw_value<<','<<w->forward_offset<<','<<w->upward_offset<<','<<(int)w->bullet_heading_offset.raw_value<<','<<w->lifetime<<','<<w->flingy->top_speed.raw_value<<','<<w->flingy->acceleration.raw_value<<','<<w->flingy->turn_rate.raw_value<<','<<w->flingy->movement_type<<"\n";
  int max=id==81?256:f.weapon_max_range(actor,w);
  auto a=f.unit_sprite_bounding_box(u),b=f.unit_sprite_bounding_box(t);
  b.from-=t->sprite->position;b.to-=t->sprite->position;
  int dist=0;for(;;){auto box=b;box.from+=origin+d*(dist+1);box.to+=origin+d*(dist+1);if(f.xy_length(f.rect_difference(a,box))>max)break;++dist;if(dist>1000)return 6;}
  xy pos=origin+d*dist;f.move_unit(t,pos);
  t->hp=fp8::integer(20000); t->shield_points=fp8::integer(0);
  f.set_unit_order(t,f.get_order_type(Orders::Nothing));
  f.set_unit_heading(u,f.xy_direction(angle==0?d:angle==90?xy(0,1):xy(-1,0)));
  if(angle==999){
    f.move_unit(t,xy{1200,1200});
    f.set_unit_heading(u,f.xy_direction(d)); f.set_unit_order(u,f.get_order_type(Orders::Move),origin+d*220);
    xy prev=origin;
    for(int j=1;j<=58;++j){p.next_frame();std::cout<<"STEP,"<<j<<','<<(u->position.x-prev.x)<<','<<(u->position.y-prev.y)<<','<<u->next_speed.raw_value<<'\n';prev=u->position;}
    return 0;
  }
  if(actor!=u)f.set_unit_heading(actor,f.xy_direction(d));
  if(id==81){
    for(int i=0;i<10;i++){
      auto *n=f.create_completed_unit(f.get_unit_type(UnitTypes(85)),origin,0);
      if(!n)return 7;
      f.hide_unit(n);n->fighter.parent=u;n->fighter.is_outside=false;
      u->reaver.inside_units.push_front(*n);++u->reaver.inside_count;
    }
  }
  f.set_unit_order(u,id==81||id==47?static_cast<const order_type_t*>(u->unit_type->attack_unit):f.get_order_type(Orders::HoldPosition),t);
  int ammo=id==81?u->reaver.inside_count:0;
  std::cout<<"META,"<<id<<','<<tid<<','<<max<<','<<f.units_distance(u,t)<<','<<dist<<','<<seed<<','<<angle<<'\n';
  s.lcg_rand_state=seed; start_frame=s.current_frame;shooter=u;victim=t;
  for(int j=1;j<=(id==81?350:160);j++){
    if(t->order_type->id!=Orders::Nothing)f.set_unit_order(t,f.get_order_type(Orders::Nothing));
    if(t->position!=pos)f.move_unit(t,pos);
    p.next_frame();
    if(id==81&&ammo>u->reaver.inside_count){
      std::cout<<"SCARAB_LAUNCH,"<<j<<",82,"<<u->main_order_timer<<'\n'; ammo=u->reaver.inside_count;
    }
    if(id==47&&t->hp<fp8::integer(4999))break;
    if(u->position!=origin || t->position!=pos) std::cout<<"MOVE,"<<j<<','<<u->position.x<<','<<t->position.x<<'\n';
  }
 }catch(std::exception const&e){std::cerr<<e.what()<<'\n';return 1;}
}
