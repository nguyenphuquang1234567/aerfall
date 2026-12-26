from pathlib import Path
import bpy,numpy as np,json,hashlib
P=Path(__file__).resolve().parents[1]
s=1.7/1255
assert hashlib.sha256(Path(bpy.data.filepath).read_bytes()).hexdigest()==json.loads((P/'qa/original.json').read_text())['source_sha256']
ob=bpy.data.objects['Head'];old=ob.data
assert np.allclose(np.array(ob.matrix_world),np.eye(4))
pts=np.array([pt.co[:] for pt in old.vertices])
groups={g.index:[i.index for i in old.vertices if any(t.group==g.index for t in i.groups)] for g in ob.vertex_groups}
n=np.array([j.vector[:] for j in old.corner_normals])
sharp={tuple(sorted(e.vertices)) for e in old.edges if e.use_edge_sharp}
scl=np.load(P/'cache/sculpt.npz');V=scl['v'];Q=scl['q'];moving=scl['changed']
assert set(moving).issubset(groups[0]) and not set(moving)&set(groups[ob.vertex_groups['Neck seam'].index])
def to_b(p):return p[:,[0,2,1]]*[1,-1,1]
pts[moving]=to_b(V[moving])*s
name=old.name
me=bpy.data.meshes.new('Head • working')
me.from_pydata(pts.tolist(),[],Q.tolist());me.update()
me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool))
for ed in me.edges:
 if tuple(sorted(ed.vertices)) in sharp and not set(ed.vertices).intersection(moving):ed.use_edge_sharp=True
for mat in old.materials:me.materials.append(mat)
group_names=[g.name for g in ob.vertex_groups]
ob.data=me
if not ob.vertex_groups:
 for group_name in group_names:ob.vertex_groups.new(name=group_name)
assert [g.name for g in ob.vertex_groups]==group_names
for idx,vs in groups.items():ob.vertex_groups[idx].add(vs,1.,'REPLACE')
changed=np.isin(Q.ravel(),moving)
n[changed]=to_b(scl['n'][Q.ravel()[changed]])
me.normals_split_custom_set(n.tolist());me.update()
assert not me.validate(verbose=True)
bpy.data.meshes.remove(old)
me.name=name
bpy.context.view_layer.update()
ref=np.load(P/'cache/old/Head.npz')
v=np.array([pt.co[:] for pt in me.vertices])[:,[0,2,1]]*[1,1,-1]/s
n=np.array([a.vector[:] for a in me.corner_normals])[:,[0,2,1]]*[1,1,-1]
q=np.array([f.vertices[:] for f in me.polygons],np.int32)
t=np.array([f.loops[:] for f in me.loop_triangles],np.int32)
assert np.array_equal(Q,q)
assert len(me.polygons)==15000
assert (np.flatnonzero(np.any(ref['q']!=q,axis=1))==scl['patch']).all()
assert np.array_equal(np.flatnonzero(np.any(v!=ref['v'],axis=1)),np.sort(moving))
print('Outside patch',np.max(np.abs(n[~changed]-ref['n'][~changed])),'changed coordinates',len(moving))
print('area',min(me.polygons[k].area for k in scl['affected']))
np.savez(P/'cache/Head.npz',v=v,q=q,t=t,n=n,l=ref['l'])
ob['Nose']='Ice Queen v2 • local quad repair'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(P/'Ice Queen v2 - Nose Fix.blend'),compress=True)
