import bpy,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from capture import *
sys.path.insert(0,str(P.parent/'v2-color/src'))
from show import setview,prepare_camera,render
rig=R
setview()
sc.display.render_aa='8';sc.display.matcap_ssao_samples=10
sc.render.image_settings.compression=9
sc.render.use_persistent_data=True
cases=['main','mirror','stride','reach']
acts=sorted(bpy.data.actions,key=lambda a:a.name)
print('actions',[(a.name,a.frame_range[:]) for a in acts],flush=True)
assert len(acts)==4
for ii,k in enumerate(cases):
 if k not in arg and 'all' not in arg: continue
 rig.animation_data.action=acts[ii]
 ref=np.load(P/'cache'/('n'+k+'.npy'),mmap_mode='r')
 err=0.
 for f in range(121):
  sc.frame_set(f+1)
  a=np.vstack([get(bpy.data.objects[n]) for n in objects])
  err=max(err,float(np.linalg.norm(a-ref[f],axis=1).max()))
 print('action detail',k,'max error',err,flush=True)
 assert err<1.e-5
 if 'render' not in arg:continue
 for j,cam in enumerate([(0,1,(0,0,.85 if ii!=3 else .928),2.045 if ii!=3 else 2.22),[(-68,6,(0,.024,.84),2.045),(53,-3,(0,0,.845),2.045),(143,4,(0,0,.84),2.045),(-35,3,(0,0,.928),2.22)][ii]]):
  sc.frame_set(1);prepare_camera(*cam,(960,1080))
  sc.render.filepath=str(P/'frames'/k/('view%d'%j))+'/'
  bpy.ops.render.render(animation=True)
print('verified actions')
