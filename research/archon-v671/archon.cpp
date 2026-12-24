#include "bwgame.h"
#include <iostream>
#include <string>
using namespace bwgame;
int main(int ac,char**av){try{
 game_player p;data_loading::data_files_loader<> files;for(auto fn:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})files.add_mpq_file(fn);p.init(files);
 auto&clean=p.st();game_load_functions load(clean);load.load_map_file(av[1],[&]{for(int i=0;i<4;i++)clean.players[i].controller=player_t::controller_occupied;},false);for(auto&t:clean.running_triggers)t.clear();
 for(int i=0;i<4;i++)for(int j=0;j<4;j++)clean.alliances[i][j]=(i<2)==(j<2)?2:0;
 std::cout<<"case,seed,primary_id,side_id,side_owner,d_x,shot_x,shot_y,gap,damage_frame,primary_HP,primary_sh,side_HP,side_sh,miss,rig,initial_primary_gap,initial_shooter_y,side_dy\n";
 std::string nm;int ip,is,owner,dx,real;
 while(std::cin>>nm>>ip>>is>>owner>>dx>>real)for(int seed:{17,42}){
 auto st=copy_state(clean);p.set_st(st);auto&f=p.funcs();st.lcg_rand_state=seed;xy o(1504,1248);
 int ix=nm.rfind("v-",0)==0?0:dx, iy=nm.rfind("v-",0)==0?dx:0; auto spawn=[&](int k,int x,int pl,int y=0){auto*u=f.create_completed_unit(f.get_unit_type(UnitTypes(k)),o+xy(x,y+(k==76&&ix<= -40?44:0)),pl);if(!u||u->position!=o+xy(x,y+(k==76&&ix<= -40?44:0)))throw std::runtime_error(nm+" illegal placement "+std::to_string(k));f.set_unit_order(u,f.get_order_type(Orders::Nothing));return u;};
 auto*att=spawn(76,-80,0);auto*a=spawn(ip,0,2);auto*b=spawn(is,ix,owner,iy);auto*wp=f.get_weapon_type(WeaponTypes(71));
 int initial_gap=f.units_distance(att,a);if(initial_gap>f.weapon_max_range(att,wp))throw std::runtime_error(nm+" starting out of range "+std::to_string(initial_gap));
 if((!f.u_flying(a)&&!f.u_flying(b)&&f.units_distance(a,b)==0)||(!f.u_flying(b)&&f.units_distance(att,b)==0))throw std::runtime_error(nm+" initial ground overlap");int sy=att->position.y-o.y;
 auto d=[&](unit_t*t){return std::pair<int,int>{t->hp.raw_value,t->shield_points.raw_value};};
 auto refA=d(a),refB=d(b);auto ap=a->position,bp=b->position;
 f.set_unit_order(att,f.get_order_type(Orders::AttackUnit),a);att->order_process_timer=0;att->heading=64_dir;
 if(!real){att->order_target.unit=a;att->order_target.pos=a->position;f.fire_weapon(att,wp);f.set_unit_order(att,f.get_order_type(Orders::Nothing)); if(!st.active_bullets_size)throw std::runtime_error(nm+" no forced shot idx "+std::to_string(att->status_flags)+" cannot="+std::to_string(f.u_cannot_attack(att)));}
 xy ox(0,0);bool has=false;int miss=-1,gap=-1;
 for(int fr=0;fr<=36;fr++){
 for(auto&bb:st.active_bullets)if(bb.weapon_type==wp&&bb.bullet_owner_unit==att&&!has){ox=bb.sprite->position-o;has=true;miss=bb.hit_flags&1;gap=f.unit_distance_to(b,bb.sprite->position);}
 auto da=d(a),db=d(b);
 if(has&&da.first+da.second<refA.first+refA.second){
 std::cout<<nm<<','<<seed<<','<<ip<<','<<is<<','<<owner<<','<<ix<<','<<ox.x<<','<<ox.y<<','<<gap<<','<<fr<<','<<(refA.first-da.first)/256.<<','<<(refA.second-da.second)/256.<<','<<(refB.first-db.first)/256.<<','<<(refB.second-db.second)/256.<<','<<miss<<','<<real<<','<<initial_gap<<','<<sy<<','<<iy<<"\n";break;}
 if(fr==36)throw std::runtime_error(nm+" no primary hit shot="+std::to_string(has)+" hp="+std::to_string(a->hp.raw_value));
 refA=da;refB=db;for(auto*u:{a,b}){u->ground_weapon_cooldown=210;u->air_weapon_cooldown=210;}
 if(a->position!=ap)f.move_unit(a,ap);if(b->position!=bp)f.move_unit(b,bp);p.next_frame();}
 p.set_st(clean);}
 }catch(const std::exception&e){std::cerr<<e.what()<<"\n";return 1;}}
