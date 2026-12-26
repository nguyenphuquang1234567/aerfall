import sys, pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from scene import *
import itertools
def readstage(folder='temp',factors=1):
    clear()
    objects={}
    for p in ['Body','Head','Hair']:
        lines=(root/'qa'/folder/(p+'.obj')).read_text().splitlines()
        v=np.array([l.split()[1:4] for l in lines if l.startswith('v ')],float)
        v=v[:,[0,2,1]]*[1,-1,1]*factors
        faces=[tuple(int(i)-1 for i in l.split()[1:]) for l in lines if l.startswith('f ')]
        ob=mesh(p,v.tolist(),faces)
        objects[p]=ob
    bpy.context.view_layer.update()
    return objects
def bvh(ob):
    me=ob.data
    return BVHTree.FromPolygons([o.co for o in me.vertices],[list(f.vertices) for f in me.polygons])
def overlaps(objects):
    trees={p:bvh(o) for p,o in objects.items()}
    for a,b in itertools.combinations(objects,2):
        pairs=trees[a].overlap(trees[b])
        print(a,b,len(pairs))
        if not pairs:continue
        pts=np.array([objects[b].data.polygons[j].center[:] for i,j in pairs])
        print('bounds',pts.min(0).round(2),pts.max(0).round(2))
        print('x,y(deep),orig Y',Counter((int(round(x/10)*10),int(round(y/10)*10),int(round((1282-z)/10)*10)) for x,y,z in pts).most_common(20))
def views(objects,pre):
    sh=start(840)
    sh.color_type='OBJECT'
    sc.display.matcap_ssao_distance=19
    for k,color in zip(['Head','Hair','Body'],[(.95,.75,.62,1),(.48,.58,.88,1),(.58,.65,.7,1)]):
        objects[k].color=color
    sc.camera.data.clip_end=15000
    for a in ([0,90,180,37] if pre=='fit' else [0,90,180,37,-50]):
        for name,c,span in [('full',(0,20,628),1330),('detail',(0,0,1109),341)]:
            if a==180 and name=='detail':continue
            if a in (37,-50) and name=='full':continue
            cam=sc.camera
            d=Vector((math.sin(math.radians(a)),-math.cos(math.radians(a)),.08 if a==37 else 0)).normalized()
            cam.location=Vector(c)+d*3400
            cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
            cam.data.ortho_scale=span
            sc.render.filepath=str(root/'qa'/f'{pre}{name}{a}.png')
            assert bpy.ops.render.render(write_still=True)=={'FINISHED'}
if __name__=='__main__':
    p=sys.argv[-1] if '--' in sys.argv else 'temp'
    oo=readstage(p)
    overlaps(oo)
    views(oo,'fit' if p=='temp' else 'quad')
