// C++17 + pinned OpenBW headers. Builds terrain at runtime; no original assets output.
#include <iostream>
#include <fstream>
#include <iterator>
#include "bwgame.h"
using namespace bwgame;
int main(int argc,char**v){try{if(argc!=2&&argc!=5)throw std::runtime_error("usage: UNIT_ID [TARGET_ID HULL_ANGLE TURRET_ANGLE]; set BC_MPQ_DIR and BC_SCX");if(!std::getenv("BC_MPQ_DIR")||!std::getenv("BC_SCX"))throw std::runtime_error("set BC_MPQ_DIR and BC_SCX");game_player p;data_loading::data_files_loader<> files;for(auto n:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})files.add_mpq_file(a_string(std::getenv("BC_MPQ_DIR"))+"/"+n);p.init(files);// Keep source UNIx/weapon stat overrides and original tileset; replace terrain/placed units/triggers only.
a_vector<uint8_t> src;data_loading::mpq_file<> archive(std::getenv("BC_SCX"));archive(src,"staredit/scenario.chk");std::vector<uint8_t> raw;
for(size_t off=0;off+8<=src.size();){const uint8_t*ptr=src.data()+off;uint32_t n=uint32_t(ptr[4])|(uint32_t(ptr[5])<<8)|(uint32_t(ptr[6])<<16)|(uint32_t(ptr[7])<<24);std::string tag(reinterpret_cast<const char*>(ptr),4);off+=8;if(n>src.size()-off)throw std::runtime_error("bad CHK chunk");auto len=tag=="UNIT"||tag=="THG2"||tag=="TRIG"?0u:n;raw.insert(raw.end(),ptr,ptr+4);for(int i=0;i<4;i++)raw.push_back((len>>(8*i))&255);if(tag=="MTXM"){for(unsigned j=0;j<len;j++)raw.push_back((326>>(8*(j%2)))&255);}else raw.insert(raw.end(),src.begin()+off,src.begin()+off+len);off+=n;}
auto&s=p.st();auto&f=p.funcs();game_load_functions loader(s);loader.load_map_data(raw.data(),raw.size(),[&]{for(int i=0;i<4;i++)s.players[i].controller=player_t::controller_occupied;},false);
s.alliances[0][2]=s.alliances[2][0]=0;for(int j=0;j<12;j++)p.next_frame();const xy pos{736,1248},dest{2304,1248};int id=std::stoi(v[1]);
auto*u=f.create_completed_unit(f.get_unit_type(UnitTypes(id)),pos,0);if(!u||u->position!=pos)throw std::runtime_error("bad position");
if(argc==2){int bad=0;for(int y=pos.y-32;y<=pos.y+32;y+=8)for(int x=pos.x-16;x<=dest.x+16;x+=8)bad+=!f.is_walkable(xy{x,y});if(bad)throw std::runtime_error("terrain");int maxlat=0,tpass[3]={};
f.set_unit_heading(u,f.xy_direction(xy{1,0}));f.set_unit_order(u,f.get_order_type(Orders::Move),dest);
for(int j=1;j<=600;j++){p.next_frame();int dx=u->position.x-pos.x,z=u->position.y-pos.y;maxlat=std::max(maxlat,std::abs(z));for(int i=0;i<3;i++)if(!tpass[i]&&dx>=500*(i+1))tpass[i]=j;if(j<=600)std::cout<<"walk,"<<id<<','<<j<<','<<dx<<','<<z<<','<<u->next_speed.raw_value<<','<<u->next_movement_waypoint.x<<','<<u->move_target.pos.x<<','<<u->movement_state<<'\n';}std::cout<<"pass,"<<id<<','<<tpass[0]<<','<<tpass[1]<<','<<tpass[2]<<','<<maxlat<<'\n';}
else{auto*t=f.create_completed_unit(f.get_unit_type(UnitTypes(std::stoi(v[2]))),pos+xy{100,0},2);
f.set_unit_order(t,f.get_order_type(Orders::Nothing));auto direction=[&](int degrees){return f.xy_direction(degrees==180?xy{-1,0}:degrees==90?xy{0,1}:xy{1,0});};f.set_unit_heading(u,direction(std::stoi(v[3])));if(u->subunit)f.set_unit_heading(u->subunit,direction(std::stoi(v[4])));
t->hp=fp8::integer(2000);t->shield_points=fp8::integer(0);s.lcg_rand_state=33;f.set_unit_order(u,f.get_order_type(Orders::HoldPosition),t);
for(int j=1;j<42;j++){f.set_unit_order(t,f.get_order_type(Orders::Nothing));p.next_frame();auto*a=u->subunit?u->subunit:u;if(a->ground_weapon_cooldown||t->hp<fp8::integer(2000)){std::cout<<"fire,"<<id<<','<<v[2]<<','<<v[3]<<','<<v[4]<<','<<j<<','<<int(f.direction_index(u->heading))<<','<<int(f.direction_index(a->heading))<<','<<(fp8::integer(2000)-t->hp).raw_value/256.0<<'\n';break;}}
}}
catch(std::exception const&e){std::cerr<<e.what()<<'\n';return 1;}}
