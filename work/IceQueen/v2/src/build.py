import sys,pathlib
base=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base.parent/'src'))
from deliver import *
from collections import Counter
def coords(name):
    pre=base/'qa/geo'
    lines=(pre/(name+'.obj')).read_text().splitlines()
    v=np.array([l.split()[1:4] for l in lines if l.startswith('v ')],float)
    v=v[:,[0,2,1]]*[1,-1,1]*factor
    faces=[tuple(int(i)-1 for i in l.split()[1:]) for l in lines if l.startswith('f ')]
    return v,faces,np.load(pre/(name+'.npy'))
def build():
    objs={p:bpy.data.objects[p] for p in ['Head','Body','Hair']}
    idx={}
    for p,obj in objs.items():
        if p=='Hair' and not (base/'qa/geo/Hair.obj').exists():continue
        old=obj.data
        v,f,L=coords(p)
        obj.vertex_groups.clear()
        me=bpy.data.meshes.new('temp')
        me.from_pydata(v.tolist(),[],f)
        me.update()
        assert not me.validate(verbose=True)
        obj.data=me
        me.materials.append(old.materials[0])
        bpy.data.meshes.remove(old)
        me.name=p
        me.polygons.foreach_set('use_smooth',np.full(len(f),True,dtype=np.bool_))
        data_groups(obj,L,groups[p])
        if p in ('Head','Body'):
            idx[p]=np.load(base/'qa'/f'{p}_seam.npy')
            obj.vertex_groups.new(name='Neck seam').add(idx[p].tolist(),1.,'REPLACE')
            obj.color=(.81,.771,.74,1.)
        if p=='Hair' and (L>15).any():
            obj.vertex_groups.new(name='Hairline').add(np.where(L>15)[0].tolist(),1.,'REPLACE')
        if p=="Hair":separate(obj,L)
        normals(obj,p)
        assert len(f)==15000
    # Use a common shading normal on either side of every coincident point.
    bpy.context.view_layer.update()
    newN=np.zeros((48,3))
    for p in idx:
        me=objs[p].data
        pick={k:i for i,k in enumerate(idx[p])}
        for poly in me.polygons:
            for j,k in enumerate(poly.vertices):
                if k not in pick:continue
                a,b,c=[me.vertices[poly.vertices[t%4]].co for t in [j-1,j,j+1]]
                newN[pick[k]]+=np.array(poly.normal)*(a-b).angle(c-b)
    newN/=np.linalg.norm(newN,axis=1)[:,None]
    sys.path.insert(0,str(base/'src'))
    from blend_normals import skin_normals
    common=skin_normals(objs,idx,newN)
    for p in idx:
        me=objs[p].data
        ns=np.array([tuple(common.get((p,loop.vertex_index),n.vector)) for n,loop in zip(me.corner_normals,me.loops)])
        me.normals_split_custom_set(ns.tolist())
        me.update()
    bpy.context.preferences.filepaths.save_version=0
    sc.name='Ice Queen · 02'
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                sp=area.spaces.active
                sp.region_3d.view_distance=1.21
                sp.region_3d.view_location=Vector((0,-.043,1.354))
                sp.region_3d.view_rotation=Quaternion((0,0,1),-.27)@Quaternion((1,0,0),math.radians(97))
    bpy.context.view_layer.update()
    for a,b in itertools.combinations(objs,2):
        m,n=objs[a],objs[b]
        pairs=bvh(m).overlap(bvh(n)); print(a,b,len(pairs))
        if 'Hair' not in (a,b):
            t=[(i,j) for i,j in pairs if not {m.data.vertices[k].co[: ] for k in m.data.polygons[i].vertices}.intersection({n.data.vertices[k].co[:] for k in n.data.polygons[j].vertices})]
            print('non-shared',len(t))
        elif pairs:
            for i,j in pairs[:4]:print('hit',a,i,b,j,np.round(np.array(n.data.polygons[j].center)[[0,2,1]]*[1,1,-1]/factor,1))
    assert bpy.ops.wm.save_as_mainfile(filepath=str(base/'Ice Queen v2.blend'),compress=True)=={'FINISHED'}
if __name__=='__main__':build()
