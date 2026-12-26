from pathlib import Path
import sys
base=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base.parent/'src'))
from orbit import *
key=opts[0]
raw=key=='raw'
s=1.7/1255
if raw:
    clear()
    hair=loadobj('Hair')
    for v in hair.data.vertices:
        x,y,z=v.co
        v.co=Vector((x*627,y*627+.071*627-8,941.5+z*627))*s
    hair.data.update()
else:hair=bpy.data.objects['Hair']
view()
sc.display.render_aa='16'
sc.display.matcap_ssao_samples=24
sc.display.matcap_ssao_distance=.025
sc.display.shading.color_type='MATERIAL'
sc.display.shading.cavity_type='WORLD'
sc.display.shading.cavity_valley_factor=.75
sc.display.shading.cavity_ridge_factor=.35
sc.world.color=(.022,.027,.034)
for o in sc.objects:
    if o.type=='MESH' and o!=hair:o.hide_render=True
labels=np.load(base/'qa/geo'/('raw.npy' if raw else 'Hair.npy'))
me=hair.data
assert len(me.vertices)==len(labels)
def mat(p,col):
    a=bpy.data.materials.new(p)
    a.diffuse_color=(*col,1)
    return a
me.materials.clear()
me.materials.append(mat('Hair',(.57,.122,.218)))
me.materials.append(mat('Ribbon',(.146,.486,.174)))
me.materials.append(mat('Snow crystal',(.177,.082,.487)))
for poly in me.polygons:
    lab=labels[poly.vertices[0]]
    poly.material_index=1 if lab==2 else 2 if lab in [3,4] else 0
# Convert unmodified cage edges into render-only curves in this temporary scene.
wire=hair.copy()
wire.data=me.copy()
wire.name='Cage'
sc.collection.objects.link(wire)
bm=bmesh.new()
bm.from_mesh(wire.data)
bmesh.ops.delete(bm,geom=bm.faces[:],context='FACES_ONLY')
bm.to_mesh(wire.data)
bm.free()
wire.data.update()
wire.data.materials.clear()
wire.data.materials.append(mat('Wire',(.002,.001,.004)))
bpy.ops.object.select_all(action='DESELECT')
wire.select_set(True)
bpy.context.view_layer.objects.active=wire
bpy.ops.object.convert(target='CURVE')
wire=bpy.context.object
wire.data.materials.clear()
wire.data.materials.append(mat("Ink",(.001,.001,.003)))
for spline in wire.data.splines:spline.material_index=0
sc.display.shading.show_specular_highlight=False
wire.data.dimensions='3D'
wire.data.bevel_depth=.36*s
wire.data.bevel_resolution=0
wire.data.resolution_u=1
wire.data.use_fill_caps=True
for title,a,h,span in [('Right',90,0,698),('Left',-99,0,698),('Back',180,0,698),('Quarter',79,1,698)]:
    if len(opts)>1 and title not in opts:continue
    center={'raw':42,'prev':92,'now':83}[key]
    if title=='Back':center=0
    prepare_camera(a,h,(0,center*s,940*s),span*s,(1600,1600))
    render(base/'qa'/key/('Wire'+title+'.png'))
