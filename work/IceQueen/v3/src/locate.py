from pathlib import Path
import sys
base=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base.parent/'src'))
from planes import *
o=bpy.data.objects['Hair']
l=np.load(base/'qa/geo/Hair.npy')
v=np.array([u.co for u in o.data.vertices])[:,[0,2,1]]*[1,1,-1]*1255/1.7
for f,g,m,d,dp in patches(o,both=True):
    print(f,g,l[f[0]],l[g[0]],v[list(f)].mean(0),v[list(g)].mean(0),d,dp)
a=bvh(o);t=bvh(bpy.data.objects['Head'])
ff=[set(z.vertices) for z in o.data.polygons]
hits=[i for i,j in a.overlap(a) if i<j and l[o.data.polygons[i].vertices[0]]==1==l[o.data.polygons[j].vertices[0]] and ff[i].isdisjoint(ff[j])]
print('distribution',Counter(int((1282-v[list(ff[i])].mean(0)[1])//50) for i in hits))
print('head dist at hair vertices',sorted([(round(1000*t.find_nearest(p.co)[3],3),v[p.index].round(1).tolist(),int(l[p.index])) for p in o.data.vertices])[:3])
