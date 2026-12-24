#include "bwgame.h"
#include <array>
#include <cstdio>
#include <vector>
using namespace bwgame;
int main(int ac,char**argv){try{
 game_player p;data_loading::data_files_loader<> fs;for(auto n:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})fs.add_mpq_file(n);p.init(fs);auto&s=p.st();game_load_functions load(s);load.load_map_file(argv[1],[&]{for(int i=0;i<4;i++)s.players[i].controller=player_t::controller_occupied;},false);
 for(auto& ts:s.running_triggers)ts.clear();for(int i=0;i<12;i++)for(int j=0;j<12;j++)s.alliances[i][j]=2;s.alliances[2][0]=s.alliances[0][2]=s.alliances[2][1]=s.alliances[1][2]=0;
 const xy B(1504,1200),origin=B+xy(25,0);int n=0,excluded=0;
 auto&f0=p.funcs();auto*ut=f0.get_unit_type(UnitTypes(85));auto*w=ut->ground_weapon.operator->();
 fprintf(stderr,"w=%d rings=%d,%d,%d flags=%d hitType=%d\n",int(w->id),w->inner_splash_radius,w->medium_splash_radius,w->outer_splash_radius,w->target_flags,int(w->hit_type));
 puts("case,kind,owner,dir,range,tangent,dx,dy,boxL,boxT,boxR,boxB,gap,finder,nativeHitDelta,deltaShield,deltaBody,age,sourceHP,sourceShield");
 for(int kind:{20,78,76,77,48,53,54,10,17,81,156,162,144,146})for(int owner:{0,2,3})for(int dir=0;dir<4;dir++)for(int radius:{19,20,21,39,40,41,58,59,60,61,62})for(int tangent:{-1,0,1,19}){
  auto&old=p.st();auto tmp=copy_state(old);p.set_st(tmp);auto&f=p.funcs();
  auto mk=[&](int id,int seat,xy pos){
    auto*u=f.create_completed_unit(f.get_unit_type(UnitTypes(id)),pos,seat);
    if(!u||u->position!=pos)throw std::runtime_error("source creation at approved location");
    f.set_unit_order(u,f.get_order_type(Orders::Nothing));u->ground_weapon_cooldown=u->air_weapon_cooldown=250;return u;
  };
  auto*r=mk(81,2,B),*t=mk(20,0,B+xy(41,0)),*a=mk(85,2,B+xy(0,104));
  r->ground_weapon_cooldown=r->air_weapon_cooldown=0;t->hp=fp8::integer(5000);
  auto*wt=f.get_unit_type(UnitTypes(kind));auto d=wt->dimensions;xy off;int q=0;
  if(dir==0)off={radius+d.from.x,tangent};else if(dir==1)off={tangent,radius+d.from.y};else if(dir==2)off={-radius-d.to.x-1,tangent};else off={tangent,-radius-d.to.y-1};
  xy pos=origin+off;
  // Witnesses are placed in the source finder immediately before arming,
  // rather than forcing a new target or physically occupying the launch.
  auto *side=mk(kind,owner,B+xy(264,124));
  auto oldHP=side->hp;auto oldSh=side->shield_points;auto oid=f.get_unit_id_32(a);
  f.set_unit_heading(r,f.xy_direction(xy(41,0)));f.hide_unit(a);a->fighter.parent=r;a->fighter.is_outside=false;r->reaver.inside_units.push_front(*a);++r->reaver.inside_count;f.set_unit_order(r,f.get_order_type(Orders::ReaverFight),t);
  int release=-1,hit=-1,damageH=-1,damageS=-1,gap=-1,enumerated=-1;xy blast;rect bb;
  for(int k=0;k<=120;k++){
    if(release>=0&&k-release==1){f.move_unit(side,pos);if(side->position!=pos)throw std::runtime_error("witness placement");}
    oldHP=side->hp;oldSh=side->shield_points;if(k)p.next_frame();if(release<0&&!r->reaver.inside_count)release=k;
    if(release<0)continue;
    auto*shot=f.get_unit(oid);
    if(shot&&shot->order_state==6&&hit<0){blast=shot->position;gap=f.unit_distance_to(side,blast);enumerated=0;bb=side->unit_finder_bounding_box;for(auto*u:f.find_units(f.square_at(blast,60)))if(u==side)enumerated=1;hit=k-release;}
    if(t->hp<fp8::integer(5000)){
      damageH=oldHP.raw_value-side->hp.raw_value; damageS=oldSh.raw_value-side->shield_points.raw_value;
      printf("%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d\n",n,kind,owner,dir,radius,tangent,side->position.x-blast.x,side->position.y-blast.y,bb.from.x-blast.x,bb.from.y-blast.y,bb.to.x-blast.x,bb.to.y-blast.y,gap,enumerated,damageH+damageS,damageS,damageH,k-release,side->hp.raw_value,side->shield_points.raw_value);
      break;
    }
  }
  if(hit<0||damageH==-1){++excluded;}
  ++n;p.set_st(old);
 }
 fprintf(stderr,"scenes=%d exclusions=%d\n",n,excluded);
}catch(const std::exception&e){fprintf(stderr,"error %s\n",e.what());return 2;}}
