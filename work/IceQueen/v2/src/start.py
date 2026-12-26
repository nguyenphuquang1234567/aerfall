import sys,pathlib
root=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root.parent/'src'))
from sections import *
from fair import *
def read(p):
    ob=root.parent/'parts'/f'{p}.obj'
    v,f=readobj(ob)
    return v*(1255/1.70),np.array(f),np.load(root.parent/'qa/polished'/f'{p}.npy')
def limits(v):return np.round(v.min(0),1),np.round(v.max(0),1)
def scan(p):
    v,q,l=read(p)
    M,D,sa,N,sc,bd=edgegeom(v,q)
    print(p,len(v),len(q))
    for i,n in C.Counter(l).most_common():
        if p=='Body' and v[l==i,1].max()<985:continue
        print('%2d : %4d (%4d)'%(i,n,bd[l==i].sum()),*limits(v[l==i]))
    if p=='Hair':return
    print('boundaries by location')
    e,c,_,_=icount(q)
    a=e[c==1]; lab=comp(len(v),map(tuple,a.tolist()))
    for i,n in C.Counter(lab[bd]).most_common():
        m=lab==i
        if v[m,1].max()<1014:continue
        if p=='Head' and v[m,1].min()>1100:continue
        print('boundary',l[m][0],n,*limits(v[m]))
    for h in ([170,174,178,181,185,190,195,200,205,210,215,220] if p=='Head' else [185,189,195,200,205,210,215,218,220,222,225,231,234,241,248,255,265]):
        items=contours(v,q,l,h)
        print(h,' '.join('%d:[%d to %d, depth %d:%d, n%d]'%(l[next(iter(k))[0]],pts[:,0].min(),pts[:,0].max(),pts[:,2].min(),pts[:,2].max(),len(pts)) for (x,_,d),(w,_,t),k,pts in items if abs(x)<45))
if __name__=='__main__':
 for p in ['Head','Body','Hair']:scan(p)
