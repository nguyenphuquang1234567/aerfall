from atlasmap import *
def shade(m,addr,fid,bary,pos,nor):
 cam,img=next(panels('face'))
 ids,st,dep=m.view(cam)
 rgb,conf=registered('face',0,cam,img,ids,dep)
 face_edge=cv.distanceTransform((dep>26).astype('uint8'),cv.DIST_L2,5)
 res=np.empty((len(pos),3),'f')
 for k in range(0,len(pos),180000):
    sl=slice(k,k+180000)
    p=pos[sl];x,z,d=p.T;h=1282-z;a=abs(x)
    f=fid[sl];g=m.sem[f]
    v=cam.project(p);loc=v[:,:2].reshape(-1,20,2) if len(v)%20==0 else None
    if loc is None:loc=np.pad(v[:,:2],((0,(-len(v))%20),(0,0))).reshape(-1,20,2)
    prv=cv.remap(rgb,loc,None,cv.INTER_CUBIC,borderMode=cv.BORDER_REPLICATE).reshape(-1,3)[:len(v)].astype('f')
    ref=cv.remap(dep,loc,None,cv.INTER_LINEAR,borderMode=cv.BORDER_REPLICATE).ravel()[:len(v)]
    skin=np.float32([255,238,223])[None,:]-np.float32([2,14,15])*ramp(h[:,None],180,220)
    skin-=np.float32([1,14,13])*ramp(h[:,None],100,45)
    skin-=np.float32([8,20,14])*ramp(d[:,None],44,-37)
    # Maintain the curved eye relief as it turns. No through-projection of brows or lips onto the sides.
    # The iris / lashes sit several millimetres forward of the sclera.
    delta=ref-v[:,2]
    pixel=ids[np.clip(np.rint(v[:,1]).astype(int),0,cam.h-1),np.clip(np.rint(v[:,0]).astype(int),0,cam.w-1)]
    under=(g==0)&(delta>1.65)&(a>14)&(a<46)&(h>146)&(h<175)&(d>42)
    eyeBack=under&np.isin(m.sem[pixel],[4,5,11,14])
    prv[eyeBack]=np.float32([246,242,251])-ramp(h[eyeBack,None],162,149)*np.float32([35,36,32])
    facing=ramp(d,34,54)
    edge=cv.remap(conf,loc,None,cv.INTER_LINEAR,borderMode=cv.BORDER_REPLICATE).ravel()[:len(v)]
    side=cv.remap(face_edge,loc,None,cv.INTER_LINEAR,borderMode=cv.BORDER_REPLICATE).ravel()[:len(v)]
    facing*=ramp(edge,.08,.87)*ramp(side,11,32)
    outside=(g==0)&(a>48)&(h>144)&(h<160)&(d>60)
    facing[outside]=1.
    ears_mask=ramp(h,153,161)*ramp(d,0,6)*ramp(a,52,58)
    ears=ramp(a,48,57)*ramp(d,16,10)*ramp(h,146,154)*ramp(h,197,188)*ramp(d,-9,4)
    ears*=ramp(delta,4,1)*ears_mask
    ears*=ramp(prv[:,0],134,219)*ramp(prv[:,0]-prv[:,2],0,29)
    mix=np.maximum(facing,ears)
    mix[g>0]=1
    shadowed=(g==0)&(a>47)&(h<166)
    mix[shadowed]*=ramp(delta[shadowed],4,1)
    mix[(a>46)&(h<163)&(h>142)&(d>61)]=1.
    mix*=ramp(h,222,213)
    face=prv*mix[:,None]+skin*(1-mix[:,None])
    # The small overhanging lash tips are dark from both sides.
    edgeL=(g==0)&(a>45)&(h>145)&(h<157)&(d>61)&(nor[sl,2]<.1)&(delta>1.)
    face[edgeL]=np.float32([71,43,72])
    depth_line=np.interp(a,[32.,38.,42.,45.,49.,52.,55.,58.,62.],[70.,69.,67.7,65.75,63.1,60.85,58.4,55.7,51.7])
    topL=(g==0)&(a>36)&(a<62)&(h>141)&(h<159.7)&(d>depth_line)&(d>55.)
    outL=(g==0)&(a>48)&(h>149)&(h<160)&(d>depth_line-1.25)&(d>54.6)
    lash=topL|outL
    coeff=ramp(a[lash],41,59)*ramp(h[lash],147,157)
    ink=np.float32([52.,34.,61.])[None,:]+np.float32([61.,13.,2.])[None,:]*coeff[:,None]
    loss=ramp(face[lash].mean(1),78,144)
    face[lash]+=loss[:,None]*(ink-face[lash])
    cavity=(g==0)&(a>41)&(a<51)&(h>153.5)&(h<159.1)&(d>57.7)&(d>depth_line-5.0)&(delta>1.3)&(nor[sl,0]*np.sign(x)<.12)
    region=ramp(h[cavity],150,153)*ramp(h[cavity],160.5,157)*ramp(a[cavity],41,45)*ramp(a[cavity],53.5,51)
    face[cavity]+=region[:,None]*(np.float32([86.,43.,67.])-face[cavity])*ramp(face[cavity].mean(1),71,143)[:,None]
    # The sclera behind the raised fringe should read as the white of the eye.
    inside=(g==0)&(a>13)&(a<43)&(h>152)&(h<173)&(d>47)&(d<62)&(delta>1.25)
    wt=ramp(delta[inside],1.25,3.1)*ramp(h[inside],173,169)
    face[inside]+=wt[:,None]*(np.float32([248,245,252])-np.float32([37,36,32])*ramp(h[inside,None],162,152)-face[inside])
    # A common skin gradient spans the exact open head/neck seam in both maps.
    neck=ramp(h,202,211)*ramp(d,50,29)
    face=face*(1-neck[:,None])+np.float32([249,215,205])*neck[:,None]
    res[sl]=face
 return res
if __name__=='__main__':
 m=Mesh('Head')
 data=table(m)
 res=shade(m,*data)
 tex=texture(m,data[0],res)
 sample(m,tex)
