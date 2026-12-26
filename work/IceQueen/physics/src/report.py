from core import *
import zipfile
def read(k):return json.loads((P/'qa'/(k+'.json')).read_text())
out={'frames':240,'fps':30,'duration_s':8,'end_key_inclusive':241,'motion':'Armature-animated pinned Cloth guides with wind, 7 back and 2 front ribbons. No full-body cloth collision solver or self-collision. Dynamics is editable, Gentle is baked.','checks':'BVH intersections between triangulated evaluated surfaces that do not share a vertex, neck duplicates counted as joined. Cross counts exclude same-region contacts and attachment pairs such as pouch and belt, belt and skirt, chest and shoulder, leg and leg straps. Other and internal report peak counts of newly overlapping triangle pairs by underlying quads since the first frame. Integer frame samples only.','active':read('tune'),'baked':read('final'),'reimport':read('roundtrip'),'surface_after_import':{x:read('baked.'+x) for x in ['glb','fbx']},'guides_and_slider_test_at_79_mm':read('sliders')}
v,u,b=[np.load(P/'cache'/(k+'.npy'),mmap_mode='r') for k in ['tune','final','base']]
out['max_live_to_bake_mm']=float(np.linalg.norm(u-v,axis=2).max()*1000)
out['max_secondary_displacement_mm']={}
for tag in ['Hair','sleeveL','sleeveR','skirt','Head','bootR','bootL']:
 m=vid==labels.index(tag)
 delta=(u[:,m]-b[:,m])*1000
 out['max_secondary_displacement_mm'][tag]=round(float(np.linalg.norm(delta,axis=2).max()),4)
assert out['max_live_to_bake_mm']<.002
for row in [out['active'],out['baked'],*out['surface_after_import'].values()]:
 assert row['frames']==241 and not row['cross']
assert out['baked']['max_loop_error_mm']==0
for row in out['reimport'].values():
 assert row['bones']==170 and max(mesh['max_error_mm'] for mesh in row['objects'].values())<.022
print(out['max_secondary_displacement_mm'])
(P/'QA.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
artifacts=[*P.glob('*.blend'),*P.glob('*.mp4'),*P.glob('*.fbx'),*P.glob('*.glb'),P/'README.md',P/'QA.json',P/'preview/Views.png']
assert len(artifacts)==9
with zipfile.ZipFile(P/'IceQueen-Gentle.zip','w',zipfile.ZIP_DEFLATED,compresslevel=3) as z:
 for path in artifacts:z.write(path,path.relative_to(P))
with zipfile.ZipFile(P/'IceQueen-Gentle.zip') as z:
 assert z.testzip()==None
 print(z.namelist())
