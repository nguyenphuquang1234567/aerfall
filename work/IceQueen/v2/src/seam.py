from start import *
def band(v):
    x,z,d=v.T
    return np.hypot(x,(d-6)*.96)
def angle(v):
    x,z,d=v.T
    return np.arctan2(x,d-6)
def cut(v,q,p,r):
    cen=v[q].mean(1);x,z,d=cen.T
    if p=='Head': rm=(band(cen)<r)&(z<1095)
    else:rm=(band(cen)<24.5)&(z>r)
    a=q[rm]
    boundary=edges(list(map(tuple,a.tolist())))
    border=[e for e,n in boundary.items() if n==1]
    chain=defaultdict(list)
    for i,j in border:chain[i].append(j);chain[j].append(i)
    if not all(len(s)==2 for s in chain.values()):return None
    ring=[border[0][0]]
    while True:
        y=chain[ring[-1]]
        x=y[0] if len(ring)==1 or y[0]!=ring[-2] else y[1]
        if x==ring[0]:break
        ring.append(x)
    if len(ring)!=len(border):return None
    ring=np.array(ring)
    a=angle(v[ring])
    if np.angle(np.exp(1j*(np.roll(a,-1)-a))).mean()<0:ring=ring[::-1]
    return rm,ring
def diag(p):
    v,q,l=read(p)
    for r in (np.arange(28,40,.5) if p=='Head' else np.arange(1053,1067)):
        t=cut(v,q,p,r)
        if t is None:continue
        rm,ids=t
        a=angle(v[ids]);C=band(v[ids])
        print('r',r,'n',len(ids),'del',rm.sum(),'rad',np.round([C.min(),C.max()],1),'z',np.round([v[ids,1].min(),v[ids,1].max()],1),'neg',sum(np.angle(np.exp(1j*(np.roll(a,-1)-a)))<.01))
        if (p=='Head' and r==32) or (p=='Body' and r==1060):
            print(np.c_[ids,v[ids],np.round(np.degrees(a),1),C].round(2))
if __name__=='__main__':
    for p in ['Body','Head']:diag(p)

from budgetfix import trim,store
from scipy.ndimage import gaussian_filter1d as blur
from scipy.spatial import cKDTree
from scipy.interpolate import CubicSpline
def linked(upper,lower):
    return np.c_[lower,np.roll(lower,-1),np.roll(upper,-1),upper]
def transit(fine,coarse,up):
    assert len(fine)==len(coarse)*2
    faces=[]
    for i in range(0,len(coarse),2):
        a,b,c,d,e=(fine[(2*i+j)%len(fine)] for j in range(5))
        x,y,z=(coarse[(i+j)%len(coarse)] for j in range(3))
        faces.extend([(x,y,b,a),(b,y,d,c),(y,z,e,d)])
    ret=np.array(faces)
    return ret if up else ret[:,::-1]
def join(ph,z0,rx,rz):
    return np.c_[np.sin(ph)*rx,z0,6+np.cos(ph)*rz]
def geom(ph,t):
    ang=np.abs(np.angle(np.exp(1j*ph)))
    deg=np.degrees(ang)
    cap=curve(deg,[(0,1066.15),(15,1067.25),(30,1069.4),(45,1073.6),(60,1078.65),(75,1083.25),(90,1086.4),(105,1087.75),(130,1087.65),(180,1086.94)])
    slope=curve(deg,[(0,-.28),(20,-.22),(35,-.1),(48,.05),(65,.33),(87,.77),(110,.83),(140,.85),(180,.93)])
    h=1060.65+9.3*(1-np.cos(ang))*.5+2.0*np.sin(ang)**2
    endr=18.45-1.0*np.cos(ang)+.15*np.cos(ang*2)
    rc=33.5
    w=1-t
    A=join(ph,cap,rc,rc/.96)
    B=join(ph,cap-6.7*slope,rc-6.7,(rc-6.7)/.96)
    C=join(ph,h+6.9,endr-.55,(endr-.55)/.96)
    D=join(ph,h,endr,endr/.96)
    return A*(w**3)[:,None]+B*(3*w*w*t)[:,None]+C*(3*w*t*t)[:,None]+D*(t**3)[:,None]
