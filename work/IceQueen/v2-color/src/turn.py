import sys,pathlib
P=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(P/'src'))
from show import *
setview()
sc.display.render_aa='8'
sc.display.matcap_ssao_samples=12
sc.render.image_settings.compression=12
frames=300
for i in range(frames):
 a=-i*360/frames
 h=2.5+3*math.sin(math.radians(a*2))
 for name,center,span in [('Full',(0,.052,.85),1.83),('Detail',(0,.023,1.367),.781)]:
    prepare_camera(a,h if name=='Detail' else .5,center,span,(960,1080))
    render(P/'cache'/'orbit'/(name+'%04d.png'%i))
