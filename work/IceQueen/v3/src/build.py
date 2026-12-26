from pathlib import Path
import sys
base=Path(__file__).resolve().parents[1]
sys.path.extend([str(base/'src'),str(base.parent/'src')])
from deliver import *
from measure import investigate
def build():
    o=bpy.data.objects['Hair']
    data=np.load(base/'qa/geo/hair.npz')
    v,q,l=[data[k] for k in ('v','q','l')]
    assert len(o.data.vertices)==len(v) and np.array_equal(q,np.asarray([f.vertices[:] for f in o.data.polygons]))
    x,z,d=v.T
    flown=np.isin(l,[0,1,5,14])&(d<25)
    for name,mask in [('Crown',(l==1)&(z>1116)&(d<60)), ('Nape to shoulder',flown&(z<=1116)&(z>940)),('Lower curls',flown&(z<=940))]:
        idx=np.flatnonzero(mask).tolist()
        o.vertex_groups.new(name=name).add(idx,1.0,'REPLACE')
    o.vertex_groups.active_index=0
    v=v[:,[0,2,1]]*[1,-1,1]*factor
    me=o.data
    me.vertices.foreach_set('co',v.astype(np.float32).ravel())
    me.update()
    if 'final' in sys.argv:
        separate(o,l)
    normals(o,'Hair')
    assert not me.validate(verbose=True)
    bpy.context.view_layer.update()
    a=bvh(o)
    for name in ['Head','Body']:
        item=bpy.data.objects[name]
        b=bvh(item)
        pairs=a.overlap(b)
        print('contact',name,len(pairs),Counter(int(l[me.polygons[i].vertices[0]]) for i,j in pairs))
        if pairs:
            pts=np.array([me.polygons[i].center[:] for i,j in pairs])[:,[0,2,1]]*[1,1,-1]/factor
            print('bounds',pts.min(0).round(2),pts.max(0).round(2))
            print(Counter(tuple(int(np.round(r/20)*20) for r in pt) for pt in pts).most_common(20))
        nearest=min([a.find_nearest(v.co)[3] for v in item.data.vertices]+[b.find_nearest(v.co)[3] for v in me.vertices])
        print('min dist mm',nearest*1000)
    result,az,el=investigate(False)
    np.save(base/'qa/gap.npy',result['gap'])
    bpy.context.preferences.filepaths.save_version=0
    sc.name='Ice Queen · 03'
    for s in bpy.data.screens:
        for area in s.areas:
            if area.type=='VIEW_3D':
                rg=area.spaces.active.region_3d
                rg.view_distance=1.60
                rg.view_location=Vector((0,.10,1.259))
                rg.view_rotation=Quaternion((0,0,1),math.radians(90))@Quaternion((1,0,0),math.radians(90))
    assert bpy.ops.wm.save_as_mainfile(filepath=str(base/'Ice Queen v3.blend'),compress=True)=={'FINISHED'}
if __name__=='__main__':build()
