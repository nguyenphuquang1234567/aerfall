import bpy, bmesh, json, sys, math
import numpy as np
from pathlib import Path
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from collections import Counter
root=Path(__file__).resolve().parents[1]
sc=bpy.context.scene
obs=bpy.data.objects
def clear():
    for ob in list(obs):obs.remove(ob,do_unlink=True)
    for c in list(bpy.data.collections):bpy.data.collections.remove(c)
    for m in list(bpy.data.materials):bpy.data.materials.remove(m)
def mesh(name,v,f,col=None):
    me=bpy.data.meshes.new(name)
    me.from_pydata(v,[],f)
    me.update()
    ob=obs.new(name,me)
    (col or sc.collection).objects.link(ob)
    me.polygons.foreach_set('use_smooth',np.full(len(me.polygons),True,dtype=np.bool_))
    return ob
def loadobj(name):
    f=next((root/'meshy'/name).glob('*.obj'))
    lines=f.read_text().splitlines()
    v=np.array([l.split()[1:4] for l in lines if l.startswith('v ')],float)
    v=v[:,[0,2,1]]*[1,-1,1]
    faces=[tuple(int(i)-1 for i in l.split()[1:]) for l in lines if l.startswith('f ')]
    return mesh(name,v.tolist(),faces)
def start(res=600,quality='8'):
    sc.render.engine='BLENDER_WORKBENCH'
    sc.render.resolution_x=sc.render.resolution_y=res
    sc.render.resolution_percentage=100
    sc.render.image_settings.file_format='PNG'
    sc.render.image_settings.color_mode='RGB'
    sc.render.film_transparent=False
    sc.render.dither_intensity=0.0
    sc.world.color=(0.055,0.069,0.098)
    sc.view_settings.view_transform='Standard'
    sh=sc.display.shading
    sh.light='STUDIO'
    sh.studio_light='paint.sl'
    sh.color_type='SINGLE'
    sh.single_color=(.66,.69,.76)
    sh.show_object_outline=False
    sh.show_cavity=True
    sh.cavity_type='BOTH'
    sh.cavity_ridge_factor=1.15
    sh.cavity_valley_factor=1.5
    sh.curvature_ridge_factor=1.0
    sh.curvature_valley_factor=1.25
    sh.show_shadows=False
    sc.display.matcap_ssao_distance=0.035
    sc.display.matcap_ssao_samples=16
    sc.display.render_aa=quality
    if sc.camera is None:
        ca=bpy.data.cameras.new('Orthographic')
        cam=obs.new('View',ca)
        sc.collection.objects.link(cam)
        sc.camera=cam
    ca=sc.camera.data
    ca.type='ORTHO'
    ca.clip_start=.01
    ca.clip_end=50.
    return sh
def shot(out,angle=0,h=0,center=(0,0,0),span=1.08,select=None):
    if select is not None:
        for o in sc.objects:
            if o.type=='MESH':o.hide_render=o.name not in select
    cam=sc.camera
    a=math.radians(angle)
    b=math.radians(h)
    d=Vector((math.sin(a)*math.cos(b),-math.cos(a)*math.cos(b),math.sin(b)))
    cam.location=Vector(center)+d*4
    cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=span
    sc.render.filepath=str(root/'qa'/f'{out}.png')
    assert bpy.ops.render.render(write_still=True)=={'FINISHED'}
def inspect():
    clear()
    start(590)
    for p in ['Head','Hair','Body']:
        ob=loadobj(p)
        for a in [0,90,180,35]:
            shot('raw'+p+str(a),a,0 if a!=35 else 10,select=[p])
        if p=='Hair':shot('rawHairunder',0,-43,center=(0,0,.28),span=.72,select=[p])
        if p=='Body':shot('rawBodyneck',35,11,center=(0,-.07,.34),span=.43,select=[p])
if __name__=='__main__':inspect()
