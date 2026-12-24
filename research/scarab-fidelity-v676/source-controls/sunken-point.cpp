#include "bwgame.h"
#include <iostream>
#include <fstream>
#include <vector>
#include <stdexcept>
using namespace bwgame;
int main(int argc,char**argv){try{
 if(argc!=3)return 2;
 game_player p;data_loading::data_files_loader<> files;for(auto n:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})files.add_mpq_file(n);p.init(files);auto&clean=p.st();game_load_functions l(clean);l.load_map_file(argv[1],[&]{for(int i=0;i<4;i++)clean.players[i].controller=player_t::controller_occupied;},false);
 for(auto&q:clean.running_triggers)q.clear();
 auto& f0=p.funcs();const int ids[]={20,78,53,76,81,77,10,48,17,54};
 const xy dirs[]={xy(1,0),xy(0,1),xy(-1,0),xy(0,-1),xy(1,1),xy(-1,1),xy(-1,-1),xy(1,-1)};
 std::ofstream O(argv[2]);O<<"case,seed,target,dir,dx,dy,towerX,towerY,targetX,targetY,gap,wantX,wantY,birthX,birthY,hitFlags,dodge,weaponType,nativeHp\n";
 int n=0;
 for(int id:ids)for(int seed:{17,42})for(int r=0;r<8;r++)for(int g:{2,35,80,130}){n++;
  auto st=copy_state(clean);p.set_st(st);auto&f=p.funcs();st.lcg_rand_state=seed;
  for(int i=0;i<12;i++)for(int j=0;j<12;j++)st.alliances[i][j]=2;st.alliances[0][2]=st.alliances[2][0]=0;
  xy o(1504,1232);auto*t=f.create_completed_unit(f.get_unit_type(UnitTypes(146)),o,0);if(!t)throw std::runtime_error("tower");
  o=t->position;auto*ut=f.get_unit_type(UnitTypes(id)),*tt=t->unit_type;xy d=dirs[r];int sx=d.x>0?tt->dimensions.to.x+ut->dimensions.from.x+1:tt->dimensions.from.x+ut->dimensions.to.x+1,sy=d.y>0?tt->dimensions.to.y+ut->dimensions.from.y+1:tt->dimensions.from.y+ut->dimensions.to.y+1;
  xy pt=o+xy(d.x?(sx+g)*d.x:0,d.y?(sy+(r>=4?(g+(g%2?9:0)):g))*d.y:0);
  auto*u=f.create_completed_unit(ut,pt,2);if(!u)throw std::runtime_error("target");if(u->position!=pt)f.move_unit(u,pt);
  // Explicit isolated geometry control: no fake manual impact.
  t->order_target.unit=u;t->order_target.pos=u->position;auto point=f.get_bullet_appear_at_target_pos(t,u);f.set_unit_heading(t,f.xy_direction(u->position-t->position));auto* w=f.unit_ground_weapon(t);
  int dist=f.units_distance(t,u),dodge=f.unit_target_miss_chance(t,u).raw_value;
  // Source fire_weapon performs normal create_bullet at actual source point.
  f.fire_weapon(t,w);const bullet_t* b=nullptr;for(auto&z:st.active_bullets)if(z.bullet_owner_unit==t)b=&z;
  if(!b)throw std::runtime_error("no bullet");
  O<<n<<','<<seed<<','<<id<<','<<r<<','<<g<<','<<(r>=4?(g+(g%2?9:0)):g)<<','<<o.x<<','<<o.y<<','<<u->position.x<<','<<u->position.y<<','<<dist<<','<<point.x<<','<<point.y<<','<<b->position.x<<','<<b->position.y<<','<<int(b->hit_flags)<<','<<dodge<<','<<int(b->weapon_type->bullet_type)<<','<<u->hp.raw_value<<'\n';
  p.set_st(clean);
 }
 return 0;
}catch(std::exception&e){std::cerr<<e.what()<<'\n';return 1;}}
