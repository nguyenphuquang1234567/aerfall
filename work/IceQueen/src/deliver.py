import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from planes import *
from mathutils import Quaternion
factor=1.70/1255.0
def normals(o,name):
    me=o.data
    if name=='Hair':
        # Filter only within curved surfaces. Keep separated locks and tips independent.
        ne=len(me.edges);nv=len(me.vertices)
        E=np.empty(ne*2,np.int32);me.edges.foreach_get('vertices',E)
        N=np.empty(nv*3,np.float32);me.vertices.foreach_get('normal',N);N=N.reshape(-1,3).astype(float)
        a,b=E.reshape(-1,2).T
        ix=np.r_[a,b];iy=np.r_[b,a]
        V=np.empty(nv*3,np.float32);me.vertices.foreach_get('co',V);V=V.reshape(-1,3)
        weight=np.clip(((N[ix]*N[iy]).sum(1)-.43)/.52,0,1)**1.5
        weight/=np.maximum(.0005,np.linalg.norm(V[ix]-V[iy],axis=1))**.45
        T=np.bincount(ix,weight,minlength=nv)
        for it in range(3):
            neigh=np.zeros_like(N)
            np.add.at(neigh,ix,N[iy]*weight[:,None])
            N+=.65*neigh/np.maximum(T[:,None],1.e-5)
            N/=np.maximum(np.linalg.norm(N,axis=1)[:,None],.00001)
        me.normals_split_custom_set_from_vertices(N.tolist())
    else:me.set_sharp_from_angle(angle=math.radians(87 if name=='Head' else 68))
    me.update()
def config():
    sc.name='Ice Queen'
    sc.unit_settings.system='METRIC'
    sc.unit_settings.scale_length=1.
    sc.unit_settings.length_unit='METERS'
    sc.render.image_settings.file_format='PNG'
    sc.render.image_settings.color_mode='RGB'
    sc.render.resolution_x=1800;sc.render.resolution_y=1920;sc.render.resolution_percentage=100
    sc.view_settings.view_transform='AgX'
    sc.view_settings.look='AgX - Medium High Contrast'
    sc.render.engine='CYCLES'
    sc.cycles.samples=96;sc.cycles.use_denoising=True
    sc.cycles.max_bounces=5
    sc.cycles.adaptive_threshold=.023
    sc.cycles.sample_clamp_indirect=3
    sc.world.color=(.094,.128,.183)
    sc.world.use_nodes=True
    worldbg=next(n for n in sc.world.node_tree.nodes if n.type=='BACKGROUND')
    worldbg.inputs[0].default_value=(.072,.105,.184,1)
    worldbg.inputs[1].default_value=.56
    sc.render.filepath='//Ice Queen.png'
def studio():
    col=bpy.data.collections.new('Studio')
    sc.collection.children.link(col)
    def place(ob,point,aim):
        col.objects.link(ob);ob.location=point
        ob.rotation_euler=(Vector(aim)-Vector(point)).to_track_quat('-Z','Y').to_euler()
        ob.hide_set(True)
    def softbox(s,point,aim,power,diameter,color):
        data=bpy.data.lights.new(s,'AREA')
        data.shape='DISK';data.size=diameter
        data.color=color;data.energy=power
        ob=bpy.data.objects.new(s,data)
        place(ob,point,aim)
    softbox('Silk',(-1.45,-1.95,2.75),(0,0,1.1),115,1.32,(1,.90,.84))
    softbox('Bounce',(1.55,-1.38,1.32),(0,0,1.1),34,1.66,(.68,.79,1.0))
    softbox('Crown',(.54,.95,2.32),(0,0,1.32),91,1.0,(.69,.79,1.0))
    softbox('Edge',(-1.42,.86,1.12),(0,0,1.01),48,1.16,(.84,.91,1.0))
    softbox('Eyes',(-.36,-1.72,1.1),(0,0,1.5),10,1.02,(1,.96,.88))
    data=bpy.data.cameras.new('Portrait')
    data.type='ORTHO';data.ortho_scale=1.82
    camera=bpy.data.objects.new('Portrait',data)
    place(camera,(0,-5,.85),(0,0,.85));sc.camera=camera
    bpy.context.view_layer.update()
