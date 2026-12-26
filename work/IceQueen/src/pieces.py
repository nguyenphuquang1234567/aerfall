import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from orbit import *
view()
sc.display.render_aa='32'
sc.display.matcap_ssao_samples=40
for o in sc.objects:
    if o.type=='MESH': o.color=(.65,.70,.81,1.)
for p,a,b,c,w in [('Hair',-16,3,(0,.101,1.275),.915),('Head',-12,1,(0,-.015,1.55),.258),('Body',0,0,(0,0,.744),1.63)]:
    for ob in sc.objects:
        if ob.type=='MESH':ob.hide_render=ob.name!=p
    prepare_camera(a,b,c,w,(2048,2048))
    render('preview/'+p+'-Mesh.png')
