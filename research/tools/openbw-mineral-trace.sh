#!/bin/sh
# Work on a clean, disposable OpenBW checkout at 4b046d5. No game assets bundled.
# Run: sh openbw-mineral-trace.sh /path/to/openbw /path/to/map.scx
# Place legally acquired StarEdit MPQs under /path/to/openbw/StarEdit first.
# Optional diagnostic only: BC_ECON_CONTROL_NO_1500=1.
set -eu
[ "$#" -eq 2 ] || { echo 'usage: sh openbw-mineral-trace.sh OPENBW_DIR MAP.scx' >&2; exit 2; }
map=$2
case $map in /*);; *) map=$PWD/$map;; esac
cd "$1"
patch -p1 <<'PATCH_END'
--- a/bwgame.h
+++ b/bwgame.h
@@ -18885,13 +18885,23 @@
 	}
 
 	bool test_trigger_condition(const trigger::condition& c, int owner) const {
+        if(c.flags & 2) return true;
 		switch (c.type) {
 		case 2: // command
 			return trigger_count_comparison(c, trigger_command_count(st, owner, c.group, c.unit_id, c.num_n != 1));
 		case 3: // bring
+            if(c.location==0) return false;
 			return trigger_count_comparison(c, trigger_command_count(trigger_bring_count(st.locations.at(c.location - 1)), owner, c.group, c.unit_id, c.num_n != 1));
-		case 12: // elapsed time
-			return trigger_count_comparison(c, st.current_frame);
+		case 4: { // Accumulate: mineral balances in the idle map, plus supported gas cases
+            int count=0;
+            for(int p:trigger_players(owner,c.group)) {
+                if(c.extra_n==0 || c.extra_n==2) count+=st.current_minerals[p];
+                if(c.extra_n==1 || c.extra_n==2) count+=st.current_gas[p];
+            }
+            return trigger_count_comparison(c,count);
+        }
+        case 12: // elapsed time
+            return trigger_count_comparison(c, st.current_frame/16);
 		case 14: // opponents
 			return trigger_count_comparison(c, trigger_opponent_count(owner, c.group));
 		case 22: // always
@@ -19054,6 +19064,7 @@
 			rt.flags |= 4;
 			return true;
 		case 4: // wait
+            if(a.time_n==1500 && std::getenv("BC_ECON_CONTROL_NO_1500"))return true;
 			if (st.trigger_waiting[owner]) return false;
 			if (ra.flags & 1) {
 				ra.flags &= ~1;
@@ -19142,6 +19153,7 @@
 				}
 			}
 			return true;
+		case 23: // idle probe: kill all matching units at location (same eligibility as remove)
 		case 25: // remove unit at location
 			//for (int p : trigger_players(owner, a.group_n)) {
 			if (true) {
@@ -19178,9 +19190,10 @@
 					kill_unit(u);
 
 				};
-				for (unit_t* u : find_units(st.locations.at(a.location - 1).area)) {
-					proc(u);
-				}
+				if(a.location==0)return true;
+                a_vector<unit_t*> pending;
+                for (unit_t* u : find_units(st.locations.at(a.location - 1).area)) pending.push_back(u);
+                for (unit_t* u : pending) proc(u);
 			}
 			return true;
 		case 26: // set resources
@@ -19198,6 +19211,7 @@
 				} else if (a.num_n == 8) {
 					if (a.extra_n == 0 || a.extra_n == 2) {
 						st.current_minerals[p] += a.group2_n;
+                        if (p<4 && std::getenv("BC_ECON_PAYOUTS")) fprintf(stderr,"payout,%d,%d,%u,%td\n",st.current_frame,p+1,(unsigned)a.group2_n,rt.t-st.game->triggers.data()+1);
 						st.total_minerals_gathered[p] += a.group2_n;
 					}
 					if (a.extra_n == 1 || a.extra_n == 2) {
@@ -19216,7 +19230,15 @@
 				}
 			}
 			return true;
-		case 38: // move location
+		case 39: // idle probe: ensure no active seat unit would be moved
+            if(!a.location || !a.group2_n || a.location>st.locations.size() || a.group2_n>st.locations.size())return true;
+            for(unit_t* u: find_units(st.locations.at(a.location-1).area)){
+                if(!u->sprite || !trigger_players_pred(owner,a.group_n,u->owner) || !unit_is_at_elevation_flags(u,st.locations.at(a.location-1).elevation_flags))continue;
+                bool match=a.extra_n==229 || (a.extra_n==230 && (u->unit_type->group_flags & GroupFlags::Men)) || (int)u->unit_type->id==a.extra_n;
+                if(match)error("Idle probe unexpectedly encountered movable target: trigger %td player %d unit %d",rt.t-st.game->triggers.data()+1,owner+1,(int)u->unit_type->id);
+            }
+            return true;
+        case 38: // move location
 			if (true) {
 				auto& loc = st.locations.at(a.location - 1);
 				xy pos = (loc.area.from + loc.area.to) / 2;
@@ -19299,7 +19321,11 @@
 			}
 			return true;
 		default:
-			error("unknown trigger action %d", a.type);
+			if (a.type == 53 || a.type == 20 || a.type == 32 || a.type == 47 || a.type == 12 || a.type == 9){
+                static bool logged[256]{}; if(!logged[a.type]){logged[a.type]=true; fprintf(stderr,"probe ignored action %d\n",(int)a.type);}
+                return true;
+            }
+            error("unknown trigger action %d", a.type);
 			return false;
 		}
 	}
PATCH_END
cat > battle-craft-mineral-probe.cpp <<'CPP_END'
#include <iostream>
#include "bwgame.h"
using namespace bwgame;
int main(int argc,char** argv){
  if(argc!=2)return 2;
  try {
    game_player p;
    data_loading::data_files_loader<> files;
    for(auto f:{"patch_rt.mpq","BrooDat.mpq","StarDat.mpq"})files.add_mpq_file(a_string("StarEdit/")+f);
    p.init(files);
    game_load_functions loader(p.st());
    loader.load_map_file(argv[1], {}, true);
    auto& s=p.st();
    std::cerr<<"startFrame="<<s.current_frame<<" slots:";
    for(int i=0;i<8;++i)std::cerr<<int(s.players[i].controller)<<':'<<s.running_triggers[i].size()<<' ';
    std::cerr<<'\n';
    std::cout<<"frame,P1,P2,P3,P4,wait1,wait2,wait3,wait4\n";
    auto unit_counts=[&](){
        std::array<int,4> cores{};
        std::array<int,4> units{};
        for(const auto& u:s.visible_units) if(u.owner<4){
          ++units[u.owner];
          if(u.unit_type->id==UnitTypes::Protoss_Pylon)++cores[u.owner];
        }
        for(int i=0;i<4;++i)std::cerr<<"P"<<i+1<<"="<<cores[i]<<" cores/"<<units[i]<<" visible units ";
        std::cerr<<'\n';
    };
    unit_counts();
    auto last=s.current_minerals;
    unsigned frame0=s.current_frame;
    while(s.current_frame-frame0<1428){
      p.next_frame();
      const auto frame=s.current_frame-frame0;
      if(last!=s.current_minerals || frame==1428){
        std::cout<<frame;
        for(int i=0;i<4;++i)std::cout<<','<<s.current_minerals[i];
        for(int i=0;i<4;++i)std::cout<<','<<s.trigger_wait_timers[i];
        std::cout<<'\n';
        last=s.current_minerals;
      }
    }
    unit_counts();
  } catch(std::exception const& e){std::cerr<<e.what()<<'\n';return 3;}
}
CPP_END
c++ -O1 -std=c++17 battle-craft-mineral-probe.cpp -o battle-craft-mineral-probe
BC_ECON_PAYOUTS=1 ./battle-craft-mineral-probe "$map"
