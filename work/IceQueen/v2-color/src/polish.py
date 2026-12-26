from atlasmap import *
def tint(v,target,a):
 a=np.asarray(a,dtype='f')
 return v+(target-v)*a[...,None]
def hair(x,h,d,g,n,v,w):
 c=~np.isin(g,[2,3,4])
 # Keep soft blue-purple reflections. Suppress isolated dark ink from contour crossings.
 floor=ramp(h,155,520)*-7+115
 light=v.mean(1)
 v[c]=tint(v[c],np.float32([136,148,200]),ramp(light[c],floor[c]+5,70))
 white=np.clip((v[:,0]+v[:,1])*.5/245,0,1)
 v[c]=tint(v[c],v[c]*np.float32([.98,.986,1.0])+np.float32([0,0,6]),.78)
 v[c]+=ramp(h[c],350,595)[:,None]*np.float32([-2.,1.4,5.])
 inner=c&(d<-13)&(h>151)&(h<380)&(abs(x)<143)&(n[:,2]>.12)
 fade=ramp(n[inner,2],.12,.8)*ramp(h[inner],151,240)*ramp(h[inner],380,305)
 v[inner]=tint(v[inner],np.float32([174.,180.,220.])+np.float32([12.,13.,11.])*ramp(abs(x[inner,None]),55,145),fade*.56)
 # Ribbon and crystal remain separate from the silver hair.
 ribbon=(g==2)&(h<189)
 v[ribbon]=tint(v[ribbon],np.float32([52,64,110]),.67*ramp(light[ribbon],157,215))
 return v
def body(x,h,d,g,n,v,w):
 a=abs(x)
 # Project the skin of the neck up to the matching ring while preserving the separate, flared choker rim.
 skin=(g==0)&(h<233)&(a<24)
 t=np.sqrt((a/18.3)**2+((d-5.)/19.25)**2)
 t0=ramp(t[skin],1.19,1.05)*ramp(h[skin],231,224)
 v[skin]=tint(v[skin],np.float32([249,215,205]),t0)
 # Fingers never inherit a fold shadow, navy edge, or the background of another view.
 finger=(g==0)&(a>494)&(h<350)
 region=ramp(a[finger],494,502)
 hand=v[finger];y=hand.mean(1)
 healthy=np.float32([255,235,225])[None,:]-ramp(-n[finger,1],.08,.98)[:,None]*np.float32([1.,9.,8.])
 hand=tint(hand,healthy,(.12+.88*ramp(hand[:,0],240,186))*region)
 v[finger]=hand
 wrist=(g==0)&(a>421)&(a<475)&(h<350)&(h>298)&(abs(d)<27)
 # The short strip right behind the cuff belongs to the glove.
 glove=np.float32([44,52,94])[None,:]+ramp(n[wrist,1],-.9,.96)[:,None]*np.float32([15,15,21])
 v[wrist]=tint(v[wrist],glove,ramp(a[wrist],422,431)*ramp(a[wrist],463,449)*ramp(v[wrist].mean(1),87,160))
 # Keep the thigh-high stocking and shorter stocking on the sides dictated by the mesh.
 legs=g==10
 sock=legs&(((x<0)&(h>694))|((x>=0)&(h>938)))
 bare=legs&~sock
 leg_base=np.float32([255,237,226])[None,:]-ramp(abs(n[bare,0]),.36,1)[:,None]*np.float32([3,10,7])
 under=ramp(h[bare],667,646)
 leg_base-=under[:,None]*np.float32([5,34,33])
 r=v[bare]
 adj=np.maximum(ramp(r[:,0],238,181),ramp(r[:,2]-r[:,0],-5,14))
 adj=np.maximum(adj,ramp(abs(n[bare,0]),.65,.94)*ramp(np.sign(x[bare])*n[bare,0],-.36,-.87)*.98)
 v[bare]=tint(r,leg_base,adj)
 r=v[sock]
 white=np.float32([245,244,255])[None,:]-ramp(abs(n[sock,0]),.5,.98)[:,None]*np.float32([17,16,8])
 adj=np.maximum(ramp(r[:,0]-r[:,2],-4,13),ramp(r.mean(1),194,99))
 adj=np.maximum(adj,ramp(np.sign(x[sock])*n[sock,0],-.42,-.88)*.98)
 v[sock]=tint(r,white,adj)
 # Prevent the underside of a shoulder pad imprinting on skin.
 shoulders=(g==0)&(h>241)&(h<331)&(a>29)&(a<138)
 k=a[shoulders];z=d[shoulders];u=h[shoulders]
 main=ramp(k,26+(u-247)*.282,33+(u-247)*.282)*ramp(k,128,100)
 main*=ramp(u,308-.55*(k-60),299-.55*(k-60))
 main=np.maximum(main,ramp(n[shoulders,1],.5,.9)*ramp(k,31,50)*ramp(k,118,89)*ramp(u,272,262))
 r=v[shoulders]
 porcelain=np.float32([255,238,225])-ramp(u,265,304)[:,None]*np.float32([3.,17.,13.])
 v[shoulders]=tint(r,porcelain,main*ramp(r[:,0]-r[:,2],20,-8))
 from seams import seam
 return seam(x,h,d,g,n,v,w,tint)
def clean(m,tab,rgb,ws):
 addr,fid,st,pos,nor=tab
 for i in range(0,len(pos),220000):
    sl=slice(i,i+220000)
    x,z,d=pos[sl].T
    fn=body if m.name=='Body' else hair
    rgb[sl]=fn(x,1282-z,d,m.sem[fid[sl]],nor[sl],rgb[sl],ws[sl])
 return rgb
