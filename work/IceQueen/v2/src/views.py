import sys,pathlib
folder=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(folder.parent/'src'))
from orbit import *
def shoot(target):
    view()
    sc.display.render_aa='16'
    sc.view_settings.view_transform='Standard'
    sh=sc.display.shading
    sh.curvature_ridge_factor=.78;sh.curvature_valley_factor=.94;sh.cavity_ridge_factor=.7;sh.cavity_valley_factor=1.2
    sc.display.matcap_ssao_distance=.012
    sc.world.color=(.088,.11,.158)
    original=bpy.data.objects['Body'].color[:]
    for o in sc.objects:
        if o.type=='MESH':
            if o.name=='Hair':o.color=(.54,.619,.82,1)
            else:o.color=(.83,.759,.71,1)
    for name,angle,h,center,width,hidden in [
        ('bend',-56,-31,(0,1123,34),321,[]),
        ('bend2',-52,-43,(0,1123,37),313,[]),
        ('hang',0,0,(0,1037,50),381,[]),
        ('swept',-85,8,(-10,1020,45),397,[]),
        ('shot1',-35,-27,(-17,1122,48),159,[]),
        ('shot2',-6,-66,(0,1123,42),225,[]),
        ('frombelow',0,-66,(0,1115,46),230,[]),
        ('three',32,-8,(0,1130,21),286,[]),
        ('check',-40,-13,(0,1103,43),211,[]),
        ('under',-7,-68,(0,1112,35),286,[]),
        ('low',0,-76,(0,1112,35),310,[]),
        ('lowSide',-42,-34,(0,1128,43),191,[]),
        ('up',-8,-53,(0,1123,39),229,[]),
        ('ear',-56,-29,(-11,1116,38),202,[]),
        ('front',0,0,(0,1128,39),296,[]),
        ('side',83,-15,(3,1118,25),257,[]),
        ('neck',66,-24,(0,1067,6),139,['Hair']),
        ('chin',24,-36,(0,1067,6),155,['Hair']),
        ('bare',0,-70,(0,1103,21),240,['Body','Hair']),
        ('joint',0,-3,(0,1060,10),129,['Hair']),
        ('temple',61,-35,(16,1135,13),192,[]),
        ('back',144,-22,(0,1070,4),136,['Hair']),
        ('tilt',-30,12,(0,1134,20),308,[]),
        ('left',-92,-10,(0,1119,4),284,[])]:
        if len(opts)>1 and name not in opts[1:]:continue
        for o in sc.objects:
            if o.type=='MESH':o.hide_render=o.name in hidden
        x,z,d=center;s=1.7/1255.
        high='full' in opts
        prepare_camera(angle,h,(x*s,-d*s,z*s),width*s,(1152,960) if high else (600,500))
        render(folder/'qa'/target/f'{name}.png')
if __name__=='__main__':shoot(opts[0])
