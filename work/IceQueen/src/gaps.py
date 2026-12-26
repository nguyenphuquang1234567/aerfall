import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from test import *
stage = sys.argv[-1] if "--" in sys.argv else "temp"
def gaps(oo):
    for p,o in oo.items():
        labels=np.load(root/'qa'/stage/f'{p}.npy')
        v=[ve.co for ve in o.data.vertices]; f=[list(fa.vertices) for fa in o.data.polygons]
        labelsF=labels[[face[0] for face in f]]
        tree=bvh(o)
        print(p)
        for i,n in Counter(labels).most_common():
            if i==labelsF[0] and n>3000: continue
            sub=BVHTree.FromPolygons(v,[face for face,lab in zip(f,labelsF) if lab==i])
            cnt=Counter(labelsF[j] for k,j in sub.overlap(tree) if labelsF[j]!=i)
            if not cnt:
                other=[k for k,l in enumerate(labelsF) if l!=i]
                tree2=BVHTree.FromPolygons(v,[f[k] for k in other])
                dd,j,a,b,t=min([(dd,j,v[j],q,labelsF[other[k]]) for j in np.where(labels==i)[0] for q,_,k,dd in [tree2.find_nearest(v[j])]])
                print('%3d %5d dist %6.2f to %2d'%(i,n,dd,t),np.round(a,1),np.round(b,1))
if __name__=='__main__':gaps(readstage(stage))
def groups(oo):
    for p,o in oo.items():
        labels=np.load(root/'qa'/stage/f'{p}.npy')
        v=[ve.co for ve in o.data.vertices]; f=[list(fa.vertices) for fa in o.data.polygons]
        labs=labels[[face[0] for face in f]]
        tree=bvh(o); conn={l:{l} for l in labels.tolist()}
        for i,j in tree.overlap(tree):
            if labs[i]==labs[j]:continue
            x,y=conn[labs[i]],conn[labs[j]]
            if x is y:continue
            x.update(y)
            for k in y:conn[k]=x
        big=conn[Counter(labels.tolist()).most_common(1)[0][0]]
        pieces=set(tuple(sorted(t)) for t in conn.values() if t!=big)
        print(p,'disconnected',pieces)
        for ks in pieces:
            if len(ks)<2:continue
            ids=[k for k,l in enumerate(labs) if l in big]
            main=BVHTree.FromPolygons(v,[f[k] for k in ids])
            dd,j,a,b,t=min([(dd,j,v[j],q,labs[ids[k]]) for j in np.where(np.isin(labels,ks))[0] for q,_,k,dd in [main.find_nearest(v[j])]])
            print(str(ks)+' dist %6.2f to %2d'%(dd,t),np.round(a,1),np.round(b,1))
if __name__=='__main__':groups(readstage(stage))
