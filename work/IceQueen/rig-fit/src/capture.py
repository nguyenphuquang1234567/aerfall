import bpy,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from core import *
from mathutils.bvhtree import BVHTree
from collections import Counter,defaultdict
sc=bpy.context.scene
R=bpy.data.objects['IceQueen_Rig']
arg=sys.argv[sys.argv.index('--')+1:]
tag=arg[0]
def get(o):
 m=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
 v=np.empty((len(m.vertices),3),'f')
 m.vertices.foreach_get('co',v.ravel())
 return v
def capture(tag,frames):
 out=np.lib.format.open_memmap(P/'cache'/(tag+'.npy'),mode='w+',dtype='f',shape=(len(frames),len(V),3))
 mats=[]
 for i,f in enumerate(frames):
  sc.frame_set(f)
  out[i]=np.vstack([get(bpy.data.objects[k]) for k in objects])
  mats.append([np.array(b.matrix) for b in R.pose.bones])
 np.savez(P/'cache'/(tag+'-rig.npz'),mats=np.array(mats,dtype='f'),names=[b.name for b in R.pose.bones])
 print(tag,'frames',len(out),'rest delta',abs(out[0]-V).max(),flush=True)
 return out
if __name__=='__main__':capture(tag,range(1,122))
