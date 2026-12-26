from pathlib import Path
import bpy,sys
P=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(P.parent/'v2-color/src'))
from show import setview,prepare_camera,render,sc
setview()
sc.display.render_aa='8';sc.display.matcap_ssao_samples=10
sc.render.image_settings.compression=9
sc.render.use_persistent_data=True
sc.frame_set(1);prepare_camera(0,1,(0,0,.85),2.045,(960,1080))
sc.render.filepath=str(P/'frames'/'before')+'/'
bpy.ops.render.render(animation=True)
