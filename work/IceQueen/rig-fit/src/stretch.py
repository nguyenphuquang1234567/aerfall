from core import *
def run(tag,step=1,pr=True):
 out=np.load(P/'cache'/(tag+'.npy'),mmap_mode='r')
 result={}
 for k in range(2):
  q=data[objects[k]][3]+offset[k]
  edge=np.unique(np.sort(np.stack([q.ravel(),np.roll(q,1,axis=1).ravel()],axis=1),axis=1),axis=0)
  a,b=edge.T
  base=np.maximum(.001,np.linalg.norm(out[0,a]-out[0,b],axis=1))
  r=np.asarray([np.linalg.norm(v[a]-v[b],axis=1)/base for v in out[::step]])
  for key in (['sleeve','skirt','belts','leg','hand','neck'] if k==0 else ['Hair']):
   select=np.array([i for i,j in enumerate(a) if labels[vid[j]].startswith(key)])
   top=r[:,select].max(axis=0);win=select[top.argmax()]
   ids=[a[win],b[win]]
   pos=V[ids]/s
   pos[:,2]=1282-pos[:,2]
   stats=np.percentile(top,[95,99,100]).round(3).tolist()
   result[key]=stats
   if pr:print(tag,key,stats, 'f',int(r[:,win].argmax()*step),'xyh',pos.round().astype(int).tolist())
 return result
if __name__=='__main__':
 for t in sys.argv[1:]:run(t,4)
