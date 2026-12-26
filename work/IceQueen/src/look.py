import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from test import *
p=sys.argv[-1] if '--' in sys.argv else 'temp'
oo=readstage(p)
sh=start(550)
sc.display.matcap_ssao_distance=12
sc.camera.data.clip_end=15000
for a,h,c,span,f in [(0,57,(49,-8,233),196,'boots'),(85,0,(0,-75,980),210,'bow'),(-50,0,(0,-45,1116),260,'left'),(38,43,(493,-10,960),221,'hand'),(90,-5,(0,-65,845),200,'bag'),(125,-15,(0,0,1100),270,'backcap')]:
    d=Vector((math.sin(math.radians(a))*math.cos(math.radians(h)),-math.cos(math.radians(a))*math.cos(math.radians(h)),math.sin(math.radians(h)))).normalized()
    cam=sc.camera
    cam.location=Vector(c)+d*3400
    cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=span
    sc.render.filepath=str(root/'qa'/f'{p}{f}.png')
    assert bpy.ops.render.render(write_still=True)=={'FINISHED'}
