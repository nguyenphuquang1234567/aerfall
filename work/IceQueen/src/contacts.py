import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from test import *
def inspect_contacts(oo,stage):
    a,b=oo['Hair'],oo['Head'];ta,tb=bvh(a),bvh(b)
    hits=ta.overlap(tb)
    labels={s:np.load(root/'qa'/stage/(s+'.npy')) for s in ['Head','Hair']}
    print('parts',Counter((int(labels['Hair'][a.data.polygons[i].vertices[0]]),int(labels['Head'][b.data.polygons[j].vertices[0]])) for i,j in hits))
    for o,other,K in [(a,tb,0),(b,ta,1)]:
        pts=np.array([o.data.polygons[pair[K]].center[:] for pair in hits])
        print(o.name,'all',len(pts))
        if len(pts):
            for z in range(1050,1260,25):
                t=pts[(pts[:,2]>=z)&(pts[:,2]<z+25)]
                if len(t):print(z,'n',len(t),'x,y extent',np.round(np.abs(t[:,0]).min(),2),np.round(np.abs(t[:,0]).max(),2),np.round(t[:,1].min(),2),np.round(t[:,1].max(),2))
    # Infer nearest side of the surface for inside points.
    pts=[]
    for i,v in enumerate(a.data.vertices):
        if v.co.z<1058:continue
        nearest,n,j,d=tb.find_nearest(v.co)
        if (v.co-nearest).dot(n)<0:pts.append((*v.co,d))
    pts=np.array(pts);print('possible inside points',len(pts))
    if len(pts):print('deep',pts[pts[:,3].argsort()[-12:]].round(1))
if __name__=='__main__':
    stage=sys.argv[-1] if '--' in sys.argv else 'seated'
    inspect_contacts(readstage(stage),stage)
