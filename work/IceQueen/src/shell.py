from refine import *
from scipy.spatial import ConvexHull
def cage():
    V,F,L=load('Head','seated')
    h=ConvexHull(V[L==0]); print('Head facets',len(h.equations))
    return h.equations
def gap(planes,w):
    N=planes[:,:3];bias=planes[:,3]; d=[];n=[]
    for i in range(0,len(w),300):
        p=w[i:i+300]@N.T+bias[None]
        k=p.argmax(1)
        d.extend(p.max(1));n.extend(N[k])
    return np.array(d),np.array(n)
if __name__=='__main__':
 V,F,L=load('Hair','seated');P=cage()
 s=V[:,1]>1050;d,n=gap(P,V[s])
 X=V[s];K=L[s]
 print('penetration',C.Counter(K[d<0]),np.percentile(d[d<0],[0,5,25,50,90]))
 for z in range(1070,1250,20):
    m=(d<0)&(X[:,1]>z)&(X[:,1]<=z+20)
    if m.any():print(z,'worst',X[m][d[m].argmin()].round(2),'normal',n[m][d[m].argmin()].round(2),d[m].min().round(2))
def warp():
    from scipy.sparse.linalg import factorized
    from scipy.sparse import eye
    V,Q,L=load('Hair','seated')
    plate=cage()
    orig=V.copy()
    M,D,ss,N,sc,bd=edgegeom(V,Q)
    lap=eye(len(V))-M
    # Keep the outer surface and the locks' section while opening the inner cap around ears.
    q=(orig[:,1]>1048)&(L==1)
    ids=np.where(q)[0]
    d,n=gap(plate,V[ids])
    margin=.95
    for iteration in range(7):
        gap0,nn=gap(plate,V[ids])
        inside=gap0<margin
        off=np.zeros_like(V)
        src=ids[inside]
        if not len(src):break
        nn=nn[inside]
        # Favor a lateral rather than downward displacement over each ear.
        c=orig[src]
        wx=smooth(abs(c[:,0]),33,54)*smooth(c[:,1],1090,1115)*smooth(c[:,1],1210,1180)
        delta=nn.copy()
        delta[:,1]*=1.-.85*wx
        delta[:,0]+=.5*wx*np.sign(c[:,0])
        delta=unit(delta)
        off[src]=delta*((margin-gap0[inside])/np.maximum(.5,dot(nn,delta)))[:,None]
        pin=np.zeros(len(V));pin[src]=1
        k=np.full(len(V),.065)
        k[ids]=.015+.082*smooth(d,6,23)
        A=diags(k+pin)+15.0*(lap.T@lap)
        solve=factorized(A.tocsc())
        change=solve(off)
        V+=change
        print('fitting',len(src),gap0.min(),norm(change).max())
    print('max move',norm(V-orig).max(),quad_metrics(V,Q))
    V=optimize(V,Q,L,'Hair')
    save('Hair',V,Q,L,'cap')
    for p in ['Body','Head']:save(p,*load(p,'seated'),'cap')
if __name__=='__main__':warp()
