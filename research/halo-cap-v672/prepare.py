# Read-only hooks for the pinned OpenBW source; no game asset included.
from pathlib import Path
import sys
s=(Path(sys.argv[1])/'bwgame.h').read_text()
s=s.replace('void bullet_hit(bullet_t* b) {','void bullet_hit(bullet_t* b) {\n        mark(b,1);',1)
s=s.replace('--st.active_bullets_size;','mark(b,2);\n        --st.active_bullets_size;',1)
s=s.replace('++st.active_bullets_size;','++st.active_bullets_size;\n        mark(b,0);',1)
Path('observed.h').write_text(s)
