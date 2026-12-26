import sys,pathlib
base=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base.parent/'src'))
from render import *
sh=start(720,'32')
sh.color_type='SINGLE'
sh.single_color=(.80,.719,.675)
sh.cavity_type='BOTH';sh.cavity_ridge_factor=.52;sh.cavity_valley_factor=.87
sh.curvature_ridge_factor=.44;sh.curvature_valley_factor=.53
sh.show_specular_highlight=True
sc.display.matcap_ssao_distance=.0037
sc.display.matcap_ssao_samples=32
sc.world.color=(.055,.085,.127)
bpy.data.objects['Hair'].hide_render=True
bpy.data.objects['Body'].hide_render=True
s=1.7/1255.
for name,yaw,pitch,height,depth,width,px in [('three',-36,4,182,80,19,712),('profile',-88,0,182,79,25,712),('low',28,-35,182,80,22,712),('front',0,0,182,80,24,712),('face',-52,-1,163,63,146,896),('silhouette',-88,0,177,69,87,896),('cheek',-20,3,179,73,61,712)]:
 if len(opts)>1 and name not in opts:continue
 prepare_camera(yaw,pitch,(0,-depth*s,(1282-height)*s),width*s,(px,px))
 render(base/'qa'/'shape'/(opts[0]+'-'+name+'.png'))
