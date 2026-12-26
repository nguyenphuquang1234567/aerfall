import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from test import *
sys.path.insert(0,str(pathlib.Path.home()/'.codex/skills/blender-asset-qa/scripts'))
import qa_check
def selfx(objects,stage):
    for p,o in objects.items():
        tree=bvh(o)
        labels=np.load(root/'qa'/stage/f'{p}.npy')
        faces=[set(f.vertices) for f in o.data.polygons]
        lbl=[labels[next(iter(f))] for f in faces]
        pairs=Counter(tuple(sorted((lbl[a],lbl[b]))) for a,b in tree.overlap(tree) if a<b and faces[a].isdisjoint(faces[b]))
        print('self-intersect by island',p,[(int(i),n) for (i,j),n in pairs.most_common() if i==j][:12])
def verify(objects,uv=False,eps=.0002):
    bpy.context.view_layer.update()
    stats=qa_check.run(objects=list(objects),eps=eps,tol=.001,uv=uv)
    print(json.dumps(stats,indent=1))
    return stats
if __name__=='__main__':
    stage=sys.argv[-1] if '--' in sys.argv else 'seated'
    objects=readstage(stage,1.7/1255.)
    mat=bpy.data.materials.new('Clay')
    for p,o in objects.items():o.data.materials.append(mat)
    selfx(objects,stage)
    verify(objects)
