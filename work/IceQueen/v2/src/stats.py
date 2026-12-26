import pathlib,sys
base=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base.parent/'src'))
from test import *
def stats():
    h=bpy.data.objects['Head']
    m=bpy.data.objects['Hair']
    H,M=bvh(h),bvh(m)
    label=np.load(base/'qa/geo/Hair.npy')
    hl=np.load(base/'qa/geo/Head.npy')
    hp=lambda o:np.array([v.co for v in o.data.vertices])[:,[0,2,1]]*[1,1,-1]*1255/1.7
    v=hp(m);u=hp(h)
    cross=H.overlap(M)
    for k,p in [(hl,[i for i,j in cross]),(label,[j for i,j in cross])]:
        if not p:continue
        ob=h if k is hl else m
        co=u if k is hl else v
        idx=np.array([ob.data.polygons[f].vertices[:] for f in p])
        print(ob.name,'crosses',len(p))
        for key in np.unique(k[idx[:,0]]):
            ids=idx[k[idx[:,0]]==key]; w=co[ids]
            print(key,'n',len(ids),'min',np.round(w.min((0,1)),2),'max',np.round(w.max((0,1)),2))
    for grp in [8,10,16,17,18,19]:
        mask=np.where((v[:,1]<1185)&(label==grp))[0]
        if not len(mask):continue
        r=np.array([H.find_nearest(m.data.vertices[k].co)[3]*1000 for k in mask])
        print(grp,'distance mm',np.round(np.percentile(r,[0,25,50,95]),2))
    faces=[set(f.vertices) for f in m.data.polygons]
    keys=np.array([label[f.vertices[0]] for f in m.data.polygons])
    cnt=Counter(tuple(sorted((int(keys[i]),int(keys[j])))) for i,j in M.overlap(M) if i<j and faces[i].isdisjoint(faces[j]))
    print('internal',cnt.most_common(28))
stats()
