#include "bwgame.h"
#include <vector>
#include <cstdio>
using namespace bwgame;
struct Case {int kind,dx,dy,wall,wx,wy,dir;};
int main(int ac,char**argv){try{
game_player p;data_loading::data_files_loader<>fs;
for(auto n:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})fs.add_mpq_file(n);
p.init(fs);auto&s=p.st();game_load_functions load(s);load.load_map_file(argv[1],[&]{for(int i=0;i<4;i++)s.players[i].controller=player_t::controller_occupied;},false);
for(auto&ts:s.running_triggers)ts.clear();for(int i=0;i<12;i++)for(int j=0;j<12;j++)s.alliances[i][j]=2;s.alliances[2][0]=s.alliances[0][2]=0;
auto&f0=p.funcs();auto*T=f0.get_unit_type(UnitTypes(156));auto*W=f0.get_unit_type(UnitTypes(162));auto*R=f0.get_unit_type(UnitTypes(81));auto*A=f0.get_unit_type(UnitTypes(85));xy B(1504,1200);
auto overlap=[](rect a,rect b){return a.from.x<b.to.x&&b.from.x<a.to.x&&a.from.y<b.to.y&&b.from.y<a.to.y;};
std::vector<Case>cases;
for(int kind:{156,162,144,146}){
T=f0.get_unit_type(UnitTypes(kind));
for(int theta=0;theta<256;theta+=8){ // fixed ground-plane heading; all quadrants
 int count=0;
 for(int rad=24;rad<=90;rad++){
  auto initialDir=f0.direction_from_index(theta);xy P=f0.to_xy(f0.direction_xy(initialDir,rad)),M=f0.to_xy(f0.direction_xy(f0.xy_direction(P),25));
  rect mb=f0.unit_type_bounding_box(A,M),rb=f0.unit_type_bounding_box(R,{0,0}),tb=f0.unit_type_bounding_box(T,P);
  int gap=f0.xy_length(xy(std::max({0,mb.from.x-tb.to.x,tb.from.x-mb.to.x}),std::max({0,mb.from.y-tb.to.y,tb.from.y-mb.to.y})));
  if(gap>20||overlap(rb,tb)||overlap(mb,tb))continue;
  // One no-wall and several tangential wall choices. Do not overlap actual bodies.
  if((count++%3)!=0)continue;
  if(!f0.unit_type_can_fit_at(R,B)||!f0.unit_type_can_fit_at(T,B+P)||!f0.unit_type_can_fit_at(A,B+M))continue;
  cases.push_back({kind,P.x,P.y,0,0,0,int(theta)});
  int found[4]={0,0,0,0};
  for(int wy=-82;wy<=82;wy+=2)for(int wx=-82;wx<=82;wx+=2){
   xy V(wx,wy);rect w=f0.unit_type_bounding_box(W,V);
   if(overlap(w,rb)||overlap(w,tb)||overlap(w,mb)||!f0.unit_type_can_fit_at(W,B+V))continue;
   int nearX=std::max(w.from.x,std::min(M.x,w.to.x)),nearY=std::max(w.from.y,std::min(M.y,w.to.y));
   if(std::max(abs(M.x-nearX),abs(M.y-nearY))>13)continue;
   int k=(wx>=M.x?1:0)+(wy>=M.y?2:0);if(found[k]>=1)continue;
   cases.push_back({kind,P.x,P.y,1,wx,wy,theta});found[k]++;
  }
 }
}
}
fprintf(stderr,"configs=%zu\n",cases.size());
puts("id,kind,dx,dy,wall,wx,wy,dir,age,bodyX,bodyY,scarX,scarY,targetX,targetY,gap,os,ms,hp,shield,heading,primaryHit");
int n=0,failed=0;
for(auto c:cases){
 auto &old=p.st();auto tmp=copy_state(old);p.set_st(tmp);auto&f=p.funcs();
 auto mk=[&](int id,int owner,xy q){auto*u=f.create_completed_unit(f.get_unit_type(UnitTypes(id)),B+q,owner);if(!u||u->position!=B+q)throw std::runtime_error("placement altered");f.set_unit_order(u,f.get_order_type(Orders::Nothing));u->ground_weapon_cooldown=u->air_weapon_cooldown=240;return u;};
 auto*r=mk(81,2,{0,0}),*t=mk(c.kind,0,{c.dx,c.dy}),*a=mk(85,2,{0,104});if(c.wall)mk(162,2,{c.wx,c.wy});
 t->hp=fp8::integer(5000);auto th=t->hp,ts=t->shield_points;r->ground_weapon_cooldown=r->air_weapon_cooldown=0;
 f.set_unit_heading(r,f.xy_direction(xy(c.dx,c.dy)));f.hide_unit(a);a->fighter.parent=r;a->fighter.is_outside=false;r->reaver.inside_units.push_front(*a);++r->reaver.inside_count;f.set_unit_order(r,f.get_order_type(Orders::ReaverFight),t);
 auto uid=f.get_unit_id_32(a);int release=-1,hit=-1,gone=-1;
 for(int k=0;k<=135;k++){
 if(k)p.next_frame();if(release<0&&!r->reaver.inside_count)release=k;if(release<0)continue;
 auto*q=f.get_unit(uid);bool live=q&&q->sprite&&q->order_type;bool damaged=t->hp<th||t->shield_points<ts;int age=k-release;
 printf("%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d\n",n,c.kind,c.dx,c.dy,c.wall,c.wx,c.wy,c.dir,age,r->position.x-B.x,r->position.y-B.y,live?q->position.x-B.x:-9999,live?q->position.y-B.y:-9999,t->position.x-B.x,t->position.y-B.y,live?f.units_distance(q,t):-1,live?int(q->order_state):-1,live?int(q->movement_state):-1,t->hp.raw_value,t->shield_points.raw_value,int((unsigned char)r->heading.raw_value),int(damaged));
 if(damaged&&hit<0)hit=age;if(!live&&gone<0)gone=age;if((hit>=0&&age>hit+2)||(gone>=0&&age>gone+6))break;
 }
 if(release<0)failed++;
 n++;p.set_st(old);
}
fprintf(stderr,"actual=%d noRelease=%d\n",n,failed);
}catch(const std::exception&e){fprintf(stderr,"error %s\n",e.what());return 2;}}
