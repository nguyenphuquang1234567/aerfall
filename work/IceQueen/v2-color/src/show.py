import sys,pathlib
base=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base.parent/'src'))
from render import *
def setview():
 sh=start(1160,'16')
 sh.color_type='TEXTURE';sh.light='FLAT'
 sh.show_cavity=True
 sh.cavity_type='WORLD';sh.cavity_ridge_factor=.11;sh.cavity_valley_factor=.6
 sh.show_shadows=False
 sc.display.matcap_ssao_samples=24
 sc.display.matcap_ssao_distance=.018
 sc.world.color=(.029,.049,.086)
 sc.render.image_settings.compression=15
 sc.render.use_persistent_data=True
def stills():
 quick='test' in opts
 lab='qa' if quick else 'preview'
 if 'flat' in opts:
    setview()
 else:
    setup_gpu()
    sc.render.use_persistent_data=True
    sc.cycles.samples=10 if quick else 48
 for title,a,b,c,h,res in [
    ('Portrait',-23,2,(0,-.038,1.419),.609,(1952,2144)),
    ('Front',0,0,(0,0,.85),1.805,(2072,2220)),
    ('Close',5,-6,(0,-.053,1.508),.401,(1840,1792)),
    ('Rear',180,0,(0,0,.85),1.805,(1920,2048)),
    ('Angle',37,3,(0,0,.85),1.821,(1632,2064)),
    ('Profile',-72,1,(0,.110,.85),1.815,(1216,2112)),
    ('Look',-49,-4,(0,0,1.190),1.11,(1656,2120)),
    ('No Hair',-22,-3,(0,-.031,1.408),.54,(1424,1584)),
    ('Hand',15,56,(.66,.012,1.301),.282,(1500,1200)),
    ('Other Hand',-6,49,(-.66,.012,1.301),.282,(1500,1200)),
    ('Boots',-43,-8,(0,-.025,.206),.513,(1416,1552)),
    ('Neck',59,-17,(0,-.019,1.46),.254,(1376,1120)),
    ('Above',-34,38,(0,-.021,1.381),.710,(1512,1784)),
    ('Low',-38,-39,(0,-.042,1.503),.446,(1512,1684)),
    ('Dress',19,0,(0,0,.931),1.01,(1692,1832))]:
    if title not in opts:continue
    bpy.data.objects['Hair'].hide_render=title in ('No Hair','Neck')
    prepare_camera(a,b,c,h,tuple(i//2 for i in res) if quick else res)
    render(base/lab/(title+('-flat' if 'flat' in opts and quick else '')+'.png'))
if __name__=='__main__':stills()
