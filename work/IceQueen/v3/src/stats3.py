import numpy as np
import json
from pathlib import Path
base=Path(__file__).resolve().parents[1]
qa=base/'qa'
G=np.load(qa/'dome_v2.npz')
A=G['a']
E=G['e']
mask=(E[:,None]>=0)&(np.mod(A,360)[None,:]>=120)&(np.mod(A,360)[None,:]<240)&(A[None,:]<180)
assert mask.sum()==120*181
S=dict(units='mm',origin_in_blender_m=(G['orig'][[0,2,1]]*[1,-1,1]*1.70/1255).tolist(),description='First outward ray hit on Hair minus first outward ray hit on Head. Azimuth is 0 at the face, 180 at the back. Elevation is 90 straight up. All distances in scene scale.',grid='120 to 239 degrees around the rear at one-degree spacing. Elevation 0 to 90 inclusive every half-degree. Direction samples, not area-weighted.',rays=int(mask.sum()))
for name,g in [('v2',G['gap']),('v3',np.load(qa/'gap.npy'))]:
    assert np.isfinite(g[mask]).all() and np.all(g[mask]>0)
    parts=json.loads((qa/(name+'-section.json')).read_text())
    back=parts['Hair']['back']
    V={}
    for loc,el,az in [('apex',90,0),('upper_rear',60,180),('back',0,180)]:
        i,j=int(el*2+164),az+180
        p=G['orig']+G['head'][i,j]*G['rays'][i,j]
        q=p+g[i,j]*1255/1700*G['rays'][i,j]
        V[loc]=dict(mm=round(float(g[i,j]),4),elevation=el,azimuth=az,head=p[1:].tolist(),hair=q[1:].tolist())
    V.update(rear_min_median_max_mm=np.round(np.percentile(g[mask],[0,50,100]),4).tolist(),
             nape_to_shoulder_depth_change_mm=round(back['250']-back['175'],3),
             tail_return_500_640_mm=round(back['500']-back['640'],3),
             rear_profile_frame_units='Depth from the reference origin to the furthest rear hair polygon in each horizontal slice. Slice index increases downward, 1 index = 1.3546 mm.',profile_depth_mm=back)
    print(name,{k:(v['mm'] if isinstance(v,dict) else v) for k,v in V.items() if k not in ['profile_depth_mm','rear_profile_frame_units']})
    S[name]=V
(qa/'fit.json').write_text(json.dumps(S,indent=2))
from data import raw,edges
v,q,l=raw('Hair')
x,y,d=v.T
v=np.c_[x*627,941.5+627*y,8+(d-.071)*627]
ev=np.array(list(edges(q)))
z0=1282
depth={}
for h in S['v3']['profile_depth_mm']:
    height=z0-int(h)
    T=ev[(v[ev[:,0],1]<height)!=(v[ev[:,1],1]<height)]
    a,b=v[T[:,0]],v[T[:,1]]
    P=a+(b-a)*((height-a[:,1])/(b[:,1]-a[:,1]))[:,None]
    depth[h]=float(-P[:,2].min()*1700/1255)
S['T3']=dict(description='Original unmodified OBJ. Reference dimensions before fitting. Uniform scale to 627 reference units, with crown at frame row 28, and horizontal recentering for presentation only.',
            nape_to_shoulder_depth_change_mm=round(depth['250']-depth['175'],3),tail_return_500_640_mm=round(depth['500']-depth['640'],3),profile_depth_mm=depth)
S['stations_in_blender_z_m']={h:(1282-int(h))*1.7/1255 for h in depth}
print('Meshy profile',S['T3']['nape_to_shoulder_depth_change_mm'],S['T3']['tail_return_500_640_mm'])
(qa/'fit.json').write_text(json.dumps(S,indent=2))
