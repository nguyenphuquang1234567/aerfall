from pathlib import Path
s=Path('src/dyn-h.py').read_text()
s=s.replace("R.update_tag();bpy.context.view_layer.update()", """R['Loop ease']=1.
R.id_properties_ui('Loop ease').update(min=0.,max=1.,description='Ease secondary motion at frames 1 and 241 for this preview. Set to 0 for a new non-looping shot.')
R.update_tag();bpy.context.view_layer.update()""")
s=s.replace(" dr.expression=f'min(1.0,amount*{gain:.5f})'", """ v=dr.variables.new();v.name='ease';v.type='SINGLE_PROP';v.targets[0].id=R;v.targets[0].data_path='["Loop ease"]'
 dr.expression=f'min(1.0,amount*{gain:.5f})*(1-ease*.5*(1+cos(pi*min(1,abs(frame-1)/32,abs(frame-241)/40))))'""")
s=s.replace("sc.frame_set(1)\ndef sample","""sc.frame_set(1)
sc.sync_mode='NONE'
# The hidden deform skeleton receives the simulation while the animator keys the source.
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  sp=area.spaces.active
  sp.overlay.show_overlays=False
  sp.region_3d.view_perspective='ORTHO'
  sp.region_3d.view_distance=2.08
  sp.region_3d.view_location=(0,0,.85)
  sp.region_3d.view_rotation=Quaternion((1,0,0),pi/2)
  sp.shading.background_type='WORLD';sp.shading.show_object_outline=False
  sp.shading.light='FLAT';sp.shading.color_type='TEXTURE';sp.shading.show_cavity=True
sc.name='Ice Queen  |  Dynamics'
sc.frame_set(1);bpy.context.view_layer.update()
def sample""")
s=s.replace("  if fi==61:","  if False:").replace("  expect=fkin+np.array","  env=1-.5*(1+cos(pi*min(1,abs(fi-1)/32,abs(fi-241)/40)))\n  expect=fkin+env*np.array")
s=s[:s.index("  if False:")]+s[s.index("  out.append(vals-fkin)"):]
Path('src/dynamics.py').write_text(s)
