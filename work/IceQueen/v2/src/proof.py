import sys,pathlib
base=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base.parent/'src'))
from orbit import *
from test import bvh
from mathutils import Vector
s=1.7/1255.
def metrics():
    objs={p:bpy.data.objects[p] for p in ('Hair','Head','Body')}
    T={p:bvh(o) for p,o in objs.items()}
    old=not bpy.data.filepath.endswith("v2.blend")
    val={}
    for z in (1155,1160,1165):
        t=[T[o].ray_cast((0,-8*s,z*s),(0,-1,0))[-1] for o in ('Hair','Head')]
        val[z]=(t[0]-t[1])*1000
    print('ray distances',val)
    pth=base/'qa'/('before' if old else 'after')/'measure.json'
    pth.write_text(json.dumps(val,indent=2))
    if not old:
        sys.path.insert(0,str(base/"src"))
        from audit import check_seam
        models={}
        for ob in objs.values():bpy.data.objects.remove(ob,do_unlink=True)
        for p in ['Body','Hair','Head']:
            bpy.ops.wm.obj_import(filepath=str(base/'parts'/f'{p}.obj'))
            ob=bpy.context.active_object
            bpy.context.view_layer.update()
            models[p]=(np.array([ob.matrix_world@a.co for a in ob.data.vertices]),np.array([tuple(a.vertices) for a in ob.data.polygons]))
        d=check_seam(models)
        (base/'qa'/'obj_seam.json').write_text(json.dumps(d,indent=2))
def movie():
    view()
    sc.display.render_aa='16'
    sc.display.matcap_ssao_samples=32
    sc.display.matcap_ssao_distance=.016
    for p in ('Head','Body','Hair'):
        bpy.data.objects[p].color=(.52,.622,.82,1) if p=='Hair' else (.785,.74,.69,1)
    # Two passes from a shallow turn down to a low viewing angle. No roll.
    for i in range(360):
        t=2*math.pi*i/360.
        theta=-56*math.sin(t)
        h=4-70*(1-math.cos(t))/2
        bend=(1-math.cos(t))*.5
        center=(0,-s*(26+17*bend),s*(1123+3*math.cos(t)))
        span=(335-28*bend)*s
        prepare_camera(theta,h,center,span,(1440,1280))
        render(base/'qa'/f'frames/view{i:04d}.png')
if __name__=='__main__':
    if 'video' in opts:movie()
    else:metrics()
