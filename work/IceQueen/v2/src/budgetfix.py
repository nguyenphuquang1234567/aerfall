from start import *
import inspect
# Use the same geometry and normal change cost as the original retopology, on selected areas only.
src=inspect.getsource(simplify).replace('def simplify(v,q,lab,target):','def reduce(v,q,lab,target,allowed):')
src=src.replace('I=np.where(cand)[0]', 'cand &= allowed(v,lab)[quads].all(1)\n        I=np.where(cand)[0]')
src=src.replace('cost[worst(-q1)>.001]+=10','cost[worst(.11-q1)>.001]+=10')
exec(src)
def trim(p,v,q,l):
    def region(v,l):
        x,z,d=v.T
        if p=='Head':return (z>1172)&(l==0)
        if p=='Body':return (z<874)&(l==0)&(d<0)&(abs(x)<212)
        if p=='Hair':return (z>990)&(d<15)&(l==1)&(abs(x)<128)
    if len(q)>15000:v,q,l=reduce(v,q,l,15000,region)
    assert len(q)==15000,len(q)
    return v,q,l
def store(p,v,q,l):
    q=np.asarray(q)
    assert np.isfinite(v).all()
    assert len(np.unique(np.sort(q,axis=1),axis=0))==len(q)
    assert icount(q)[1].max()==2
    out=root/'qa'/'geo';out.mkdir(exist_ok=True)
    writeobj(out/(p+'.obj'),v,q)
    np.save(out/(p+'.npy'),l)
    print(p,len(v),len(q),quad_metrics(v,q))
