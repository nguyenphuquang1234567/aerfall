from pathlib import Path
import sys,bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from core import *
sys.path.insert(0,str(P.parent/'v2-color/src'))
from show import setview,prepare_camera,render
setview()
keys=sys.argv[sys.argv.index('--')+1:]
tag=keys[0]
out=np.load(P/'cache'/(tag+'.npy'),mmap_mode='r')
cams={'frontR':(0,1,(-.133,.0,1.373),.414),'backR':(-156,1,(-.121,.0,1.37),.414),'underR':(-53,-23,(-.121,.0,1.38),.392),'frontL':(0,1,(.133,.0,1.373),.414),'all':(0,1,(0,0,.86),2.02),'side':(-73,3,(0,0,1),1.59),'rear':(-148,0,(0,.03,1.04),1.53),'dress':(30,4,(0,-.07,.925),.91),'ar':(-28,-9,(-.303,.05,1.046),.87),'look':(33,1,(0,0,1.4),.81),'profile':(90,0,(0,0,.84),1.64),'leg':(-35,0,(0,-.1,.86),.98)}
for arg in keys[1:]:
 f,k=arg.split('-')
 for i,n in enumerate(objects):
  o=bpy.data.objects[n]
  o.data.vertices.foreach_set('co',out[int(f),offset[i]:offset[i+1]].ravel())
  o.data.update()
 prepare_camera(*cams[k],(940,940));render(P/'qa'/(tag+arg+'.png'))
