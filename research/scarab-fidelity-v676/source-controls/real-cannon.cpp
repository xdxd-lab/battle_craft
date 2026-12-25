#include "bwgame.h"
#include <cstdio>
#include <string>
#include <vector>
#include <array>
using namespace bwgame;
struct Case {std::string name; int tx,ty;int targetID,own,other,placement,circle,family,side,dynamic,tower=-1;};
int main(int ac,char**av){try{if(ac!=2) return 1;
 game_player p;data_loading::data_files_loader<> fs;for(auto n:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})fs.add_mpq_file(n);p.init(fs);auto&s=p.st();game_load_functions load(s);load.load_map_file(av[1],[&]{for(int i=0;i<4;i++)s.players[i].controller=player_t::controller_occupied;},false);
 for(auto& ts:s.running_triggers)ts.clear();for(int i=0;i<12;i++)for(int j=0;j<12;j++)s.alliances[i][j]=2;s.alliances[2][0]=s.alliances[0][2]=0;
 auto&f0=p.funcs();auto*ut=const_cast<unit_type_t*>(f0.get_unit_type(UnitTypes(85)));auto*sp=const_cast<sprite_type_t*>(ut->flingy->sprite.operator->());
 fprintf(stderr,"DAT id=%d dim=%d,%d,%d,%d placement=%d,%d flingy=%d movement=%d sprite=%d sel=%d selY=%d selectHealth=%d weapon=%d rings=%d,%d,%d\n",int(ut->id),ut->dimensions.from.x,ut->dimensions.from.y,ut->dimensions.to.x,ut->dimensions.to.y,ut->placement_size.x,ut->placement_size.y,int(ut->flingy->id),ut->flingy->movement_type,int(sp->id),sp->selection_circle,sp->selection_circle_vpos,sp->health_bar_size,int(ut->ground_weapon->id),ut->ground_weapon->inner_splash_radius,ut->ground_weapon->medium_splash_radius,ut->ground_weapon->outer_splash_radius);
 std::vector<Case> v;int i=0;auto add=[&](Case c){c.name+="."+std::to_string(i++);v.push_back(c);};
 // Static since before launch. Contiguous physically disjoint cannon corner. Case encoding other fields only in output.
 struct Fixed{xy pos;int owner;};std::vector<Fixed> existing;
 for(unit_t*u:ptr(s.visible_units)){u->ground_weapon_cooldown=u->air_weapon_cooldown=240;if((int)u->unit_type->id==162)existing.push_back({u->position,u->owner});}
 for(int tower=0;tower<(int)existing.size();tower++) for(int target:{20,78}) for(int xsign:{-1,1})for(int ysign:{-1,1})for(int i:{0,2,5})for(int xo:{24,30})for(int clear:{1,6}){
   int d=(target==20?34:41)+i;add({"cannon",xsign*d,ysign*d,target,2,0,-1,-1,1,xo,clear,tower});}
 fprintf(stderr,"actualPlacedCannons=%zu\n",existing.size());int badFit=0,blocked=0,relocated=0;
 auto od=ut->dimensions;auto op=ut->placement_size;auto os=sp->selection_circle;int skipped=0;
 puts("case,tx,ty,target,own,other,place,sel,family,side,motion,age,hx,hy,x,y,txNow,tyNow,gap,os,ms,wayX,wayY,hp,shield,no_collide,path_n,wallX,wallY,wallL,wallT,wallR,wallB,towerIndex,towerOwner,worldHX,worldHY");
 for(auto&c:v){
 auto& s0=p.st();auto tmp=copy_state(s0);p.set_st(tmp);auto&f=p.funcs();
 ut->dimensions={{c.own,c.own},{c.own,c.own}};ut->placement_size=c.placement<0?op:xy(c.placement,c.placement);sp->selection_circle=c.circle<0?os:c.circle;
 auto*tt=const_cast<unit_type_t*>(f.get_unit_type(UnitTypes(c.targetID)));auto td=tt->dimensions;tt->dimensions={td.from+xy(c.other,c.other),td.to+xy(c.other,c.other)};
 auto*bul=f.get_unit_type(UnitTypes(162));int xs=c.tx>0?1:-1,ys=c.ty>0?1:-1;int wx=xs>0?c.side+bul->dimensions.from.x:-c.side-bul->dimensions.to.x;
 int wy=ys>0?c.ty-tt->dimensions.from.y-c.dynamic-bul->dimensions.to.y:c.ty+tt->dimensions.to.y+c.dynamic+bul->dimensions.from.y;
 xy B=existing[c.tower].pos-xy(wx,wy);auto*rt=f.get_unit_type(UnitTypes(81));xy T=B+xy(c.tx,c.ty);auto dx=f.xy_direction(xy(c.tx,c.ty));xy Q=B+f.to_xy(f.direction_xy(dx,25));
 if(!f.unit_type_can_fit_at(rt,B)||!f.unit_type_can_fit_at(tt,T)||!f.unit_type_can_fit_at(ut,Q)){badFit++;p.set_st(s0);continue;}
 auto conflicts=[&](const unit_type_t* ty,xy n){rect a{n-ty->dimensions.from,n+ty->dimensions.to};for(unit_t* o:ptr(tmp.visible_units)){if(f.u_flying(o)||!o->sprite)continue;auto t=o->unit_type;rect b{o->position-t->dimensions.from,o->position+t->dimensions.to};if(a.from.x<=b.to.x&&a.to.x>=b.from.x&&a.from.y<=b.to.y&&a.to.y>=b.from.y)return true;}return false;};
 if(conflicts(rt,B)||conflicts(tt,T)||conflicts(ut,Q)){blocked++;p.set_st(s0);continue;}
 auto*r=f.create_completed_unit(rt,B,2);auto*t=f.create_completed_unit(tt,T,0);auto*a=f.create_completed_unit(ut,{1504,1200},2);if(!r||!t||!a||r->position!=B||t->position!=T){relocated++;p.set_st(s0);continue;}
 f.set_unit_order(r,f.get_order_type(Orders::Nothing));f.set_unit_order(t,f.get_order_type(Orders::Nothing));f.set_unit_order(a,f.get_order_type(Orders::Nothing));t->hp=fp8::integer(5000);
 f.set_unit_heading(r,f.xy_direction(xy(c.tx,c.ty)));f.hide_unit(a);a->fighter.parent=r;a->fighter.is_outside=false;r->reaver.inside_units.push_front(*a);++r->reaver.inside_count;f.set_unit_order(r,f.get_order_type(Orders::ReaverFight),t);auto uid=f.get_unit_id_32(a);int la=-1,hit=-1,gone=-1;
 for(int tick=0;tick<=112;tick++){

 if(tick)p.next_frame();if(la<0&&!r->reaver.inside_count)la=tick;if(la<0)continue;
 auto*q=f.get_unit(uid);bool live=q&&q->sprite&&q->order_type;auto*path=live?q->path:nullptr;
 printf("%s,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d\n",c.name.c_str(),c.tx,c.ty,c.targetID,c.own,c.other,c.placement,c.circle,c.family,c.side,c.dynamic,tick-la,
 r->position.x-B.x,r->position.y-B.y,live?q->position.x-B.x:-9999,live?q->position.y-B.y:-9999,t->position.x-B.x,t->position.y-B.y,live?f.units_distance(q,t):-1,live?int(q->order_state):-1,live?int(q->movement_state):-1,live?q->next_movement_waypoint.x-B.x:-9999,live?q->next_movement_waypoint.y-B.y:-9999,t->hp.raw_value,t->shield_points.raw_value,live?int(f.u_status_flag(q,unit_t::status_flag_no_collide)):-1,path?int(path->short_path.size()):-1,wx,wy,wx-bul->dimensions.from.x,wy-bul->dimensions.from.y,wx+bul->dimensions.to.x+1,wy+bul->dimensions.to.y+1,c.tower,existing[c.tower].owner,B.x,B.y);
 if(t->hp<fp8::integer(5000)&&hit<0)hit=tick-la;if(!live&&gone<0)gone=tick-la;if((hit>=0&&tick-la>hit+2)||(gone>=0&&tick-la>gone+8))break;
 }if(la<0)++skipped;
 tt->dimensions=td;ut->dimensions=od;ut->placement_size=op;sp->selection_circle=os;p.set_st(s0);
 }fprintf(stderr,"cases=%zu noLaunch=%d terrainRejected=%d physicalOverlap=%d relocated=%d\n",v.size(),skipped,badFit,blocked,relocated);
 }catch(const std::exception&e){fprintf(stderr,"err %s\n",e.what());return 2;}}
