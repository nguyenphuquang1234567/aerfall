from pathlib import Path
import sys
base=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base.parent/'src'))
from orbit import *
view()
sc.display.render_aa='8'
sc.display.matcap_ssao_samples=24
sc.display.matcap_ssao_distance=.021
sc.world.color=(.041,.061,.089)
for ob in sc.objects:
    if ob.type=='MESH':
        ob.color=(.52,.639,.872,1.) if ob.name=='Hair' else (.784,.714,.675,1.)
v=np.array([pt.co for pt in bpy.data.objects['Hair'].data.vertices])
center=(v.min(0)+v.max(0))/2
maxrho=np.linalg.norm((v-center)[:,:2],axis=1).max()
span=max(.926,2.13*maxrho)
print('hair center',center,'span',span)
for part in ['Hair','Look']:
    for ob in sc.objects:
        if ob.type=='MESH':ob.hide_render=part=='Hair' and ob.name!='Hair'
    for i in (range(360) if 'final' in opts else [0,36,90,180,270]):
        a=90-i
        h=3*math.sin(math.radians(i))
        prepare_camera(a,h,center,span,(1280,1280))
        render(base/'qa'/('frames/'+part+'%04d.png'%i))
