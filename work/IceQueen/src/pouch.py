"""Split the long edge of the isolated buckle detail instead of a reverse duplicate."""
import numpy as np
from pathlib import Path
def repair():
    polish=Path(__file__).resolve().parents[1]/'qa'/'polished'
    mesh=polish/'Body.obj'
    label=polish/'Body.npy'
    lines=mesh.read_text().splitlines()
    v=np.array([list(map(float,l.split()[1:])) for l in lines if l.startswith('v ')])
    f=np.array([list(map(int,l.split()[1:])) for l in lines if l.startswith('f ')])-1
    labels=np.load(label)
    assert len(f)==15000 and len(labels)==len(v)
    _,rev,c=np.unique(np.sort(f,axis=1),axis=0,return_inverse=True,return_counts=True)
    if c.max()==1:return
    i,j=np.where(c[rev]==2)[0]
    assert all(labels[f[i]]==51) and set(f[i])==set(f[j])
    assert np.isin(f,f[i]).sum()==8
    a,b,d,e=f[j]
    assert np.linalg.norm(v[a]-v[b])>np.linalg.norm(v[b]-v[d])*2
    t,u=len(v),len(v)+1
    v=np.vstack((v,(v[a]+v[b])/2,(v[d]+v[e])/2))
    f[i]=a,t,u,e
    f[j]=t,b,d,u
    labels=np.append(labels,np.array([51,51],dtype=labels.dtype))
    mesh.write_text(''.join('v %.8f %.8f %.8f\n'%tuple(a) for a in v)+''.join('f %d %d %d %d\n'%tuple(face) for face in f+1))
    np.save(label,labels)
if __name__=='__main__':repair()
