from pathlib import Path
s=Path('src/l.py').read_text()
s=s.replace(" move(key,[None,'35*max(0,l,r)',None],src2)",""" sidefac=max(0,abs(j-3)-1)/2
 away='max(0,-u-.44)' if j>3 else 'max(0,w-.44)'
 move(key,[None,f'35*max(0,l,r)+{53*sidefac}*{away}',None],src2)""")
s=s.replace("(h-759)/149","(h-755)/137").replace("ramp(h,771,894)","ramp(h,771,888)").replace("(h-615)/56","(h-607)/41")
s=s.replace("elif reg[idx]=='skirt':","elif reg[idx]=='skirt' or g in [8,24]:")
s=s.replace("if 'save' in arg:", """if 'save' in arg:
 sc.render.filepath='//renders/IceQueen_'
 for b in R.data.bones:
  if b.name.endswith(('Lift','Fall','Clearance','Drape0','Drape1')):b.hide=True
  if b.name.endswith('Sleeve1'):b.color.palette='THEME03'
  if b.name=='Ribbon':b.color.palette='THEME04'
 sc.camera.data.ortho_scale=2.04
 for area in bpy.context.screen.areas:
  if area.type=='VIEW_3D':
   sp=area.spaces.active
   sp.shading.type='SOLID';sp.shading.light='FLAT';sp.shading.color_type='TEXTURE'
   sp.shading.show_cavity=True;sp.shading.cavity_type='WORLD';sp.shading.cavity_valley_factor=.6
   sp.shading.cavity_ridge_factor=.13
   sp.overlay.show_text=True
   sp.region_3d.view_rotation=Quaternion((1,0,0),math.pi/2)
   sp.region_3d.view_perspective='ORTHO'
 R.animation_data.action.name='Ice Queen | 01 Fit'
 R.pose.bones['Root'].bone.select=False
 """.rstrip())
Path('src/refine.py').write_text(s)
