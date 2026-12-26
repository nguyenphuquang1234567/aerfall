from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from orbit import *
view()
sc.display.matcap_ssao_samples=32
for ob in sc.objects:
    if ob.type=='MESH':
        ob.hide_render=ob.name!='Hair'
        ob.color=(.62,.693,.855,1.)
v=np.array([pt.co for pt in bpy.data.objects['Hair'].data.vertices])
center=(v.min(0)+v.max(0))/2
# Roll around a common vertical axis, leaving clear space across every angle.
maxrho=np.linalg.norm((v-center)[:,:2],axis=1).max()
span=max(.943,2.12*maxrho)
print('hair center',center,'span',span)
for i in range(360):
    a=-16-i
    h=3+2.5*math.sin(math.radians(i))
    prepare_camera(a,h,center,span,(1440,1440))
    render('qa/motion/Hair%04d.png'%i)
