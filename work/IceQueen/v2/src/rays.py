from pathlib import Path
import bpy,math,numpy as np
from mathutils.bvhtree import BVHTree as T
from mathutils import Vector
from math import cos,sin
root=Path(__file__).resolve().parents[1]
def mesh(p):
    m=bpy.data.objects[p].data
    v=np.array([u.co for u in m.vertices])[:,[0,2,1]]*[1,1,-1]*1255/1.7
    f=np.array([u.vertices[:] for u in m.polygons])
    k=np.load(root.parent/'qa/polished'/f'{p}.npy')
    return v,f,k
def tree(p,parts=None):
    v,q,k=mesh(p)
    if parts!=None:q=q[np.isin(k[q[:,0]],parts)]
    return T.FromPolygons(v.tolist(),q.tolist())
if __name__=='__main__':
    head=tree('Head')
    scalp=tree('Head',[0])
    hair=tree('Hair',[1,8,10])
    print('lower jaw')
    for r in [19,24,28,31,34,37,40,43]:
        print(r,end=' ')
        for ang in range(0,181,15):
            a=math.radians(ang)
            pos=head.ray_cast((sin(a)*r,1020,6+cos(a)*r/.96),(0,1,0))[0]
            print('%4d'%round(pos.y) if pos else '  - ',end=' ')
        print()
    az=np.arange(-180,180.1,.5)
    up=np.arange(1056,1221.1,.5)
    v=np.c_[np.sin(np.radians(az)),np.zeros(len(az)),np.cos(np.radians(az))]
    rows=[]
    for z in up:
        row=[]
        for e in v:
            src=Vector((0,z,8))
            direction=Vector(e)
            vals=[]
            for t in (head,scalp):
                pt=t.ray_cast(src+direction*160,-direction)[0]
                vals.append((pt-src).dot(direction) if pt else np.nan)
            x,l=vals
            pt=hair.ray_cast(src,direction)[0]
            vals.append((pt-src).dot(direction) if pt else np.nan)
            row.append(vals)
        rows.append(row)
    g=np.array(rows)
    print('head x hair gap')
    print('      ',' '.join('%4d'%ang for ang in range(0,181,10)))
    for z in range(1080,1221,5):
        print(z,'  ',' '.join('%4d'%round(s) if np.isfinite(s) else '   -' for s in (g[2*(z-1056),360::20,2]-g[2*(z-1056),360::20,0])))
    np.savez(root/'qa/rad.npz',z=up,az=az,g=g)
