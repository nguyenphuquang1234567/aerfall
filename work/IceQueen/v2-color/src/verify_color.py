from pathlib import Path
import sys,json,hashlib,numpy as np,bpy
P=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(Path.home()/'.codex/skills/blender-asset-qa/scripts'))
import qa_check
old=json.loads((P/'qa/original.json').read_text())
src=(P.parent/'v2'/'Ice Queen v2.blend')
assert hashlib.sha256(src.read_bytes()).hexdigest()==old['source_sha256']
assert Path(bpy.data.filepath)==P/'Ice Queen v2 Color.blend'
names=['Head','Body','Hair']
oo={k:bpy.data.objects[k] for k in names}
assert {o.name for o in bpy.context.scene.objects if o.type=='MESH'}==set(names)
bpy.context.view_layer.update()
qa=qa_check.run(objects=names,eps=.0002,tol=.001,uv=True)
s=1.7/1255
qa['source_sha256']=old['source_sha256']
qa['settings']={'eps_mm':.2,'tol_mm':1.,'uv':True,'profile':'game'}
for name,o in oo.items():
 m=o.data
 ref=np.load(P/'cache'/(name+'.npz'))
 v=np.array([o.matrix_world@u.co for u in m.vertices])[:,[0,2,1]]*[1,1,-1]
 q=np.array([f.vertices[:] for f in m.polygons],np.int32)
 assert q.shape==(15000,4) and np.array_equal(ref['q'],q)
 assert not len(o.modifiers)
 digest=hashlib.sha256(v.astype('f').tobytes()+q.tobytes()).hexdigest()
 if name!='Head':assert old[name]['geometry']==digest
 else:
    oldfile=np.load(P/'cache/old/Head.npz')
    scl=np.load(P/'cache/sculpt.npz')
    moved=np.flatnonzero(np.any(oldfile['v']!=ref['v'],axis=1))
    changed=np.flatnonzero(np.any(oldfile['q']!=q,axis=1))
    assert np.array_equal(moved,np.sort(scl['changed'])) and np.array_equal(changed,scl['patch'])
    assert np.all(ref['l'][moved]==0)
    qa['nose']={'moved':int(len(moved)),'replaced_quads':int(len(changed)),'max_displacement_mm':float(1000*s*np.linalg.norm(oldfile['v'][moved]-ref['v'][moved],axis=1).max()),'other_positions_identical':True}
    import mathutils.bvhtree
    tree=mathutils.bvhtree.BVHTree.FromPolygons([pt.co[:] for pt in m.vertices],[poly.vertices[:] for poly in m.polygons])
    touch=set(scl['affected'])
    hits=[(i,j) for i,j in tree.overlap(tree) if i<j and (i in touch or j in touch) and set(q[i]).isdisjoint(q[j])]
    print('nose self intersections',len(hits))
    qa['nose']['self_intersections']=len(hits)
    assert not hits
 n=np.array([u.vector[:] for u in m.corner_normals])[:,[0,2,1]]*[1,1,-1]
 assert np.array_equal(n,ref['n'])
 assert old[name]['groups']==[g.name for g in o.vertex_groups]
 assert np.array_equal(ref['t'],np.array([t.loops[:] for t in m.loop_triangles]))
 assert len(m.uv_layers)==1
 uv=np.empty((len(m.loops),2),'f')
 m.uv_layers.active.data.foreach_get('uv',uv.ravel())
 assert np.array_equal(uv,np.load(P/'cache'/(name+'-uv.npz'))['uv'])
 tri=uv[ref['t']].astype('d');a,b,c=tri.transpose(1,0,2)
 area=((b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]))/2
 assert area.min()>0 and 0<uv.min()<uv.max()<1
 assert len(m.materials)==1
 img=m.materials[0].node_tree.nodes.active.image
 assert img.packed_file and img.filepath.startswith('//textures/') and list(img.size)==[4096,4096]
 assert img.colorspace_settings.name=='sRGB'
 assert img.packed_file.data==(P/'textures'/('IceQueen_'+name+'.png')).read_bytes()
 qa['objects'][name].update({'quads':len(q),'geometry_sha256':digest,'same_normals_as_unpainted_repair':True,'uv_area':float(area.sum()),'uv_min_triangle_texels':float(area.min()*4096**2),'packed_png_sha256':hashlib.sha256(img.packed_file.data).hexdigest()})
pos=[]
for name in ('Head','Body'):
 me=oo[name].data
 idx=np.load(P.parent/'v2/qa'/(name+'_seam.npy'))
 pos.append(np.array([me.vertices[i].co[:] for i in idx]))
gap=np.linalg.norm(pos[0]-pos[1],axis=1)*1000
assert gap.max()==0 and len(gap)==48
qa['neck']={'pairs':48,'max_gap_mm':float(gap.max())}
print(json.dumps(qa,indent=2))
(P/'qa/validation.json').write_text(json.dumps(qa,indent=2))
