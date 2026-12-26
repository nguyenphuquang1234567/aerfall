from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from core import *
from mathutils.bvhtree import BVHTree
from collections import Counter
from time import time
arg=sys.argv[sys.argv.index('--')+1:]
tag=arg[0]
out=np.load(P/'cache'/(tag+'.npy'),mmap_mode='r')
seam=[np.load(P.parent/('v2/qa/'+k+'_seam.npy')) for k in ['Body','Head']]
idx=tri.copy()
for a1,b1 in zip(*seam):idx[idx==b1+offset[2]]=a1
sets=list(map(set,idx.tolist()))
def collect(v):
 t=BVHTree.FromPolygons(v.tolist(),tri.tolist(),all_triangles=True)
 return np.array([(a,b) for a,b in t.overlap(t) if a<b and sets[a].isdisjoint(sets[b])],int)
frames=list(map(int,arg[1:])) or list(range(len(out)))
old=set()
logs={}
for f in frames:
 st=time();v=out[f]
 hits=collect(v)
 if f==0:old=set(map(tuple,hits))
 logs[str(f)]=hits.astype('i')
 diff=np.array([t for t in hits if tuple(t) not in old or f==0])
 cnt=Counter(map(pk,diff))
 print(f,round(time()-st,3),len(hits),len(diff),' '.join('/'.join(k)+':'+str(n) for k,n in cnt.most_common(24)),flush=True)
np.savez(P/'cache'/(tag+'-hits.npz'),**logs)
