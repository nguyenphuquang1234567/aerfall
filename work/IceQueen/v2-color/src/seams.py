from register import ramp,np
def seam(x,h,d,g,n,v,w,tint):
 a=abs(x)
 sx=g==0
 locus=38.6+.341*(h-258)
 dd=a-locus
 band=sx&(h>244)&(h<310)&(d>4)&(abs(dd)<14)
 u=h[band];k=dd[band];r=v[band]
 wt=ramp(u,245,251)*ramp(u,310,301)*ramp(abs(k),13,7)*ramp(d[band],4,17)
 pale=np.float32([246.,246.,255.])-ramp(u,266,246)[:,None]*np.float32([30,30,22])
 skin=np.float32([255.,237.,224.])-ramp(u,277,306)[:,None]*np.float32([0,17,15])
 stripe=tint(pale,skin,ramp(k,-.4,.72))
 stripe=tint(stripe,np.float32([115,82,108]),ramp(abs(k),1.25,.52))
 stripe=tint(stripe,np.float32([247,219,183]),ramp(abs(k+.15),.78,.17))
 v[band]=tint(r,stripe,wt)
 top=sx&(h>238)&(h<284)&(a>28)&(a<114)
 j=a[top];u=h[top];r=v[top]
 wt=ramp(n[top,1],.16,.68)*ramp(j,32,45)*ramp(j,116,88)*ramp(u,277,258)
 v[top]=tint(r,np.float32([255.,235.,222.]),wt)
 under=sx&(h>303)&(h<362)&(a>64)&(a<112)&(d>2)
 t=h[under];j=a[under];z=d[under];r=v[under]
 wt=ramp(t,303,312)*ramp(t,362,339)*ramp(j,64,77)*ramp(j,112,91)*ramp(z,2,12)*ramp(z,52,32)
 soft=np.float32([243.,194.,183.])+np.float32([11.,21.,19.])*ramp(t[:,None],304,344)
 v[under]=tint(r,soft,wt*ramp(r[:,0]-r[:,2],-65,8))
 return v
