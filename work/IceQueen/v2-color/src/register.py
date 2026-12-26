from other import *
names={'face':'Head','locks':'Hair','crown':'Hair','key':'Body','side':'Body','angles':'Body','sleeve':'Body'}
def panels(key):
 im=read(P/'jobs'/(key+'.jpg'))
 if key=='face':
    yield view('Head',im.shape[0]),im
    return
 spec=json.loads((P/'input'/(key+'.json')).read_text())
 h,w=im.shape[:2];nr=len(spec)//2
 for i,c in enumerate(spec):
    a,b=i//2,i%2
    cam=Cam(c['name'],c['yaw'],c['pitch'],w//2,h//nr,c['height'],tuple(c['target']))
    yield cam,im[cam.h*a:cam.h*(a+1),cam.w*b:cam.w*(b+1)].copy()
def bgdist(im):
 col=np.median(im[5:40:3,5:40:3],(0,1)).astype('f')
 if np.linalg.norm(col-[102,111,127])>16:col=np.float32([102,111,127])
 return np.sqrt(np.square(im.astype('f')-col).sum(-1))
def iou(a,b):return round(100*(a&b).sum()/(a|b).sum(),3)
def box(b):
 x,y,w,h=cv.boundingRect(b.astype('uint8'))
 return np.array([x,y,x+w,y+h])
def check(keys):
 for key in keys:
    m=Mesh(names[key])
    for i,(c,im) in enumerate(panels(key)):
        ids,st,dp=m.view(c,expose(m,key))
        truth=ids>=0;det=bgdist(im)>22
        print(key,i,iou(truth,det),box(det)-box(truth),im[0,0])
        if i==0:
            pink=np.zeros_like(im);pink[truth&~det]=[245,74,139];pink[~truth&det]=[86,218,207];pink[truth&det]=[48,65,90]
            write(P/'qa'/(key+'-diff.png'),thumb(pink,600))
if __name__=='__main__':check(list(names))
def ramp(x,a,b):
 f=np.clip((x-a)/(b-a),0,1)
 return f*f*(3-2*f)
def bleed(img,valid):
 # cv DT labels index the nearest admissible sample. Only use to extend borders for linear sampling.
 dist,labs=cv.distanceTransformWithLabels((~valid).astype('uint8'),cv.DIST_L2,5,labelType=cv.DIST_LABEL_PIXEL)
 lut=np.zeros((labs.max()+1,3),'uint8');lut[labs[valid]]=img[valid]
 return lut[labs],dist
def registered(key,i,c,im,ids,dep):
 fg=ids>=0;mask=bgdist(im)>23
 src=fg.astype('uint8')*225; dst=mask.astype('uint8')*225
 size=(c.w//2,c.h//2)
 a,b=[cv.GaussianBlur(cv.resize(t,size,interpolation=cv.INTER_AREA),(5,5),.85) for t in (src,dst)]
 vec=cv.calcOpticalFlowFarneback(a,b,None,.5,2,19,3,5,1.15,cv.OPTFLOW_FARNEBACK_GAUSSIAN)
 vec=cv.resize(cv.GaussianBlur(vec,(0,0),5.3), (c.w,c.h))*2
 vec=np.clip(vec,-5.3,5.3)
 if key=='face':vec*=.35
 vec[:,:,0]+=np.arange(c.w,dtype='f')[None,:]
 vec[:,:,1]+=np.arange(c.h,dtype='f')[:,None]
 aligned=cv.remap(im,vec,None,cv.INTER_CUBIC,borderMode=cv.BORDER_REPLICATE)
 ok=bgdist(aligned)>24
 # mask off the outermost raster edges, silhouette lines and wrong layer boundaries
 zmax=cv.dilate(dep,np.ones((3,3),'uint8'))
 interior=fg&ok&(zmax-dep<6)
 border=cv.distanceTransform(interior.astype('uint8'),cv.DIST_L2,5)
 good=(border>1.37)
 rgb,dist=bleed(aligned,good)
 visible=cv.distanceTransform((fg&ok).astype('uint8'),cv.DIST_L2,5)
 confidence=(.09+.91*ramp(np.minimum(border,visible),.35,3.8))*ramp(dist,5.2,1.5)
 print(key,i,'silhouette',iou(fg,mask),'to',iou(fg,ok),flush=True)
 return rgb,confidence
