import bpy,json,os,sys
import numpy as np
from pathlib import Path
base=Path(__file__).resolve().parents[1]
def cross(o):
    mesh=bpy.data.objects[o].data
    v=np.asarray([p.co[:] for p in mesh.vertices])[:,[0,2,1]]*[1,1,-1]*1255/1.70
    triangles=np.array([tri.vertices[:] for tri in mesh.loop_triangles])
    t=v[triangles]
    def section(j,a):
        which=(t[:,:,j]<a)
        use=t[which.any(1)&~which.all(1)]
        nxt=np.roll(use,1,axis=1)
        ii=(use[:,:,j]<a)!=(nxt[:,:,j]<a)
        p,q=use[ii],nxt[ii]
        r=p+(q-p)*((a-p[:,j])/(q[:,j]-p[:,j]))[:,None]
        return r.reshape(-1,2,3)
    d={'segments':section(0,0.)[:,:,1:].round(5).tolist()}
    if o=='Hair':
        depths={}
        for h in [175,205,220,250,280,295,310,355,385,415,445,475,500,525,550,575,600,620,640]:
            val=section(1,1282-h)[:,:,2]
            depths[h]=float(-val.min()*1700/1255)
        d.update(back=depths,heights_m=[float(v[:,1].min()*1.7/1255),float(v[:,1].max()*1.7/1255)])
    return d
R={name:cross(name) for name in ('Head','Hair','Body')}
key='v3' if bpy.data.filepath.endswith('v3.blend') else 'v2'
(base/'qa'/(key+'-section.json')).write_text(json.dumps(R))
print(key,R['Hair']['heights_m'])
