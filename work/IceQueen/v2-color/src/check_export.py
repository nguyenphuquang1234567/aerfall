from atlas import *
from collections import Counter
import struct,hashlib
def cmp_tri(arr,ref):
 # Quantize vertices equally in Blender and glTF and compare every face independent of primitive order.
 def key(v):
    vv=v.view('V'+str(v.dtype.itemsize*3)).reshape(-1,3)
    return np.sort(np.ascontiguousarray(vv),axis=1).copy().view('V'+str(v.dtype.itemsize*9)).reshape(-1)
 return np.array_equal(np.sort(key(arr)),np.sort(key(ref)))
def check(path):
 glb=path.read_bytes()
 magic,ver,size,n,kind=struct.unpack_from('<4sIII4s',glb)
 assert ver==2 and size==len(glb) and kind==b'JSON' and magic==b'glTF'
 meta=json.loads(glb[20:20+n]);buf=glb[n+28:]
 def slice_view(v):
    view=meta['bufferViews'][v]
    a=view.get('byteOffset',0)
    return buf[a:a+view['byteLength']]
 def attr(a):
    o=meta['accessors'][a]
    size={'VEC3':3,'VEC2':2,'SCALAR':1}[o['type']]
    return np.frombuffer(slice_view(o['bufferView']),dtype={5126:'<f4',5125:'<u4',5123:'<u2'}[o['componentType']],offset=o.get('byteOffset',0)).reshape(-1,size)
 names=['Body','Head']+([] if 'NoHair' in path.name else ['Hair'])
 assert len(meta['images'])==len(meta['materials'])==len(meta['meshes'])==len(names)
 result={}
 for obj in meta['meshes']:
    name=obj['name'];assert name in names
    m=Mesh(name)
    tri=obj['primitives'][0]
    assert len(obj['primitives'])==1 and tri.get('mode',4)==4
    material=meta['materials'][tri['material']]
    assert material['doubleSided'] and 'KHR_materials_unlit' in material['extensions']
    image=meta['images'][meta['textures'][material['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]
    raw=slice_view(image['bufferView'])
    assert raw==(P/'textures'/('IceQueen_'+name+'.png')).read_bytes()
    idx=attr(tri['indices']).reshape(-1,3)
    assert len(idx)==30000
    v=attr(tri['attributes']['POSITION'])
    ref=(np.load(P/'cache'/(name+'.npz'))['v']*(1.7/1255.)).astype('f')
    assert cmp_tri(np.ascontiguousarray(v[idx]+0.),np.ascontiguousarray(ref[m.tri]+0.))
    uv=attr(tri['attributes']['TEXCOORD_0'])
    uv0=np.load(P/'cache'/(name+'-uv.npz'))['uv']
    refuv=uv0[m.t].astype('d')
    flipped=np.float32([1,-1])*uv[idx]+np.float32([0,1])
    assert uv.min()>0 and uv.max()<1
    assert abs(np.sort(flipped.mean(1)[:,0])-np.sort(refuv.mean(1)[:,0])).max()<1e-6
    assert np.max(abs(np.sort(flipped.mean(1)[:,1])-np.sort(refuv.mean(1)[:,1])))<1e-6
    fin=np.concatenate([v[idx],flipped],axis=2).reshape(-1,5)
    from scipy.spatial import cKDTree
    diff=cKDTree(np.concatenate([ref[m.tri],refuv],axis=2).reshape(-1,5)).query(fin,k=1)[0].max()
    assert diff<1.e-6
    result[name]={'triangles':len(idx),'mesh_matches_blend':True,'uv_max_error':float(diff),'png_sha256':hashlib.sha256(raw).hexdigest(),'unlit':True,'two_sided':True}
    print(name,len(idx),image['name'],round(float(diff),10))
 return result
if __name__=='__main__':
 glbs={f.name:check(f) for f in P.glob('IceQueen-v2-Color*.glb')}
 assert len(glbs)==2
 report(P/'qa/glb.json',glbs)
 proof={}
 for name in ['Head','Body','Hair']:
    m=Mesh(name);uv=np.load(P/'cache'/(name+'-uv.npz'))['uv']
    u=uv[m.t]
    proof[name]=dict(uv_overlaps=int(len(overlap(u))),uv_zero=int((det2(u)==0).sum()),uv_inverted=int((det2(u)<0).sum()))
    print(name,proof[name]);assert not any(proof[name].values())
 report(P/'qa/uv.json',proof)
