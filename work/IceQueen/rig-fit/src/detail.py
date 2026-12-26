from core import *
from collections import Counter
def audit(tag,f):
 t=np.load(P/'cache'/(tag+'-hits.npz'))
 old=set(map(tuple,t['0']))
 v=np.load(P/'cache'/(tag+'.npy'),mmap_mode='r')[f]
 ch=np.array([p for p in t[str(f)] if tuple(p) not in old])
 if not len(ch):return
 for k in ['skirt','Hair','sleeveR','legL','padR']:
  b=labels.index(k)
  sub=ch[(tid[ch]==b).all(1)]
  if len(sub)==0:continue
  p=V[tri[sub]].mean(axis=2)/s
  p[:,:,2]=1282-p[:,:,2]
  r=np.linalg.norm(p[:,0]-p[:,1],axis=1)
  ids=np.argsort(-r)
  print(k,len(r),np.round(np.percentile(r,[25,50,95,100])).astype(int),p[ids[0]].round().astype(int).tolist())
if __name__=='__main__':
 audit(sys.argv[1],int(sys.argv[2]))
