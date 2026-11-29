"""Run from the folder containing the built ./probe; args: archive-dir, flat.chk, original.scx, output.csv."""
import csv,subprocess,sys,itertools,concurrent.futures
archives,flat,orig,out=sys.argv[1:]
matrix=list(itertools.product((('stock-flat',flat),('2009-speed',orig)),(66,78,38,53),('E','W','S','N','SE'),(0,1),('hold',)))
matrix+=list(itertools.product((('stock-flat',flat),('2009-speed',orig)),(66,78,38,53),('E',),(1,),('attack',)))
def run(row):
 (tag,path),unit,axis,offs,order=row
 txt=subprocess.check_output(['./probe',archives,path,str(unit),axis,str(offs),order],text=True)
 assert len(txt.strip().splitlines())==1
 return [tag]+txt.strip().split(',')[1:]
with concurrent.futures.ThreadPoolExecutor(3) as pool,open(out,'w',newline='') as dest:
 w=csv.writer(dest);w.writerow('map id dir offset mode singularity grooved max_box_px anchor_delta_per_axis_px initial_box_px initial_fire_gate windup_frame windup_gap projectile_frame projectile_gap hit_frame hit_gap attacker_moved target_moved'.split())
 for r in pool.map(run,matrix):w.writerow(r)
