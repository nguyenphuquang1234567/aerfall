from pathlib import Path
import sys,bpy
root_p=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root_p/'src'))
from capture import *
sys.path.insert(0,str(root_p.parent/'v2-color/src'))
from show import setview,prepare_camera,render
setview()
for val in arg:
 f,side=val.split('-');sc.frame_set(int(f))
 v=get(bpy.data.objects['Body'])
 c=v[(a>455)&(a<478)&(X*(1 if side=='L' else -1)>0)].mean(0)
 for angle in [-47,43,140]:
  prepare_camera(angle,20,c,.203,(850,700));render(root_p/'qa'/f'Check-{val}-{angle}.png')
