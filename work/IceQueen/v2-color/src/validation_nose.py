from pathlib import Path
import numpy as np,json
P=Path(__file__).resolve().parents[1]
s=np.load(P/'cache/sculpt.npz')
qa={}
for label,det in [('before','old/'),('after','')]:
 r=np.load(P/('cache/'+det+'Head.npz'));v=r['v'];q=r['q'];t=r['t']
 sel=s['patch']
 pts=v[q.flatten()[t]].reshape(-1,2,3,3)[sel].reshape(-1,3,3)
 n=np.cross(pts[:,1]-pts[:,0],pts[:,2]-pts[:,0])
 n/=np.linalg.norm(n,axis=1)[:,None]
 tip=v[np.unique(q[sel])]
 rows=np.c_[tip[:,0],1282-tip[:,1],tip[:,2]]
 print(label,len(sel),np.count_nonzero(n[:,2]<=0),rows[rows[:,2].argmax()])
 qa[label]={'patch_quads':len(sel),'backfacing_triangles':int((n[:,2]<=0).sum()),'max_depth_mm':float(tip[:,2].max()*1700/1255)}
print('decrease tip (mm)',qa['before']['max_depth_mm']-qa['after']['max_depth_mm'])
assert qa['after']['backfacing_triangles']==0
(P/'qa/nose.json').write_text(json.dumps(qa,indent=2))
