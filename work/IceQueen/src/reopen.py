import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from verify import *
def final():
    objects={p:bpy.data.objects[p] for p in ['Body','Hair','Head']}
    assert len([o for o in sc.objects if o.type=='MESH'])==3
    report=verify(objects,uv=False)
    report['checks']={'eps_mm':.2,'contact_tolerance_mm':1,'uv_evaluated':False}
    report['parts']={}
    trees={}
    lo=np.full(3,1e6);hi=-lo
    for p,o in objects.items():
        me=o.data
        ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
        polys=Counter(len(f.vertices) for f in ev.data.polygons)
        assert polys==Counter({4:15000}),polys
        assert o.scale[:]==(1.,1.,1.) and not o.modifiers
        images=sum(1 for m in me.materials if m.node_tree for t in m.node_tree.nodes if t.type=='TEX_IMAGE')
        assert not images
        v=np.array([o.matrix_world@a.co for a in me.vertices])
        lo=np.minimum(lo,v.min(0));hi=np.maximum(hi,v.max(0))
        trees[p]=bvh(o)
        report['parts'][p]={'task':o['Meshy task'],'quad_faces':polys[4],'triangle_faces':polys[3],'image_textures':images,'dimensions_m':list(o.dimensions),'verts':len(v),'uv_maps':len(me.uv_layers)}
        from export_parts import write
        write(o)
        assert not me.validate(verbose=True)
    report['dimensions_m']=(hi-lo).tolist()
    report['overlaps']={}
    for a,b in itertools.combinations(objects,2):
        pairs=trees[a].overlap(trees[b])
        dst=min([trees[a].find_nearest(v.co)[3] for v in objects[b].data.vertices]+[trees[b].find_nearest(v.co)[3] for v in objects[a].data.vertices])
        report['overlaps'][f'{a} {b}']={'intersecting_face_pairs':len(pairs),'nearest_vertex_mm':1000*dst}
        if pairs:
            z=np.array([objects[b].data.polygons[j].center.z for i,j in pairs])
            report['overlaps'][f'{a} {b}']['height_range_m']=[float(z.min()),float(z.max())]
    print('bounds',hi-lo,'contacts',report['overlaps'])
    print('per part',report['parts'])
    (root/'qa/validation.json').write_text(json.dumps(report,indent=2))
    selfx(objects,'polished')
if __name__=='__main__':final()
