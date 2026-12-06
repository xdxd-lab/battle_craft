// Compile against the pinned OpenBW source with -std=c++17; no sprite pixels
// are written or redistributed. Args: MPQ dir and a usable SCX.
#include <algorithm>
#include <iostream>
#include <limits>
#include <stdexcept>
#include "bwgame.h"
using namespace bwgame;
struct Rect {
 int l=99999,t=99999,r=-99999,b=-99999;
 void merge(const image_t* img,int dir){
  const auto& grp=*img->grp; const auto& fr=grp.frames.at(img->frame_index_base+dir);
  const int ox=int(fr.offset.x)-int(grp.width)/2+img->offset.x, oy=int(fr.offset.y)-int(grp.height)/2+img->offset.y;
  for(size_t y=0;y<fr.size.y;y++){
   const uint8_t* p=fr.data_container.data()+fr.line_data_offset.at(y);
   for(size_t x=0;x<fr.size.x;){
    int op=*p++,n=op&0x80?op&127:op&0x40?op&63:op;
    if(!n||n+x>fr.size.x)throw std::runtime_error("invalid GRP row");
    if(!(op&0x80)){
     l=std::min(l,ox+int(x));r=std::max(r,ox+int(x)+n);
     t=std::min(t,oy+int(y));b=std::max(b,oy+int(y)+1);
     p+=op&0x40?1:n;
    }
    x+=n;
   }
  }
 }
};
int main(int argc,char**argv){try{
 if(argc!=3)throw std::runtime_error("args: MPQ_DIR SCX");
 game_player p; data_loading::data_files_loader<> files;
 for(auto n:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})files.add_mpq_file(a_string(argv[1])+"/"+n);
 p.init(files);auto&s=p.st();auto& f=p.funcs();game_load_functions loader(s);
 loader.load_map_file(argv[2],[&]{for(int i=0;i<4;i++)s.players[i].controller=player_t::controller_occupied;},false);
 for(int k:{20,28,78,60,17,54}){
  auto*u=f.create_completed_unit(f.get_unit_type(UnitTypes(k)),{1504,1248},0);
  if(!u||!u->sprite||!u->sprite->main_image)throw std::runtime_error("fixture unit missing");
  auto* main=u->sprite->main_image;
  std::cout<<k<<" image "<<(int)main->image_type->id<<" base "<<main->frame_index_base;
  for(int dir:{0,4,8}){
   Rect a;a.merge(main,dir);
   if(k==17 && u->subunit && u->subunit->sprite && u->subunit->sprite->main_image)
    a.merge(u->subunit->sprite->main_image,dir);
   std::cout<<" "<<a.r-a.l<<"x"<<a.b-a.t;
  }
  std::cout<<"\n"; f.kill_unit(u);
 }
 }catch(const std::exception&e){std::cerr<<e.what()<<'\n';return 1;}}
