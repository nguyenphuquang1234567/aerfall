from core import *
from collections import Counter
def info(n,g):
 x,z,d=np.load(src/(n+'.npz'))['v'][g].T
 return np.array([x,1282-z,d]).T
def describe(tag,frames,pairs):
 hits=np.load(P/'cache'/(tag+'-hits.npz'))
 out=np.load(P/'cache'/(tag+'.npy'),mmap_mode='r')
 for frame in frames:
  h=hits[str(frame)]
  for k in pairs:
   sel=np.array([pk(t)==tuple(sorted(k.split('/'))) for t in h])
   if not sel.any():continue
   i,j=h[sel].T
   n1,n2=k.split('/')
   one=tid[i]==labels.index(n1)
   i,j=np.where(one,i,j),np.where(one,j,i)
   v=out[frame,tri[i].ravel()].reshape(-1,3)/s
   print(frame,k,len(i),'live',np.c_[v.min(0),v.max(0)].round().astype(int).ravel().tolist())
   for a in [i,j]:
    r=np.unique(tri[a])
    o=np.searchsorted(offset,r[0],side='right')-1
    r-=offset[o];m=objects[o]
    p=info(m,r)
    print(' ',np.c_[p.min(0),p.max(0)].round().astype(int).ravel().tolist(),Counter(data[m][2][r].tolist()).most_common(5))
if __name__=='__main__':
 describe('old',[0,30,60,90],['legL/skirt','Hair/padL','Hair/sleeveL','Hair/chest','Hair/skirt','sleeveR/skirt','sleeveR/belts','bag/skirt','garterL/skirt'])
