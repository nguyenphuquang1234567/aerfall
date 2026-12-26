import os,sys,json,numpy as np
from pathlib import Path
P=Path(__file__).resolve().parents[1]
os.environ['TEXTURE_RUN']=str(P)
from asset import read,write,thumb,report
from raster import draw,interp,Cam
import cv2 as cv
def unit(a):
 return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1.e-9)
def hcol(h):return np.array(list(bytes.fromhex(h)),np.float32)
class Mesh:
 def __init__(self,name):
    m=np.load(P/'cache'/(name+'.npz'))
    self.name=name
    self.v=m['v'].astype('f');self.q=m['q'];self.t=m['t'];self.n=m['n'].astype('f');self.l=m['l']
    self.tri=self.q.ravel()[self.t].copy().astype('i')
    self.sem=self.l[self.tri[:,0]]
    self.xyz=self.v[self.tri];self.center=np.mean(self.xyz,1)
    self.normal=unit(np.cross(self.xyz[:,1]-self.xyz[:,0],self.xyz[:,2]-self.xyz[:,0]))
    self.shade=unit(np.mean(self.n[self.t],1))
    self.f=np.arange(len(self.tri),dtype='i')
 def view(self,cam,allow=None):
    if allow is None:allow=np.ones(len(self.tri),bool)
    return draw(cam.project(self.v),self.tri,cam.w,cam.h,allow)
def view(name,size=1024,yaw=0,pitch=0,zoom=None,target=None,ratio=1):
 span,tar={'Head':(203,(0,1145,10)),'Body':(1235,(0,535,5)),'Hair':(696,(0,939,-68))}[name]
 return Cam(name,yaw,pitch,int(ratio*size),size,zoom or span,target or tar)
def clay(m,c,pal=None,allow=None,idsout=False):
 ids,st,dep=m.view(c,allow)
 b=ids>=0
 n=unit(interp(m.n,m.t,ids,st)@c.axes().T)
 n[n[:,:,2]<0]*=-1
 # Shade with broad softbox and depth-based occlusion.
 nd=np.clip(n@np.float32([-.32,.56,.75]),-.7,1)
 edge=np.zeros_like(nd)
 for radius in [1.,3.,7.,17.]:
    blur=cv.GaussianBlur(np.where(b,dep,0),(0,0),radius)/np.maximum(.0001,cv.GaussianBlur(b.astype('f'),(0,0),radius))
    edge+=np.clip((blur-dep)*(c.h/c.height)/radius,-.45,1.6)
 refl=np.clip(176.+nd*61-16*edge,64,255)
 if pal is None:
    im=np.repeat(refl[:,:,None],3,axis=2)
 else:
    im=pal(m,c,ids,st,dep,n)*(0.65+.35*refl[:,:,None]/220)
 im[~b]=[102,111,127]
 return (im.clip(0,255).astype('uint8'),ids,dep) if idsout else im.clip(0,255).astype('uint8')
def initial():
 for name in ['Head','Body','Hair']:
    m=Mesh(name)
    c=view(name,1200)
    write(P/'input'/(name+'-clay.png'),clay(m,c))
    def show(m,c,ids,st,dep,n):
        rgb=np.random.default_rng(492).uniform(65,243,(100,3)).astype('f')
        rgb[0]=[228,209,187];rgb[1]=[196,221,248]
        return rgb[m.sem[ids]]
    write(P/'qa'/(name+'-ids.png'),clay(m,c,show))
if __name__=='__main__':initial()
