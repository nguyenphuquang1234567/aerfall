from register import *
from numba import njit
import gc
R=4096
def table(m):
 uv=np.load(P/'cache'/(m.name+'-uv.npz'))['uv']
 v=np.zeros((len(uv),3),'f');v[:,:2]=uv*np.float32([R,-R])+np.float32([-.5,R-.5])
 ids,st,dep=draw(v,m.t,R,R,np.ones(len(m.t),bool))
 del dep
 addr=np.nonzero(ids.ravel()>=0)[0].astype('i')
 fid=ids.ravel()[addr]
 bary=st.reshape(-1,2)[addr]
 del ids,st
 pos=np.empty((len(fid),3),'f');nor=np.empty_like(pos)
 coords(m.xyz,m.n[m.t],fid,bary,pos,nor)
 return addr,fid,bary,pos,nor
@njit(cache=True)
def coords(tris,shade,fid,bary,pos,nor):
 for k in range(len(fid)):
    i=fid[k];s,t=bary[k]
    for c in range(3):
        pos[k,c]=(1-s-t)*tris[i,0,c]+s*tris[i,1,c]+t*tris[i,2,c]
        nor[k,c]=(1-s-t)*shade[i,0,c]+s*shade[i,1,c]+t*shade[i,2,c]
    norm=np.sqrt(nor[k,0]**2+nor[k,1]**2+nor[k,2]**2+1e-16)
    for c in range(3):nor[k,c]/=norm
def texture(m,addr,rgb,suffix=''):
 tex=np.zeros((R*R,3),'uint8')
 tex[addr]=np.rint(rgb).clip(0,255).astype('uint8')
 tex=tex.reshape(R,R,3)
 valid=np.zeros(R*R,bool);valid[addr]=1
 valid=valid.reshape(R,R)
 tex,d=bleed(tex,valid)
 tex[d>28]=dict(Head=[255,236,224],Body=[132,150,199],Hair=[194,204,240])[m.name]
 write(P/'textures'/('IceQueen_'+m.name+suffix+'.png'),tex)
 print('wrote',m.name,len(addr),flush=True)
 return tex
def paint(m,tex,c):
 uv=np.load(P/'cache'/(m.name+'-uv.npz'))['uv']
 ids,st,dep=m.view(c)
 loc=interp(uv,m.t,ids,st)
 screen=loc*np.float32([R,-R])+np.float32([-.5,R-.5])
 img=cv.remap(tex,screen,None,cv.INTER_LINEAR,borderMode=cv.BORDER_REPLICATE)
 img[ids<0]=[65,78,103]
 return img,dep,ids
def sample(m,tex):
 cs={'Hair':[(0,0),(-64,0),(180,0),(90,0)],'Body':[(0,0),(180,0),(52,0),(-92,2)],'Head':[(0,0),(45,4),(-75,-22)]}
 for i,(angle,pit) in enumerate(cs[m.name]):
    c=view(m.name,1750 if m.name=='Body' else 1056,angle,pit)
    im,dp,idx=paint(m,tex,c)
    write(P/'qa'/(m.name+str(i)+'.png'),im)
def main():
 for name in sys.argv[1:]:
    m=Mesh(name)
    sample(m,read(P/'textures'/('IceQueen_'+name+'.png')))
if __name__=='__main__':main()
