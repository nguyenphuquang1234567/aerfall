from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from render import *
def view():
    sh=start(1000,'8')
    sh.color_type='OBJECT'
    sh.show_cavity=True
    sh.cavity_type='BOTH'
    sh.curvature_ridge_factor=.48
    sh.curvature_valley_factor=.66
    sh.cavity_ridge_factor=.57
    sh.cavity_valley_factor=1.11
    sc.display.matcap_ssao_distance=.026
    sc.display.matcap_ssao_samples=24
    sc.view_settings.view_transform='AgX'
    sc.view_settings.look='AgX - Medium High Contrast'
    for ob in sc.objects:
        if ob.type=='MESH':
            if ob.name=='Hair':ob.color=(.47,.57,.78,1)
            elif ob.name=='Head':ob.color=(.914,.815,.772,1)
            else:ob.color=(.64,.70,.81,1)
    sc.world.color=(.044,.066,.103)
    sc.render.image_settings.compression=12
    sc.render.use_persistent_data=True
def pose(i):
    a=-i*360/300
    ac=math.radians(a)
    for tp,c,h,span in [('Full',(0,.035,.85),.8,1.831),('Close',(0,-.002,1.425),4+.85*math.cos(ac),.616)]:
        prepare_camera(a,h,c,span,(960,1080))
        render('qa/motion/'+tp+f'{i:04d}.png')
if __name__=='__main__':
    view()
    if 'roll' in opts:
        for i in range(300):pose(i)
    else:
        for i in [0,29,76,118,156,204,269]:pose(i)
