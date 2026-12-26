import sys,pathlib
base=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base.parent/'src'))
from render import *
setup_gpu()
sc.render.use_persistent_data=True
sc.cycles.samples=68
sc.cycles.adaptive_threshold=.022
for title,a,b,c,h,res in [
        ('Portrait',-28,-7,(0,-.035,1.465),.505,(1664,1760)),
        ('Jaw',65,-21,(0,-.021,1.467),.235,(1536,1280)),
        ('Front',0,0,(0,0,.85),1.82,(1920,2048)),
        ('Rear',180,0,(0,0,.85),1.82,(1536,1638))]:
    if opts and title not in opts:continue
    bpy.data.objects['Hair'].hide_render=title=='Jaw'
    prepare_camera(a,b,c,h,res)
    render(base/'preview'/(title+'.png'))