def mesh_arrays(p):
    v,q,l=read(p)
    ishead=p=='Head'
    rm,k=cut(v,q,p,33.5 if ishead else 1061)
    k=np.roll(k,-np.argmin(abs(angle(v[k]))))
    assert len(k)==(96 if ishead else 24)
    v0=v.copy()
    q=q[~rm]
    n0=len(v)
    def add(pts):
        nonlocal v,l
        idx=np.arange(len(v),len(v)+len(pts))
        v=np.r_[v,pts]
        l=np.r_[l,np.zeros(len(idx),int)]
        return idx
    def append(f):
        nonlocal q
        q=np.vstack((q,f))
    a=np.arange(48)*np.pi/24
    m=geom(a,np.ones(48))
    if ishead:
        ang=np.unwrap(angle(v[k]))
        g=ang-np.arange(96)*np.pi/48
        ang=blur(g,2.5,mode='wrap')+np.arange(96)*np.pi/48
        # Closely follow the old jaw, easing outward through the first few rings.
        ctr=np.arange(96)*np.pi/48
        t1=np.full(96,.15)
        t1[2::4]-=.051
        r1=add(geom(.86*ang+.14*ctr,t1))
        t2=np.full(48,.295)
        t2[1::2]+=.021
        r2=add(geom(a+.69*(ang[::2]-a),t2))
        append(linked(k,r1))
        append(transit(r1,r2,True))
        for t in [.398,.500,.600,.696,.781,.858,.93,1.]:
            r=add(geom(a+(ang[::2]-a)*max(0,1.-t/.94),np.full(48,t)))
            append(linked(r2,r));r2=r
        seam=r2
    else:
        ph=a[::2].copy()
        rad=18.7-.92*np.cos(ph)+.24*np.cos(2*ph)
        radial=join(ph,m[::2,1]-7.95,rad,rad/.96)
        # Preserve the fit just inside the decorative collar.
        radial[:,1]=np.maximum(radial[:,1],1056.05)
        radial[:,1]+=.65*(np.arange(24)%2)
        v[k]=radial
        soft=m.copy()
        soft[:,1]=(radial[:,1].repeat(2)+m[:,1])*.5
        soft[1::2,1]=.5*(soft[::2,1]+np.roll(soft[::2,1],-1))
        soft[2::4,1]+=.94
        soft[:,0]*=1.007
        r=add(soft)
        seam=add(m)
        append(transit(r,k,True))
        append(linked(seam,r))
    used=np.unique(q)
    renum=np.full(len(v),-1,int);renum[used]=np.arange(len(used))
    v,q,l,k,seam=v[used],renum[q],l[used],renum[k],renum[seam]
    # Relax only the neighboring vertices. Hold the common ring fixed.
    M,D,s,N,sc,bd=edgegeom(v,q)
    if ishead:
        x,z,d=v.T
        r=band(v)
        wt=smooth(r,49,35)*smooth(z,1102,1091)
        wt[used>=n0]=.128
        wt[k]=1.0
        wt[(z>1097)|(l!=0)]=0
    else:
        wt=np.zeros(len(v))
        wt[k]=.38;wt[used>=n0]=.5
    wt[seam]=0.
    for j in range(10):
        delta=M@v-v
        v+=wt[:,None]*delta*.44
    sset=np.where(wt>0)[0]
    print('seam region',p,len(k),len(seam),len(v),len(q),'minq',np.min(quality(v[q[np.isin(q,sset).any(1)]])))
    # Preserve both the count and position of the common edge while removing excess faces in hidden areas.
    v,q,l=trim(p,v,q,l)
    return v,q,l,m
def run():
    both=[mesh_arrays(p) for p in ['Head','Body']]
    for p,(v,q,l,m) in zip(['Head','Body'],both):
        mask=quality(v[q])
        print('worst',mask.min(),v[q[mask.argmin()]].mean(0))
        dist,k=cKDTree(v).query(m)
        print('seam distance',dist.max())
        np.save(root/'qa'/f'{p}_seam.npy',k)
        store(p,v,q,l)
