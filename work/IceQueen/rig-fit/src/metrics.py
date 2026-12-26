from core import *
from stretch import run
def read(n):return json.loads((P/'qa'/(n+'.json')).read_text())
out={}
out['method']={
'geometry':'Blender 5.3.0 dependency graph evaluated per integer frame, world coordinates, triangulated live meshes. BVH overlap between triangles with no shared vertex. All 48 matching neck boundary vertices treated as welded.',
'regions':'Hair, Head, neck, chest, belts, pouch, skirt, and left and right sleeves, shoulder pads, hands, legs, boot parts and leg straps. Regions assigned by island and position, triangle by vertex majority.',
'cross':'Tracks intersections between distinct regions except adjacent attachment layers. One intersecting pair is enough to mark a frame. Same-region and attachment changes reported separately. No test of continuous time between frames, arbitrary clips, or engine runtime.',
'attachments':'Leg with strap or boot on same side, shoulder pad with sleeve on same side, chest with pads, sleeves or neck, pouch with belts, belts with skirt. Measured separately, not included in frame pass count.',
'contacts':'Internal and attachment stats count new triangle pairs whose source quad pair was absent at rest. Centroid distances are measured in rest pose and do not represent penetration depth.',
'stretch':'95th, 99th and maximum edge stretch per region. Per-edge maximum over all frames divided by original edge length, 1 mm minimum reference. Region uses lower vertex index.',
'comparison':'Same input keys for body, automatic shoulder clearance changes the resulting arm path. Static geometry is also adjusted under the skirt.'}
out['rig']=json.loads(next(t[8:] for t in (P/'qa/rigcheck.log').read_text().splitlines() if t.startswith('@@JSON@@')))
out['regions']=read('regions')
out['baseline']=read('before')
out['tests']={k:read('n'+k) for k in ('main','mirror','stride','reach')}
out['passed_frames']=sum(d['frames']-len(d['frames_with_cross']) for d in out['tests'].values())
out['exports']=read('roundtrip')
out['reimport_intersections']={k:read('baked.'+k) for k in ('fbx','glb')}
out['stretch']={}
for k in ('before','nmain','nmirror','nstride','nreach'):
 out['stretch'][k]=run(k,1,False)
 print(k,out['stretch'][k]['skirt'],out['stretch'][k]['leg'])
old,new=[np.load(P/'cache'/(t+'.npy'),mmap_mode='r')[0] for t in ['before','nmain']]
delta=np.linalg.norm(new-old,axis=1)*1000
out['rest_edit']=dict(vertices_over_0_01mm=int((delta>.01).sum()),max_mm=float(delta.max()),regions=sorted(set(labels[vid[j]] for j in np.where(delta>.01)[0])))
print('edit',out['rest_edit'],'results',out['passed_frames'],out['rig']['pass'])
assert out['passed_frames']==484
assert all(not r['cross'] for r in out['reimport_intersections'].values())
assert all(d['neck_gap_mm']==0 and len(d['mesh'])==3 for d in out['tests'].values())
assert all(not d['unrelated'] for d in out['regions'].values())
assert out['rig']['pass']
(P/'QA.json').write_text(json.dumps(out,indent=2,ensure_ascii=False))