def viewport():
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type!='VIEW_3D':continue
            sp=area.spaces.active
            sp.overlay.show_overlays=False
            sp.clip_start=.005;sp.clip_end=100.
            rg=sp.region_3d
            rg.view_rotation=Quaternion((0,0,1),-.14)@Quaternion((1,0,0),math.radians(87.5))
            rg.view_location=Vector((0,0,.855))
            rg.view_distance=2.19
            rg.view_perspective='ORTHO'
            sh=sp.shading
            sh.type='SOLID';sh.light='STUDIO';sh.studio_light='paint.sl'
            sh.color_type='OBJECT';sh.show_cavity=True;sh.cavity_type='BOTH'
            sh.show_object_outline=False;sh.curvature_ridge_factor=.7;sh.curvature_valley_factor=.84
            sh.cavity_ridge_factor=.74;sh.cavity_valley_factor=1.1
            sh.background_type='WORLD'
    sc.display.matcap_ssao_distance=.024;sc.display.matcap_ssao_samples=20
def data_groups(ob,labels,groups):
    for name,ids in groups.items():
        idx=np.where(np.isin(labels,ids))[0].tolist()
        if idx:ob.vertex_groups.new(name=name).add(idx,1.,'REPLACE')
groups={
 'Head':{'Cranium and face':[0],'Irises':[4,5,11,14],'Brows':[1,10],'Lashes':[2,9,3,12],'Mouth':[7,8]},
 'Hair':{'Fringe':[8,10],'Snow crystal':[3,4],'Ribbon':[2],'Main locks':[1,5],'Fine locks':[0,7,12,14]},
 'Body':{'Sleeve crystals':[2,3,6,52,55,56],'Shoulder trim':[5,47],'Sleeve trim':[1,53],'Boots':[12,16,18,20,34,36,37,41],'Legs':[10],'Bow and choker gems':[25,26,27,29,30,32],'Pouch':[46,48,49,51]}}
def create():
    from pouch import repair
    repair()
    objects=readstage('polished',factor)
    col=bpy.data.collections.new('Ice Queen   •   45K quads')
    sc.collection.children.link(col)
    matte=bpy.data.materials.new('Porcelain')
    matte.use_nodes=True
    node=next(n for n in matte.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    matte.diffuse_color=(.422,.45,.525,1)
    node.inputs['Base Color'].default_value=matte.diffuse_color
    node.inputs['Roughness'].default_value=.46
    jobs={j['part']:j for j in json.loads((root/'meshy/tasks.json').read_text())}
    for p,o in objects.items():
        sc.collection.objects.unlink(o);col.objects.link(o)
        labels=np.load(root/'qa/polished'/f'{p}.npy')
        separate(o,labels)
        o.data.materials.append(matte)
        o.color={'Body':(.64,.675,.74,1),'Hair':(.54,.619,.82,1),'Head':(.89,.79,.737,1)}[p]
        o['Meshy task']=jobs[p]['result']['task_id']
        o['Geometry source']='Meshy T3 Preview • untextured • fitted and quadrangulated'
        o['Quad count']=len(o.data.polygons)
        assert len(o.data.polygons)==15000 and all(len(f.vertices)==4 for f in o.data.polygons)
        data_groups(o,labels,groups[p])
        normals(o,p)
        o.select_set(False)
    bpy.context.view_layer.objects.active=objects['Hair']
    config();studio();viewport()
    bpy.context.view_layer.update()
    bpy.context.preferences.filepaths.save_version=0
    assert bpy.ops.wm.save_as_mainfile(filepath=str(root/'Ice Queen.blend'),compress=True)=={'FINISHED'}
if __name__=='__main__':create()
