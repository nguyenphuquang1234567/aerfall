from pathlib import Path
import bpy,sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from capture import *
from analyze import ptype
import time
key=arg[0]
start=int(arg[1]) if len(arg)>1 else 1
count=int(arg[2]) if len(arg)>2 else 241
names=[b.name for b in R.data.bones]
D=bpy.data.objects.get('IQ · Deform',R)
steps=range(1,start+count)
mats=[]
seam=[np.load(P.parent/('v2/qa/'+k+'_seam.npy')) for k in ['Body','Head']]
weld=np.arange(len(V));weld[seam[1]+offset[2]]=seam[0]
out=np.lib.format.open_memmap(P/'cache'/(key+'.npy'),mode='w+',dtype='f',shape=(count,len(V),3))
report={'frames':count,'frame_start':start,'cross':{},'frames_with_cross':[],'max_neck_gap_mm':0.,'max_other':{},'max_internal':{}}
obs=[bpy.data.objects[k] for k in objects]
feet=[];hits={};rawbase=None
for f in steps:
 sc.frame_set(f)
 if f<start:continue
 j=f-start
 dg=bpy.context.evaluated_depsgraph_get()
 if R.animation_data and R.animation_data.drivers:assert all(fc.driver.is_valid for fc in R.animation_data.drivers)
 if D.animation_data and D.animation_data.drivers:assert all(fc.driver.is_valid for fc in D.animation_data.drivers)
 de=D.evaluated_get(dg)
 feet.append([list(de.pose.bones['mixamorig:'+side+'Foot'].head) for side in ['Left','Right']])
 mats.append([np.array(de.pose.bones[k].matrix) for k in names])
 triangles=[]
 for i,o in enumerate(obs):
  ob=o.evaluated_get(dg);m=ob.data
  assert len(m.polygons)==15000 and np.allclose(ob.matrix_world,np.eye(4))
  m.vertices.foreach_get('co',out[j,offset[i]:offset[i+1]].ravel())
  m.calc_loop_triangles()
  tq=np.empty((len(m.loop_triangles),3),'i')
  m.loop_triangles.foreach_get('vertices',tq.ravel())
  triangles.append(tq+offset[i])
 v=out[j];assert np.isfinite(v).all()
 gap=float(np.linalg.norm(v[seam[0]]-v[seam[1]+offset[2]],axis=1).max()*1000)
 report['max_neck_gap_mm']=max(gap,report['max_neck_gap_mm'])
 if 'quick' in arg and j%10:continue
 tq=np.vstack(triangles)
 obj=BVHTree.FromPolygons(v.tolist(),tq.tolist(),all_triangles=True)
 x=np.asarray(obj.overlap(obj),dtype='i');x=x[x[:,0]<x[:,1]]
 ids=weld[tq[x]]
 x=x[~np.any(ids[:,0,:,None]==ids[:,1,None,:],axis=(1,2))]
 hits[str(j)]=x.astype('i')
 a,b,c=vid[tq].T
 tid[:]=np.where(b==c,b,a)
 counts=Counter()
 for i,k in x[tid[x[:,0]]!=tid[x[:,1]]]:
  region=ptype(i,k)
  if region:counts[region]+=1;report['cross'].setdefault(region,{})[j+1]=counts[region]
 if counts:report['frames_with_cross'].append(j+1)
 if j==0:
  rawbase=set((i//2,k//2) for i,k in x)
  report['first_frame_nonadjacent_contacts']=len(x)
 diff=np.array([(i,k) for i,k in x if (i//2,k//2) not in rawbase and not ptype(i,k)],dtype='i').reshape(-1,2)
 for (l,r),num in Counter(map(pk,diff)).items():
  row=report['max_internal' if l==r else 'max_other']
  row[l+'-'+r]=max(num,row.get(l+'-'+r,0))
 if j%30==0 or counts:print('surface',j+1,counts,flush=True)
np.savez(P/'cache'/(key+'-hits.npz'),**hits)
np.savez(P/'cache'/(key+'-rig.npz'),mats=np.array(mats,dtype='f'),names=names)
report['max_ankle_drift_mm']=float(1000*np.linalg.norm(np.array(feet)-feet[0],axis=2).max())
report['max_loop_error_mm']=float(np.linalg.norm(out[0]-out[-1],axis=1).max()*1000)
report['max_boundary_speed_delta_mm_per_frame']=float(np.linalg.norm((out[1]-out[0])-(out[-1]-out[-2]),axis=1).max()*1000)
(P/'qa'/(key+'.json')).write_text(json.dumps(report,indent=2))
print('Result',key,len(report['frames_with_cross']), 'loop error mm',report['max_loop_error_mm'], 'feet',report['max_ankle_drift_mm'])
