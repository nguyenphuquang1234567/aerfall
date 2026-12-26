from pathlib import Path
import sys
base=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base/'src'))
from export_parts import *
assert root == base and root.name=="v3"
from audit import check_seam
main()
models={}
for p in parts:
    ob=bpy.data.objects[p]
    models[p]=(np.array([ob.matrix_world@a.co for a in ob.data.vertices]),np.array([tuple(a.vertices) for a in ob.data.polygons]))
(base/'qa'/'obj_seam.json').write_text(json.dumps(check_seam(models),indent=2))
