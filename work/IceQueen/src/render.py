import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from scene import *
opts=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
def setup_gpu():
    pref=bpy.context.preferences.addons['cycles'].preferences
    pref.compute_device_type='METAL'
    pref.refresh_devices()
    for dev in pref.devices:dev.use=dev.type=='METAL'
    sc.cycles.device='GPU'
def prepare_camera(a,h,c,span,res):
    d=Vector((math.sin(math.radians(a))*math.cos(math.radians(h)),-math.cos(math.radians(a))*math.cos(math.radians(h)),math.sin(math.radians(h)))).normalized()
    cam=sc.camera
    cam.location=Vector(c)+d*4
    cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=span
    sc.render.resolution_x,sc.render.resolution_y=res
def render(out):
    sc.render.filepath=str(root/out)
    assert bpy.ops.render.render(write_still=True)=={'FINISHED'}
if __name__=='__main__':
    setup_gpu()
    sc.render.use_persistent_data=True
    if 'test' in opts:
        sc.cycles.samples=14
        prepare_camera(-25,3,(0,-.016,1.427),.593,(900,1000)); render('qa/study.png')
        prepare_camera(138,6,(0,.14,1.25),1.,(930,1000));render('qa/studyback.png')
        prepare_camera(0,0,(0,0,.85),1.82,(1040,1120));render('qa/studyfront.png')
    else:
        sc.cycles.samples=72
        sc.cycles.adaptive_threshold=.027
        for title,a,angle,c,h,res in [
                ('Portrait',-26,3,(0,-.022,1.418),.608,(1800,1960)),
                ('Front',0,0,(0,0,.85),1.82,(1920,2048)),
                ('Back',180,0,(0,0,.85),1.82,(1920,2048)),
                ('Hair',143,6,(0,.138,1.253),1.04,(1760,1920)),
                ('Profile',78,1,(0,-.009,1.41),.653,(1600,1840))]:
            if opts and title not in opts:continue
            prepare_camera(a,angle,c,h,res)
            render('preview/'+title+'.png')
