#include <iostream>
#include "bwgame.h"
using namespace bwgame;
int main(int argc,char** argv){
 if(argc!=2)return 2;
 game_player p; data_loading::data_files_loader<> files;
 for(auto f:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})files.add_mpq_file(a_string("StarEdit/")+f);
 p.init(files); game_load_functions loader(p.st()); loader.load_map_file(argv[1],{},true);
 state_functions fn(p.st());
 using U=UnitTypes; U ids[]={U::Hero_Jim_Raynor_Marine,U::Hero_Fenix_Dragoon,U::Hero_Kukulza_Mutalisk,U::Hero_Hunter_Killer,U::Hero_Tassadar_Zeratul_Archon,U::Hero_Tom_Kazansky,U::Hero_Hyperion,U::Hero_Artanis,U::Zerg_Scourge,U::Zerg_Guardian,U::Terran_Valkyrie,U::Hero_Warbringer,U::Protoss_Scarab,U::Terran_Marine,U::Zerg_Hydralisk,U::Protoss_Dragoon};
 for(auto id:ids) {
 const auto* t=fn.get_unit_type(id); unit_t u{}; u.owner=0; u.unit_type=t; u.status_flags=0; 
 auto range=[&](auto w){if(!w)return -1; return fn.weapon_max_range(&u,&*w);};
 printf("unit,%d,%d,%d,%d,%d,%d,%d,%d,%d\n",(int)id,t->dimensions.from.x,t->dimensions.from.y,t->dimensions.to.x,t->dimensions.to.y,(t->ground_weapon?(int)t->ground_weapon->id:130),range(t->ground_weapon),(t->air_weapon?(int)t->air_weapon->id:130),range(t->air_weapon));
 }
 auto d=fn.get_unit_type(U::Hero_Fenix_Dragoon);
 for(int axis=0;axis<2;axis++) for(int a=192;a<=2752;a+=32){
 int center=axis?1256:1504, W=3072;
 auto point=[&](int b){return axis?xy(a,b):xy(b,a);};
 for(int terrain=0;terrain<2;terrain++){
 auto ok=[&](int b){return terrain?fn.unit_type_can_fit_at(d,point(b)):fn.is_walkable(point(b));};
 if(!ok(center))continue;
 int l=center,r=center;while(l>0&&ok(l-1))l--;while(r<W-1&&ok(r+1))r++;
 printf("road,%d,%d,%d,%d,%d,%d\n",axis,a,terrain,l,r,r-l+1);
 }
 }
}
