"""Wavefront, with the actual Blender shading normals and common object space."""
from pathlib import Path
import bpy, numpy as np, json
from collections import Counter
from mathutils.bvhtree import BVHTree
root=Path(__file__).resolve().parents[1]
def read(ob):
    me=ob.data
    v=np.array([ob.matrix_world@a.co for a in me.vertices])
    ns=np.empty(len(me.loops)*3,dtype=np.float32)
    me.corner_normals.foreach_get('vector',ns)
    ns=ns.reshape(-1,3).astype(float)
    ns=ns@np.array(ob.matrix_world.to_3x3().inverted())
    ns/=np.maximum(np.linalg.norm(ns,axis=1)[:,None],1e-12)
    return v,ns,np.array([list(f.vertices) for f in me.polygons])
parts=['Head','Body','Hair']
def write(ob):
    name=ob.name
    v,n,f=read(ob)
    assert f.shape==(15000,4)
    ns,indices=np.unique(n,axis=0,return_inverse=True)
    corner=indices.reshape(-1,4)
    path=root/'parts'/f'{name}.obj'
    with path.open('w') as file:
        file.write(f'# Ice Queen | {name} | metres | Y up | +Z front | 15000 quads\no {name}\n')
        for x,y,z in v:file.write('v %.9f %.9f %.9f\n'%(x,z,-y))
        for x,y,z in ns:file.write('vn %.9f %.9f %.9f\n'%(x,z,-y))
        file.write('s 1\n')
        for verts,nidx in zip(f+1,corner+1):
            file.write('f '+' '.join(f'{i}//{j}' for i,j in zip(verts,nidx))+'\n')
    return v,n,f
def main():
    initial={p:write(bpy.data.objects[p]) for p in parts}
    bpy.ops.wm.read_factory_settings(use_empty=True)
    report={}
    bvh={}
    for p in parts:
        bpy.ops.wm.obj_import(filepath=str(root/'parts'/f'{p}.obj'))
        ob=bpy.context.active_object
        bpy.context.view_layer.update()
        me=ob.data
        assert ob.name==p
        poly=Counter(len(a.vertices) for a in me.polygons)
        assert poly=={4:15000}
        v,n,f=read(ob)
        v0,n0,f0=initial[p]
        error=np.linalg.norm(v0[f0]-v[f],axis=2)
        angles=np.degrees(np.arccos(np.clip(np.sum(n0*n,axis=1),-1,1)))
        report[p]={'quad_faces':poly[4],'has_custom_normals':me.has_custom_normals,'position_error_max_mm':float(error.max()*1000),'normal_deviation_p99_deg':float(np.quantile(angles,.99)),'normal_deviation_max_deg':float(angles.max()),'uv_layers':len(me.uv_layers),'materials':len(me.materials)}
        print(p,report[p])
        bvh[p]=BVHTree.FromPolygons(v.tolist(),f.tolist())
        assert error.max()<.000002 and me.has_custom_normals and not len(me.uv_layers) and not len(me.materials)
    report['hair_intersections']={p:len(bvh['Hair'].overlap(bvh[p])) for p in ('Body','Head')}
    print(report['hair_intersections'])
    (root/'qa/obj_import.json').write_text(json.dumps(report,indent=2))
if __name__=='__main__':main()
