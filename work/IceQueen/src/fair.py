from budget import *
from scipy.sparse import csr_matrix,diags
from scipy.optimize import minimize
def edgegeom(v,q):
    E,c,deg,bd=icount(q)
    a,b=E.T
    el=norm(v[a]-v[b])
    w=1/np.maximum(el,1e-6)**.7
    p=v[q]
    normals=unit(np.cross(p[:,2]-p[:,0],p[:,3]-p[:,1]))
    mean=np.zeros_like(v)
    for j in range(4): np.add.at(mean,q[:,j],normals)
    s=np.clip(norm(mean)/np.maximum(1,np.bincount(q.ravel())),0,1)
    normal=unit(mean)
    M=csr_matrix((w,(a,b)),shape=(len(v),)*2)
    M=M+M.T
    M=diags(1./np.maximum(M.sum(1).A1,1e-8))@M
    D=csr_matrix((w*(c==1),(a,b)),shape=(len(v),)*2)
    D=D+D.T
    D=diags(1./np.maximum(D.sum(1).A1,1e-8))@D
    sc=np.bincount(E.ravel(),np.repeat(el,2))/np.maximum(deg,1)
    return M,D,s,normal,sc,bd
def relax(v,q,k,p):
    # Feature-aware Taubin smoothing. Average along a boundary, never across it.
    M,D,s,N,sc,bd=edgegeom(v,q)
    w=(smooth(s,.56,.98)*.8+.20)
    w[bd]=.57
    if p=='Hair':
        w[np.isin(k,[2,3,4])]*=.32
        count=9
    elif p=='Head':
        w[(k!=0)]*=.4
        count=4
    else:
        w*=.70
        w[abs(v[:,0])>442]*=.76
        count=3
    start=v.copy()
    for i in range(count):
        for fac in [.56,-.475]:
            dif=M@v-v
            dif[bd]=(D@v-v)[bd]
            v+=fac*w[:,None]*dif
    delta=v-start
    return start+delta*np.minimum(1,(.4*sc)/np.maximum(norm(delta),1e-5))[:,None]
def optimize(v,q,k,p):
    M,D,s,N,sc,bd=edgegeom(v,q)
    v0=v.copy()
    # Prefer tangential motion, and strongly anchor silhouettes and folded fabric.
    size=sc[:,None]
    sharp=(1-s)**.7
    wt=(.024+sharp*.17+.1*bd)[:,None]
    B=(.36+sharp*.48)[:,None]
    if p=='Hair':B*=.63
    for stage in range(3):
        # Include all corners of any skewed quad plus one ring.
        qtarget=[.36,.23,.135][stage]
        xmin=[.48,.29,.17][stage]
        subset=(quality(v[q])<xmin)
        if not subset.any():break
        idx=np.unique(q[subset])
        qi=q[np.isin(q,idx).any(1)]
        print(stage,len(idx),len(qi),flush=True)
        fref=v[qi]
        normals=unit(np.cross(fref[:,2]-fref[:,0],fref[:,3]-fref[:,1]))
        normals=normals[:,None,:]
        # Projected, normalized Jacobian bound with a size penalty for slivers.
        delta=.00002*np.mean(sc[qi],axis=1,keepdims=True)**2
        scal=np.maximum(size[idx],1e-5)
        def evaluate(x):
            change=x.reshape(-1,3)
            v[idx]=v0[idx]+change*scal
            geom=v[qi]
            a=np.roll(geom,-1,axis=1)-geom
            b=np.roll(geom,1,axis=1)-geom
            den=dot(a,a)+dot(b,b)+delta
            jac=2*dot(np.cross(a,b),normals)/den
            err=np.minimum(jac-qtarget,0)
            u=dot(change,N[idx])[:,None]
            mult=[1.,3.,8.][stage]
            loss=mult*(err**2).sum()+(wt[idx]*change**2).sum()+(B[idx]*u**2).sum()
            coeff=(mult*4*err/den)[...,None]
            ga=coeff*(np.cross(b,normals)-a*jac[...,None])
            gb=coeff*(np.cross(normals,a)-b*jac[...,None])
            gf=np.roll(ga,1,axis=1)+np.roll(gb,-1,axis=1)-ga-gb
            grad=np.zeros_like(v)
            np.add.at(grad,qi.ravel(),gf.reshape(-1,3))
            return loss,(grad[idx]*scal+2*wt[idx]*change+2*B[idx]*N[idx]*u).ravel()
        initial=((v[idx]-v0[idx])/scal).ravel()
        m=minimize(evaluate,initial,method='L-BFGS-B',jac=True,options={'maxiter':45,'ftol':1e-10})
        evaluate(m.x)
    return v
def run(p):
    v,q,k=load(p,'budget')
    start=v.copy()
    v=relax(v,q,k,p)
    v=optimize(v,q,k,p)
    print('movement',np.percentile(norm(v-start),[50,90,99,100]),flush=True)
    if p=='Body':v[:,1]-=v[:,1].min()
    print(p,quad_metrics(v,q),flush=True)
    save(p,v,q,k,'quad')
if __name__=='__main__':
 for p in sys.argv[1:] or ['Hair','Head','Body']:run(p)
