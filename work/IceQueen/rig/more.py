import numpy as np
from scipy.sparse import csr_matrix,csgraph
def split(name):
 m=np.load('../v2-color/cache/'+name+'.npz')
 x,z,d=m['v'].T;h=1282-z;a=abs(x);l=m['l'];q=m['q']
 A=csr_matrix((np.ones(q.size),(q.ravel(),np.roll(q,1,1).ravel())),shape=(len(x),len(x)))
 def parts(b):
  i=np.flatnonzero(b);k,c=csgraph.connected_components(A[i][:,i],directed=False)
  return [i[c==j] for j in np.argsort(-np.bincount(c))]
 def info(i):
  print(len(i),np.round([a[i].min(),a[i].max(),h[i].min(),h[i].max(),d[i].min(),d[i].max()]).astype(int))
 if name=='Body':
  for mask in [(x>155)&(l==0),(x>526)&(l==0),(x>0)&(h>368)&(l==0),(x>0)&(l==10)]:
   print('---')
   for i in parts(mask)[:8]:info(i)
 else:
  for i in parts((h>206)&(x>0)&(l==1))[:8]: info(i)
split('Body');split('Hair')
