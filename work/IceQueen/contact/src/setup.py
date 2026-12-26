from pathlib import Path
import sys,bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from capture import *
from mathutils import Vector,Quaternion
from math import radians,cos,sin,pi
from core import X as xx
ob=bpy.data.objects['Body'];D=bpy.data.objects['IQ · Deform']
M='mixamorig:'
def export(f):
 sc.frame_set(f)
 v=get(ob)
 np.save(P/'cache'/f'{tag}{f}.npy',v)
def clean(it=3):
 v=np.empty(B.shape,'f');ob.data.vertices.foreach_get('co',v.ravel())
 e=np.array([e.vertices[:] for e in ob.data.edges])
 e=np.vstack([e,e[:,::-1]])
 count=np.bincount(e[:,0])
 for n in range(it):
  av=np.column_stack([np.bincount(e[:,0],weights=v[e[:,1],j])/count for j in range(3)])
  w=np.maximum(np.clip((a-389)/23,0,1)*np.clip((442-a)/20,0,1)*np.clip((360-h)/24,0,1),np.clip((a-439)/20,0,1)*np.clip((501-a)/20,0,1))
  v+=((av-v)*w[:,None]*.60).astype('f')
 ob.data.vertices.foreach_set('co',v.ravel());ob.data.update()
def probe(v):
 for k in [1,-1]:
  for x in [240,285,325,370,410,440,465,492,515,546,565]:
   w=v[(abs(xx*k-x)<11)&(h<348)]
   print(k,x, np.rint(w.mean(0)*1e3).astype(int).tolist(),np.rint(w.min(0)*1e3).astype(int).tolist())
 for z in range(710,1160,50):
  w=v[(reg=='skirt')&(abs(v[:,2]*1000-z)<25)]*1000
  if len(w):print('skirt',z,[(y,round(np.max(np.r_[0,w[abs(w[:,1]-y)<28,0]])),round(np.min(np.r_[0,w[abs(w[:,1]-y)<28,0]]))) for y in [-180,-130,-80,-30,20,70]])
if __name__=='__main__':
 sc.frame_set(1)
 probe(get(ob))
 for m in [m for o in sc.objects for m in o.modifiers if m.type=='CLOTH']:
  print(m.name,[(t.identifier) for t in m.collision_settings.bl_rna.properties])
