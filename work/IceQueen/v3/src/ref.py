from pathlib import Path
import numpy as np,struct,io
home=Path(__file__).resolve().parents[1]
def reference():
    file=next(Path('~/Downloads/Model').expanduser().glob('*.pmx'))
    s=io.BytesIO(file.read_bytes())
    def one(f='i'):
        return struct.unpack('<'+f,s.read(struct.calcsize('<'+f)))[0]
    assert s.read(4)==b'PMX '
    s.seek(4,1)
    enc,ex,vw,tw,mw,bw,_,_=s.read(one('B'))
    def txt():return s.read(one()).decode('utf-8' if enc else 'utf-16-le')
    for _ in range(4):txt()
    xyz=np.empty((one(),3))
    for i in range(len(xyz)):
        xyz[i]=struct.unpack('<fff',s.read(12))
        s.seek(20+16*ex,1)
        s.seek((bw,2*bw+4,4*bw+16,2*bw+40,4*bw+16)[one('B')]+4,1)
    n=one()
    tris=np.frombuffer(s.read(n*vw),dtype=f'<u{vw}').reshape(-1,3)
    textures=[txt() for _ in range(one())]+['-']
    groups=[];start=0
    for i in range(one()):
        label,en=txt(),txt()
        s.seek(4*(4+4+3+5)+1,1)
        idx=int.from_bytes(s.read(tw),'little',signed=True)
        s.seek(tw+1,1)
        s.seek(1 if one('B') else tw,1)
        txt()
        end=start+one()//3
        groups.append((label,textures[idx],tris[start:end].astype(int)))
        start=end
    return xyz*np.array([1,1,-1.]),groups
if __name__=='__main__':
    V,G=reference()
    for i,(name,tex,f) in enumerate(G):
        if not len(f):continue
        p=V[f.flatten()]
        if i<10 or 'Hair' in tex or 'Bangs' in tex or 'hair' in tex:
            print(i,name,tex[-16:],len(f),p.min(0).round(3),p.max(0).round(3))
