from pathlib import Path
import sys
base=Path(__file__).resolve().parents[1]
sys.path.append(str(base.parent/'src'))
from orbit import *
def views():
    key=opts[0]
    raw=key=='raw'
    final='full' in opts
    if raw:
        clear()
        hair=loadobj('Hair')
        me=hair.data
        for v in me.vertices:
            x,y,z=v.co
            v.co=Vector((x*627,y*627+.071*627-8,941.5+z*627))*1.7/1255.
        me.update()
    view()
    sc.display.render_aa='32' if final else '8'
    sc.display.matcap_ssao_samples=32 if final else 16
    sc.display.matcap_ssao_distance=.022
    sc.world.color=(.041,.061,.089)
    hair=bpy.data.objects['Hair']
    hair.color=(.52,.639,.872,1.)
    for ob in sc.objects:
        if ob.name=='Body' or ob.name=='Head':ob.color=(.784,.714,.675,1)
    s=1.7/1255
    footage=[
     ('flow',82,1,(0,942,-78),699,'hair'),
     ('stem',90,0,(0,1024,-35),292,'all'),
     ('sweep',106,7,(0,966,-75),655,'all'),
     ('drape',72,-1,(0,967,-68),684,'all'),
     ('side',90,0,(0,940,-98),699,'hair'),
     ('angle',-102,0,(0,940,-98),699,'hair'),
     ('three',112,-8,(0,940,-98),699,'hair'),
     ('back',180,0,(0,940,-77),699,'hair'),
     ('fullside',90,0,(0,943,-92),716,'all'),
     ('cap',90,1,(0,1147,12),250,'all'),
     ('face',0,0,(0,1148,5),290,'all'),
     ('view',-36,7,(0,1115,21),327,'all'),
     ('low',-6,-66,(0,1123,42),238,'all'),
     ('rear',152,15,(0,1140,0),274,'all'),
     ('top',-10,76,(0,1144,12),305,'hair'),
     ('front',0,0,(0,922,8),735,'all'),
     ('tip',70,0,(0,809,-183),455,'hair'),
     ('profile',-84,3,(0,1140,12),258,'all'),
     ('clip',-58,-13,(0,1152,6),260,'all'),
     ('under',102,-23,(0,940,-100),725,'hair')]
    for name,a,h,c,span,sel in footage:
        if len(opts)>1 and name not in opts[1:] and 'all' not in opts:continue
        for ob in sc.objects:
            if ob.type=='MESH':ob.hide_render=ob.name!='Hair' and sel=='hair'
        x,z,d=c
        size=1408 if final else 550
        prepare_camera(a,h,(x*s,-d*s,z*s),span*s,(size,size))
        render(base/'qa'/key/(name+'.png'))
if __name__=='__main__':views()
