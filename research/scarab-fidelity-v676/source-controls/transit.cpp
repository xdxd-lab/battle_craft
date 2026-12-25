#include "bwgame.h"
#include <cstdio>
#include <string>
#include <vector>
#include <array>
using namespace bwgame;
struct Case {std::string name; int tx,ty;int targetID,own,other,placement,circle,family,side,dynamic;};
int main(int ac,char**av){try{if(ac!=2) return 1;
 game_player p;data_loading::data_files_loader<> fs;for(auto n:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})fs.add_mpq_file(n);p.init(fs);auto&s=p.st();game_load_functions load(s);load.load_map_file(av[1],[&]{for(int i=0;i<4;i++)s.players[i].controller=player_t::controller_occupied;},false);
 for(auto& ts:s.running_triggers)ts.clear();for(int i=0;i<12;i++)for(int j=0;j<12;j++)s.alliances[i][j]=2;s.alliances[2][0]=s.alliances[0][2]=0;
 auto&f0=p.funcs();auto*ut=const_cast<unit_type_t*>(f0.get_unit_type(UnitTypes(85)));auto*sp=const_cast<sprite_type_t*>(ut->flingy->sprite.operator->());
 fprintf(stderr,"DAT id=%d dim=%d,%d,%d,%d placement=%d,%d flingy=%d movement=%d sprite=%d sel=%d selY=%d selectHealth=%d weapon=%d rings=%d,%d,%d\n",int(ut->id),ut->dimensions.from.x,ut->dimensions.from.y,ut->dimensions.to.x,ut->dimensions.to.y,ut->placement_size.x,ut->placement_size.y,int(ut->flingy->id),ut->flingy->movement_type,int(sp->id),sp->selection_circle,sp->selection_circle_vpos,sp->health_bar_size,int(ut->ground_weapon->id),ut->ground_weapon->inner_splash_radius,ut->ground_weapon->medium_splash_radius,ut->ground_weapon->outer_splash_radius);
 std::vector<Case> v;int i=0;auto add=[&](Case c){c.name+="."+std::to_string(i++);v.push_back(c);};
for(int obstacle:{0,1})for(int side:{-1,1})for(int nearF:{1,2,3,4})for(int duration:{1,2,3,7})for(int across:{9,13})add({"transit",3,2,20,2,0,-1,-1,obstacle,side,nearF*1000+duration*100+across});
 const xy B(1504,1200);auto od=ut->dimensions;auto op=ut->placement_size;auto os=sp->selection_circle;int skipped=0;
 puts("case,tx,ty,target,own,other,place,sel,family,side,motion,age,hx,hy,x,y,txNow,tyNow,gap,os,ms,wayX,wayY,hp,shield,no_collide,path_n,wallX,wallY,wallL,wallT,wallR,wallB");
 for(auto&c:v){
 auto& s0=p.st();auto tmp=copy_state(s0);p.set_st(tmp);auto&f=p.funcs();
 ut->dimensions={{c.own,c.own},{c.own,c.own}};ut->placement_size=c.placement<0?op:xy(c.placement,c.placement);sp->selection_circle=c.circle<0?os:c.circle;
 auto*tt=const_cast<unit_type_t*>(f.get_unit_type(UnitTypes(c.targetID)));auto td=tt->dimensions;tt->dimensions={td.from+xy(c.other,c.other),td.to+xy(c.other,c.other)};
 auto mk=[&](int k,int o,xy off){auto*q=f.create_completed_unit(f.get_unit_type(UnitTypes(k)),B+off,o);if(!q||q->position!=B+off)throw std::runtime_error("placement");f.set_unit_order(q,f.get_order_type(Orders::Nothing));return q;};
 auto*r=mk(81,2,{0,0});auto*t=mk(c.targetID,0,{240,80});auto*a=mk(85,2,{0,104});t->hp=fp8::integer(5000);f.move_unit(t,B+xy(168,0));unit_t*b=nullptr;
 auto *bul=f.get_unit_type(UnitTypes(162));xy nearCorner={25+c.tx,c.side<0?-c.ty:c.ty};
 int wx=nearCorner.x+bul->dimensions.from.x,wy=c.side<0?nearCorner.y+bul->dimensions.from.y:nearCorner.y-bul->dimensions.to.y;
 if(c.family) b=mk(162,2,{wx,wy});
 int start=c.dynamic/1000, duration=(c.dynamic%1000)/100,across=c.dynamic%100,clear=1;
 xy sideAt={nearCorner.x+across,nearCorner.y+(c.side<0?-(tt->dimensions.to.y+clear):tt->dimensions.from.y+clear)};
 f.set_unit_heading(r,f.xy_direction(xy(168,0)));f.hide_unit(a);a->fighter.parent=r;a->fighter.is_outside=false;r->reaver.inside_units.push_front(*a);++r->reaver.inside_count;f.set_unit_order(r,f.get_order_type(Orders::ReaverFight),t);auto uid=f.get_unit_id_32(a);int la=-1,hit=-1,gone=-1;
 for(int tick=0;tick<=112;tick++){
 if(la>=0&&tick-la==start)f.move_unit(t,B+sideAt); if(la>=0&&tick-la==start+duration)f.move_unit(t,B+xy(-160,-16));
 if(tick)p.next_frame();if(la<0&&!r->reaver.inside_count)la=tick;if(la<0)continue;
 auto*q=f.get_unit(uid);bool live=q&&q->sprite&&q->order_type;auto*path=live?q->path:nullptr;
 printf("%s,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d\n",c.name.c_str(),c.tx,c.ty,c.targetID,c.own,c.other,c.placement,c.circle,c.family,c.side,c.dynamic,tick-la,
 r->position.x-B.x,r->position.y-B.y,live?q->position.x-B.x:-9999,live?q->position.y-B.y:-9999,t->position.x-B.x,t->position.y-B.y,live?f.units_distance(q,t):-1,live?int(q->order_state):-1,live?int(q->movement_state):-1,live?q->next_movement_waypoint.x-B.x:-9999,live?q->next_movement_waypoint.y-B.y:-9999,t->hp.raw_value,t->shield_points.raw_value,live?int(f.u_status_flag(q,unit_t::status_flag_no_collide)):-1,path?int(path->short_path.size()):-1,wx,wy,wx-bul->dimensions.from.x,wy-bul->dimensions.from.y,wx+bul->dimensions.to.x+1,wy+bul->dimensions.to.y+1);
 if(t->hp<fp8::integer(5000)&&hit<0)hit=tick-la;if(!live&&gone<0)gone=tick-la;if((hit>=0&&tick-la>hit+2)||(gone>=0&&tick-la>gone+8))break;
 }if(la<0)++skipped;
 tt->dimensions=td;ut->dimensions=od;ut->placement_size=op;sp->selection_circle=os;p.set_st(s0);
 }fprintf(stderr,"cases=%zu skipped=%d\n",v.size(),skipped);
 }catch(const std::exception&e){fprintf(stderr,"err %s\n",e.what());return 2;}}
