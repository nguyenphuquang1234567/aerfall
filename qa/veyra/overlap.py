"""Run inside Blender after motion.mjs. Test actual browser skin matrices, not rest positions."""
import base64,json,sys,numpy as np
from mathutils.bvhtree import BVHTree
from collections import defaultdict
folder='work/record/veyra/'
cuts='--interrupts' in sys.argv
samples=folder+('tempest/' if '--tempest' in sys.argv else 'seam/' if '--seam' in sys.argv else 'totality/' if '--hard' in sys.argv else '')
data=json.load(open(samples+('interrupts' if cuts else 'motion')+'.json'))
pos=np.array(data['p']).reshape(-1,3)
tri=np.array(data['faces']).reshape(-1,3)
def garment_parts(pos,tri):
    # The repaired cuffs connect the hands to the garment. First classify
    # the original islands, then restore the new skin and lining faces.
    meta=json.load(open('work/veyra-repair/qa/mesh.json'))['Veyra-Game']
    assert len(pos)==meta['vertices'] and len(tri)==meta['triangles']
    split=meta['originalTriangles']-meta['removedTriangles']
    # Match the component order in work/veyra-2k/src/geometry.py without
    # requiring SciPy inside Blender. UV splits share one rest point.
    xyz,inv=np.unique(np.round(pos[:meta['retainedVertices']],5),axis=0,return_inverse=True)
    faces=inv.ravel()[tri[:split]]
    roots=np.arange(len(xyz))
    while True:
        old=roots.copy()
        np.minimum.at(roots,faces,roots[faces].min(axis=1,keepdims=True))
        roots=roots[roots]
        if np.array_equal(old,roots): break
    components,ids=np.unique(roots,return_inverse=True)
    assert len(components)==26
    out=np.empty(len(tri),dtype=int)
    out[:split]=ids[faces[:,0]]
    for side,hand in [('Left',25),('Right',0)]:
        skin_end=split+meta[side]['armTriangles']
        out[split:skin_end]=hand
        split=skin_end+meta[side]['liningTriangles']
        out[skin_end:split]=1
    assert split==len(tri)
    return out

label=garment_parts(pos,tri)
x,y,z=pos[tri].mean(1).T
r=abs(x)
masks={
 'lower':np.isin(label,[11,12,16,18,20])&(y<.905),
 'skirt':(label==1)&(y<1.047),
 'arm':(label==1)&(r>.304)&(y<1.481)&(y>1.06),
 'tips':np.isin(label,[0,25])&(r>.605),
 'hair':np.isin(label,[3,5,6,9,14,23])&(y<1.385),
 'hat':np.isin(label,[2,19,24,15,21]),
 'torso':(label==1)&(y>1.047)&(r<.178)
}
sets={}
for name,sel in masks.items():
  t=tri[sel]
  pts,ids=np.unique(t,return_inverse=True)
  sets[name]=(pts,ids.reshape(-1,3).tolist())
points=np.column_stack((pos,np.ones(len(pos))))[:,None,:,None]
joint=np.array(data['j']).reshape(-1,4)
weights=np.array(data['w']).reshape(-1,4,1)
records=defaultdict(dict)
used=np.unique(np.concatenate([a for a,b in sets.values()]))
world=np.zeros_like(pos)
print(len(data['frames']),'poses',len(used),'vertices',flush=True)
for clip,frame,mat in data['frames']:
 matrices=np.frombuffer(base64.b64decode(mat),dtype=np.float32).reshape(-1,4,4).transpose(0,2,1)
 world[used]=(((matrices[joint[used]]@points[used])[:,:,:3,0])*weights[used]).sum(1)
 tree={k:BVHTree.FromPolygons(world[a].tolist(),b,all_triangles=True) for k,(a,b) in sets.items()}
 for a in ['tips','arm','hair','lower']:
  for b in ['skirt','torso','hat','hair','lower']:
   if a==b or (a in ['hair','lower'] and b!='skirt'):continue
   hits=tree[a].overlap(tree[b])
   if hits:records[a+'-'+b].setdefault(clip,[]).append((frame,len(hits)))
print({k:{clip:[len(vals),max(vals,key=lambda p:p[1])] for clip,vals in rec.items()} for k,rec in records.items()})
json.dump(records,open(samples+('interrupt-overlap' if cuts else 'overlap')+'.json','w'))

assert not records, 'Unexpected cloth intersections. Inspect overlap.json'
