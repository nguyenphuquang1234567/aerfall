"""Utilities for Veyra's single-primitive GLBs. Preserve authored animation, bind and material bytes."""
from pathlib import Path
import copy, json, struct, sys
import numpy as np
from scipy.spatial.transform import Rotation

DIR = Path(__file__).resolve().parents[1]
ROOT = DIR.parents[1]
TMP = ROOT / 'work/record/veyra-repair'
OUT, QA = DIR/'output', DIR/'qa'
for folder in [TMP, OUT, QA]:
    folder.mkdir(exist_ok=True,parents=True)
sys.path.insert(0, str(DIR.parent/'veyra-2k/src'))
from geometry import glb, labels

BASE = DIR.parent/'meshy/veyra/veyra-base.glb'
ANIM = DIR.parent/'veyra-texture/result/Veyra-Animated.glb'
GAME = DIR.parent/'veyra-texture/result/Veyra.glb'
TYPES={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}
DIMS={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}

def pad(b,f=b'\0'):
    return b+f*(-len(b)%4)

class Asset:
    def __init__(self,path):
        self.j,self.d=glb(path)
        self.mesh=self.j['meshes'][0]
        self.prim=self.mesh['primitives'][0]
        self.attrs={k:self.read(v) for k,v in self.prim['attributes'].items()}
        self.p=self.attrs['POSITION']
        self.tri=self.read(self.prim['indices']).reshape(-1,3)
        self.nodes=self.j['nodes']
        if 'skins' in self.j:
            self.skin=self.j['skins'][0]
            self.bones=[self.nodes[i]['name'] for i in self.skin['joints']]
            self.inv=self.read(self.skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
    def read(self,i):
        a=self.j['accessors'][i]; b=self.j['bufferViews'][a['bufferView']]
        dtype=np.dtype(TYPES[a['componentType']]);n=DIMS[a['type']]
        return np.ndarray((a['count'],n),dtype,self.d,b.get('byteOffset',0)+a.get('byteOffset',0),
                          strides=(b.get('byteStride',n*dtype.itemsize),dtype.itemsize))
    def view(self,i):
        v=self.j['bufferViews'][i]; k=v.get('byteOffset',0)
        return self.d[k:k+v['byteLength']]
    def write(self,dest,attrs,tri):
        # Only replace geometry views. Don't re-sample a single curve or recompress the image.
        j=copy.deepcopy(self.j);m=j['meshes'][0];pr=m['primitives'][0]
        geometry=set([pr['indices'],*pr['attributes'].values()])
        views={j['accessors'][i]['bufferView'] for i in geometry}
        assert not any(a['bufferView'] in views for i,a in enumerate(j['accessors']) if i not in geometry)
        assert not any(im['bufferView'] in views for im in j['images'])
        blocks=[self.view(i) if i not in views else b'' for i in range(len(j['bufferViews']))]
        def write_array(i,arr,target):
            a=j['accessors'][i];v=a['bufferView']
            # A tightly packed accessor gets its own view to avoid ambiguous byte strides.
            if blocks[v]:
                v=a['bufferView']=len(blocks)
                blocks.append(b'')
                j['bufferViews'].append({})
            j['bufferViews'][v]=dict(buffer=0,target=target)
            arr=np.asarray(arr,dtype=TYPES[a['componentType']]).reshape(-1,DIMS[a['type']])
            a.update(count=len(arr),byteOffset=len(blocks[v]))
            blocks[v]=pad(blocks[v]+arr.tobytes())
            if 'min' in a or 'max' in a:
                a.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
        for key,i in pr['attributes'].items():
            write_array(i,attrs[key],34962)
        if tri.max()>=65535:
            j['accessors'][pr['indices']]['componentType']=5125
        write_array(pr['indices'],tri,34963)
        data=bytearray()
        for view,block in zip(j['bufferViews'],blocks):
            assert len(block)
            view.update(byteOffset=len(data),byteLength=len(block))
            data+=pad(block)
        j['buffers'][0]['byteLength']=len(data)
        doc=pad(json.dumps(j,ensure_ascii=False,separators=(',',':')).encode(),b' ')
        dest.write_bytes(struct.pack('<4s4I',b'glTF',2,len(doc)+len(data)+28,len(doc),0x4e4f534a)+doc+
                         struct.pack('<I4s',len(data),b'BIN\0')+data)
        check=Asset(dest)
        for key in ('animations','skins','nodes','scenes','materials','images','textures','samplers'):
            assert check.j.get(key)==self.j.get(key),key
        for i,block in enumerate(blocks[:len(self.j['bufferViews'])]):
            if i not in views:
                assert check.view(i)==self.view(i)
        assert np.array_equal(tri,check.tri)
        for k in attrs:
            assert np.array_equal(attrs[k],check.attrs[k]),k
    def clips(self):
        # glTF: T * R * S, then parent-world, then the inverse bind matrix.
        parents={ch:i for i,n in enumerate(self.nodes) for ch in n.get('children',[])}
        for clip in self.j['animations']:
            tracks={};times=None
            for ch in clip['channels']:
                sampler=clip['samplers'][ch['sampler']]
                t=self.read(sampler['input']).ravel()
                if times is None: times=t
                assert np.array_equal(t,times) and sampler.get('interpolation','LINEAR')=='LINEAR'
                target=ch['target']
                tracks[target['node'],target['path']]=self.read(sampler['output'])
            world={}
            def transform(i):
                if i in world: return world[i]
                node=self.nodes[i]
                assert 'matrix' not in node and node.get('scale',[1,1,1])==[1,1,1]
                m=np.tile(np.eye(4),(len(times),1,1))
                m[:,:3,:3]=Rotation.from_quat(tracks.get((i,'rotation'),node.get('rotation',[0,0,0,1]))).as_matrix()
                m[:,:3,3]=tracks.get((i,'translation'),node.get('translation',[0,0,0]))
                world[i]=transform(parents[i])@m if i in parents else m
                return world[i]
            yield clip['name'],np.stack([transform(i) for i in self.skin['joints']],axis=1)@self.inv

def skin(attrs,mats,index):
    pos=attrs['POSITION'][index]
    j=attrs['JOINTS_0'][index]
    w=attrs['WEIGHTS_0'][index]
    points=np.c_[pos,np.ones(len(pos))]
    out=np.zeros((len(mats),len(pos),3))
    for k in range(4):
        for b in np.unique(j[w[:,k]>0,k]):
            use=(j[:,k]==b)&(w[:,k]>0)
            out[:,use]+=np.einsum('fij,nj->fni',mats[:,b,:3,:],points[use]*w[use,k,None])
    return out

if __name__=='__main__':
    model=Asset(ANIM)
    frames=list(model.clips())
    mats=np.vstack([m for _,m in frames])
    print(mats.shape)
    for side in ['Left','Right']:
        def rot(name): return mats[:,model.bones.index(side+name),:3,:3]
        for a,b in (('Arm','ForeArm'),('Arm','Arm'),('ForeArm','Cuff'),('ForeArm','Hand')):
            A=rot(a) if a!=b else mats[:,model.bones.index('Spine'),:3,:3]
            R=A.transpose(0,2,1)@rot(b)
            print(side,a,b,'degrees incl twist, bend')
            for f in (Rotation.from_matrix(R).magnitude(),np.arccos(np.clip(R[:,0,0],-1,1))):
                print(np.rad2deg(np.percentile(f,[0,50,90,99,100])).round(1),np.argmax(f))
    np.save(TMP/'matrices.npy',mats)
