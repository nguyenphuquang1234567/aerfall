import sys,pathlib
base=pathlib.Path(__file__).resolve().parents[1]
sys.path.append(str(base.parent/'src'))
sys.path.insert(0,str(base/'src'))
from verify import *
def load_file(p):
    ob=bpy.data.objects[p]
    m=ob.data
    v=np.array([o.co[:] for o in m.vertices])
    f=np.array([a.vertices[:] for a in m.polygons])
    assert f.shape==(15000,4)
    assert len(set(map(tuple,np.sort(f,axis=1))))==15000
    assert len(m.uv_layers)==0 and not any(t.type.startswith('TEX_') for ma in m.materials for t in ma.node_tree.nodes)
    assert not m.validate(verbose=True) and not len(ob.modifiers)
    assert np.allclose(np.array(ob.matrix_world),np.eye(4))
    return v,f
def normals_at(m,idx):
    i={k:a for a,k in enumerate(idx)}
    ns=[[] for k in idx]
    for t,loop in enumerate(m.loops):
        if loop.vertex_index in i:ns[i[loop.vertex_index]].append(list(m.corner_normals[t].vector))
    return ns
def check_seam(meshes):
    seam={p:np.load(base/'qa'/f'{p}_seam.npy') for p in ('Head','Body')}
    x,y=[meshes[p][0][idx] for p,idx in seam.items()]
    offs=np.linalg.norm(x-y,axis=1)
    assert len(x)==48 and offs.max()<1e-7
    edg=[]
    for p,idx in seam.items():
        pos={i:j for j,i in enumerate(idx)}
        edges=Counter((pos[a],pos[b]) for face in meshes[p][1].tolist() for a,b in zip(face,face[1:]+face[:1]) if a in pos and b in pos)
        assert len(edges)==48 and all(v==1 for v in edges.values())
        edg.append(set(edges))
    assert edg[0]=={(v,u) for u,v in edg[1]}
    ns=[normals_at(bpy.data.objects[p].data,idx) for p,idx in seam.items()]
    deviations=[]
    for a,b in zip(*ns):
        u,v=[np.array(n)/np.linalg.norm(n,axis=1)[:,None] for n in (a,b)]
        deviations.append(float(np.degrees(np.arccos(np.clip(u@v.T,-1,1))).max()))
    print('neck',len(x),offs.max(),max(deviations))
    return {'pairs':len(x),'gap_max_mm':float(1000*offs.max()),'oppositely_wound_boundary_edges':len(edg[0]),'normal_deviation_max_degrees':max(deviations)}
def analyze():
    names=['Head','Body','Hair']
    oo={p:bpy.data.objects[p] for p in names}
    assert len([o for o in sc.objects if o.type=='MESH'])==3
    geo={p:load_file(p) for p in names}
    report=verify(oo,uv=False,eps=.0002)
    report['settings']={'uv':False,'eps_mm':.2,'tol_mm':1.}
    report['neck']=check_seam(geo)
    trees={p:bvh(o) for p,o in oo.items()}
    for p in names:
        report['objects'][p].update({'quads':15000,'triangular_faces':0,'uv':0,'textures':0})
        k=np.load(base/'qa'/'geo'/f'{p}.npy')
        labels=k[geo[p][1][:,0]]
        f=[set(ids) for ids in geo[p][1]]
        hits=Counter(int(labels[i]) for i,j in trees[p].overlap(trees[p]) if i<j and labels[i]==labels[j] and f[i].isdisjoint(f[j]))
        report['objects'][p]['same_layer_self_intersections']=dict(hits)
        print('same-layer',p,hits)
    report['intersections']={}
    for a,b in itertools.combinations(names,2):
        t=trees[a].overlap(trees[b])
        V,F=geo[a];U,G=geo[b]
        shared=lambda i,j:bool(set(map(tuple,V[F[i]])).intersection(map(tuple,U[G[j]])))
        n=sum(int(not shared(i,j)) for i,j in t)
        report['intersections'][a+' / '+b]={'non_shared_face_pairs':n,'shared_vertex_contacts':len(t)-n}
        print(a,b,n,'non shared')
    rays=[]
    for z in (1155,1160,1165):
        val=[]
        for p in ('Head','Hair'):
            hit=trees[p].ray_cast((0,-.008*1.70/1.255,z*1.70/1255),(0,-1,0))
            val.append(hit[-1]*1000)
        rays.append(round(val[1]-val[0],4))
    print('middle gap mm',rays)
    report['fringe']=dict(heights_reference_units=[1155,1160,1165],center_clearance_mm=rays)
    if bpy.data.filepath.endswith('v3.blend'):
        (base/'qa/validation.json').write_text(json.dumps(report,indent=2))
if __name__=='__main__':analyze()
