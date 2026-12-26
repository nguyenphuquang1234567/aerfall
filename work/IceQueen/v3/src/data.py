from pathlib import Path
import sys
base=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base.parent/'src'))
from fair import *
from sections import *
def read(name):
    old=base.parent/'v2'
    v,q=readobj(old/'parts'/(name+'.obj'))
    l=np.load(old/'qa'/'geo'/(name+'.npy'))
    assert len(v)==len(l)
    return v*1255/1.7,np.asarray(q),l
def cut(v,q,h):
    y=1282-v[:,1]
    ee=np.array(list(edges([tuple(a) for a in q.tolist()])))
    def at(ytest):
        t=ee[(y[ee[:,0]]>ytest)!=(y[ee[:,1]]>ytest)]
        a,b=t.T
        return v[a]+(v[b]-v[a])*((ytest-y[a])/(y[b]-y[a]))[:,None]
    return [at(s) for s in h]
if __name__=='__main__':
    h=np.array([155,195,216,240,258,276,300,325,350,375,400,425,450,475,500,525,550,575,600,620,640])
    a,f,l=raw('Hair')
    f,a=np.asarray([list(r) if len(r)==4 else list(r)+[r[-1]] for r in f]),a.copy()
    x,u,d=a.T
    a=np.c_[x*627,1282-(27+(.5-u)*627),8+(d-.071)*627]
    v,q,k=read('Hair')
    b,bq,bk=read('Body')
    print('z, raw depth, v2 depth, dress depth within x=150 and x=300')
    for i,A,V,B in zip(h,cut(a,f,h),cut(v,q,h),cut(b,bq,h)):
        print(i,end=' ')
        for G in [A,V]:
            ids=G[G[:,2]<(35 if i<420 else 200),2]
            if len(ids):print(' '.join(str(t) for t in np.rint(np.percentile(ids,[0,25,50,75,100])).astype(int)),end=' | ')
        print(*[round(min(B[abs(B[:,0])<j,2],default=-1)) for j in [80,130,200,300]])
