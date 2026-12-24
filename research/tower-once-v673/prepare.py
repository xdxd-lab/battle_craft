from pathlib import Path
import sys
h=Path(sys.argv[1],'bwgame.h').read_text()
def patch(a,b):
 global h
 assert h.count(a)==1,(a,h.count(a));h=h.replace(a,b)
patch('case 12: // elapsed time\n\t\t\treturn trigger_count_comparison(c, st.current_frame);','case 4: {int n=0;for(int p:trigger_players(owner,c.group)) n+=st.current_minerals[p];return trigger_count_comparison(c,n);} case 12: return trigger_count_comparison(c, st.current_frame);')
patch('} else if (a.num_n == 8) {\n\t\t\t\t\tif (a.extra_n == 0 || a.extra_n == 2) {\n\t\t\t\t\t\tif (st.current_minerals[p] <','} else if (a.num_n == 9) {\n\t\t\t\t\tif (a.extra_n == 0 || a.extra_n == 2) {\n\t\t\t\t\t\tif (st.current_minerals[p] <')
patch('case 24: // remove unit', '''case 47: return true; // CHK comment
  case 23: { // kill unit at location, narrowly for photon-purchase two records (count 0 = all)
    for (unit_t* u:find_units(st.locations.at(a.location-1).area)){
     if (ut_turret(u)||unit_dying(u)||!unit_is_at_elevation_flags(u,st.locations[a.location-1].elevation_flags)) continue;
     if (trigger_players_pred(owner,a.group_n,u->owner) && (a.extra_n==229 || (int)u->unit_type->id==a.extra_n)) kill_unit(u);
    } return true;}
  case 24: // remove unit''')
Path('bwgame.h').write_text(h)
