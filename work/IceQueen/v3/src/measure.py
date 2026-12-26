from pathlib import Path
import sys,math,json
base=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base/'src'))
sys.path.append(str(base.parent/'src'))
from ref import *
from test import *
unit0=1.70/1255
def hairVsHead():
    v,g=reference()
    face,cover=[v[np.unique(g[i][-1])] for i in (8,15)]
    def unique_points(a):return set(tuple(x) for x in np.round(a,5))
    seam=np.array(list(unique_points(face)&unique_points(cover)))
    print('PMX',len(seam),'seam points',seam.min(0),seam.max(0))
    def tree(i):return BVHTree.FromPolygons(v.tolist(),g[i][-1].tolist())
    t=tree(15)
    f=tree(8)
    for d in [-.8,-.5,-.2,0,.2,.4,.6,.8]:
        print('d',d,'face and crown y',[round(pt[1],4) if pt else None for obj in [f,t] for pt,_,_,_ in [obj.ray_cast((0,18,d),(0,-1,0))]])
    print('shared',np.round(seam,3).tolist()[:18])
def get_tree(name):
    m=bpy.data.objects[name].data
    v=np.array([u.co for u in m.vertices])[:,[0,2,1]]*[1,1,-1]/unit0
    q=np.array([p.vertices[:] for p in m.polygons])
    return BVHTree.FromPolygons(v.tolist(),q.tolist())
def investigate(save=True):
    h=get_tree('Head');t=get_tree('Hair')
    orig=np.array([0,1148,8.])
    a=np.arange(-180,180.01,1.)
    e=np.arange(-82,90.01,.5)
    az,el=np.meshgrid(np.radians(a),np.radians(e))
    rays=np.stack([np.sin(az)*np.cos(el),np.sin(el),np.cos(az)*np.cos(el)],axis=2)
    R={}
    for p,b in [('hair',t),('head',h)]:
        vals=np.array([b.ray_cast(orig,dir)[3] or np.nan for dir in rays.reshape(-1,3)])
        R[p]=vals.reshape(el.shape)
    R['gap']=(R['hair']-R['head'])*1000*unit0
    print('mm gap to nearest sheet at elevations from head center')
    print('AZ',*a[180::20].astype(int))
    for i in range(len(e)-1,70,-30):
        print(e[i],np.round(R['gap'][i,180::20],1))
    if save:np.savez(base/'qa/dome_v2.npz',a=a,e=e,rays=rays,orig=orig,**R)
    return R,az,el
if __name__=='__main__':
    hairVsHead()
    investigate()
