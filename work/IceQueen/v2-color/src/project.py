from atlasmap import *
import scipy.sparse as sp
from scipy.sparse.linalg import spsolve
@njit(cache=True)
def accumulate(fids,sem,pos,nor,mat,ids,dp,im,cf,quality,mode,ix,acc,weight,eligible):
 H,W=ids.shape
 for j in range(len(pos)):
    f=fids[j]
    if not eligible[f]:continue
    x,y,z=pos[j];a=abs(x);h=1282-y
    mirror=1.
    if mode==3 and x<0:x=-x;mirror=-1.
    u=mat[0,0]*x+mat[0,1]*y+mat[0,2]*z+mat[0,3]
    v=mat[1,0]*x+mat[1,1]*y+mat[1,2]*z+mat[1,3]
    if u<1 or v<1 or u>=W-2 or v>=H-2:continue
    depth=mat[2,0]*x+mat[2,1]*y+mat[2,2]*z+mat[2,3]
    nx,ny,nz=nor[j]
    signed=nx*mirror*mat[2,0]+ny*mat[2,1]+nz*mat[2,2]
    angle=abs(signed)
    U,V=int(u+.5),int(v+.5)
    k=ids[V,U]
    lab=sem[f]
    if k<0:continue
    duplicate=mode==2 and abs(mat[2,0])>.998 and h>1010 and a<108 and lab in (12,34,16,36,18,37,20,41) and sem[k] in (12,34,16,36,18,37,20,41)
    if not duplicate and mode!=3 and sem[k]!=lab:continue
    if mode==3 and (lab==0)!=(sem[k]==0):continue
    diff=abs(depth-dp[V,U])
    limit=(.83/(.21+.79*angle)) if mode!=3 or mirror==1 else (2.6/(.27+.73*angle))
    occ=1.
    if k!=f and not duplicate:
        if diff>limit:continue
        occ=1.-.76*(diff/limit)**2
    q=quality
    if duplicate:
        # Both boots share the same sculpt. The occluded medial shaft borrows the matching lateral design.
        if nx*mat[2,0]<0:continue
        q*=1.13
    if mode>=4:
        if z<0 and h<256 and (mat[2,2]>.15 and (ix==0 or signed<0)):continue
        if signed<0 and lab not in (2,3,4):q*=.17
        if mode==4 and ix==1 and z<0 and h<270:q*=1.5
    if mode<=2 and z<-42 and h>421 and lab==0:
        if mat[2,2]>.2 and signed<-.05:q*=.065
        if mat[2,2]<-.9:q*=2.3
    if mode==4: # full hair views
        if h<228:
            if ix==0:q*=.23
            if ix==2 or ix==3:q*=.65
        if ix==1 and z<-25:q*=1.15
    elif mode==5: # four closeups
        q*=min(1.,min(min(v,H-v),min(u,W-u))/100)
        if ix==2 and h>120:q*=.3
    elif mode==1: # body front and rear
        if ix==0:q*=1.12
    elif mode==3 and mirror<0:q*=.88
    if mode==3 and a<205:q*=.55
    if mode==2 and h<345 and a>90:q*=.54
    if mode==1 and a>434 and h<350:q*=.42
    q*=occ*cf[V,U]
    if q<.001:continue
    iu,iv=int(u),int(v)
    du,dv=u-iu,v-iv
    # Favor direct incidence, but keep a dominant motif from the hero views.
    value=(.055+.945*angle*angle)*q
    w=value**2.25
    for n in range(3):
        rgb=(im[iv,iu,n]*(1-du)+im[iv,iu+1,n]*du)*(1-dv)+(im[iv+1,iu,n]*(1-du)+im[iv+1,iu+1,n]*du)*dv
        acc[j,n]+=rgb*w
    weight[j]+=w
def project(m,tab):
 addr,fid,st,pos,nor=tab
 accum=np.zeros_like(pos);ws=np.zeros(len(pos),'f')
 config={'Body':[('key',1,[2.8,1.58]),('angles',2,[.46,.46,.42,.42]),('side',2,[.86,.86]),('sleeve',3,[1.12,.99,1.06,.93])],
         'Hair':[('locks',4,[1.65,1.64,1.05,1.05]),('crown',5,[2.38,1.03,1.06,1.03])]}
 for key,mode,qualities in config[m.name]:
    allow=expose(m,key)
    eligible=allow.copy()
    if key=='sleeve':eligible=~expose(m,'side')
    for i,(c,im) in enumerate(panels(key)):
        ids,bary,dep=m.view(c,allow)
        del bary
        rgb,conf=registered(key,i,c,im,ids,dep)
        accumulate(fid,m.sem,pos,nor,c.matrix(),ids,dep,rgb,conf,qualities[i],mode,i,accum,ws,eligible)
        del ids,rgb,conf,dep,im
        gc.collect()
 print('coverage',np.mean(ws>1e-6),np.mean(ws>.001),flush=True)
 accum/=np.maximum(1.e-12,ws[:,None])
 np.savez(P/'cache'/(m.name+'-raw.npz'),rgb=accum,w=ws)
 return accum,ws
@njit(cache=True)
def sum_v(tri,fid,st,good,rgb,total):
 for j in range(len(fid)):
    f=fid[j];s,t=st[j]
    for k in range(3):
        i=tri[f,k];wi=good[j]*(1-s-t if k==0 else (s if k==1 else t))
        for c in range(3):total[i,c]+=rgb[j,c]*wi
        total[i,3]+=wi
@njit(cache=True)
def spread(tri,fid,st,rgb,fade,field):
 for j in range(len(fid)):
    f=fid[j];s,t=st[j]
    if fade[j]>=1:continue
    a,b,d=tri[f]
    for c in range(3):
        fallback=(1-s-t)*field[a,c]+s*field[b,c]+t*field[d,c]
        rgb[j,c]=rgb[j,c]*fade[j]+fallback*(1-fade[j])
def recover(m,tab,rgb,ws):
 addr,fid,st,pos,nor=tab
 base=np.array(list(palette.values()))[tag(m.name,m.v,m.l)]
 n=len(m.v)
 sums=np.zeros((n,4),'d')
 reliable=ramp(ws**.4,.026,.30)
 sum_v(m.tri,fid,st,reliable,rgb,sums)
 # Smooth Dirichlet extension along the actual mesh. Disconnected decorations never exchange color.
 a=m.q.ravel();b=np.roll(m.q,1,axis=1).ravel()
 A=sp.csr_matrix((np.ones(len(a)),(a,b)),shape=(n,n));A=(A+A.T)*.5
 degree=A.sum(1).A1
 lock=17*ramp(sums[:,3],0,15)**.6
 prior=.005 if m.name=='Hair' else .016
 rhs=(sums[:,:3]/np.maximum(sums[:,3:],1.e-9))*lock[:,None]+prior*base
 field=spsolve(sp.diags(degree+prior+lock)-A,rhs)
 fade=ramp(ws**.4,.03,.128)
 spread(m.tri,fid,st,rgb,fade,field)
 return rgb
def run(name):
 m=Mesh(name)
 tab=table(m)
 path=P/'cache'/(m.name+'-raw.npz')
 if path.exists() and '--force' not in sys.argv:
    d=np.load(path)
    rgb=d['rgb'];ws=d['w']
 else:rgb,ws=project(m,tab)
 rgb=recover(m,tab,rgb,ws)
 from polish import clean
 rgb=clean(m,tab,rgb,ws)
 tex=texture(m,tab[0],rgb)
 sample(m,tex)
if __name__=='__main__':
 for name in sys.argv[1:]:
    if not name.startswith('-'):run(name)
