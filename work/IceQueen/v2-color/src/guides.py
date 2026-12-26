from base import *
from jobs import send
colors={'navy':'262e55','shade':'465286','blue':'a4b8ef','silver':'e9ecff','warm':'ffebe2','gold':'ecdac1','jewel':'4284ef','bow':'303865','silverblue':'d4defe','boots':'26345d','eye':'4c65aa','mouth':'e99293','hair':'c6d2ff','hairtop':'e4eaff','white':'f4f4ff','dark':'2b2342','brow':'a497b3'}
palette={k:hcol(v) for k,v in colors.items()}
def tag(name,pos,lab):
 x,z,d=pos.T
 h=1282-z
 a=abs(x)
 codes={k:i for i,k in enumerate(colors)}
 out=np.zeros(len(x),np.uint8)
 def setc(k,cond):
    out[cond]=codes[k]
 if name=='Hair':
    setc('hair',lab>=0);setc('navy',lab==2)
    setc('jewel',np.isin(lab,[3,4]))
 elif name=='Head':
    setc('warm',lab>=0);setc('brow',np.isin(lab,[1,10]));setc('eye',np.isin(lab,[4,5,11,14]))
    setc('mouth',np.isin(lab,[7,8]));setc('dark',np.isin(lab,[2,3,9,12]))
 else:
    setc('silver',(lab==0)&(h<375)&(h>249))
    setc('warm',(lab==0)&(((a>25+(h-251)*.27)&(a<136)&(h<317)&(h>230))|(h<228)))
    setc('navy',(lab==0)&(a>410)&(h<345))
    setc('warm',(lab==0)&(a>483)&(h<345))
    setc('silver',(lab==0)&(a>190)&(h<572)&(h>=314)&(a<416))
    setc('navy',(lab==0)&(h>320)&(h<570)&(a>320)&(abs(a-424)<(h-319)*.235+7))
    skirt=(lab==0)&(h>423)&((a<239+(h-423)*.28)|(h>567))
    setc('blue',skirt)
    setc('shade',skirt&(d<-17))
    setc('silver',skirt&(d>15)&(a>42))
    setc('navy',skirt&(d>64)&(h<637)&(a<21+(h-425)*.425))
    setc('blue',skirt&(h>550)&(d>-110)&(a>135))
    setc('jewel',skirt&(h>953))
    setc('gold',skirt&(h>908)&(h<962)&(a>184)&(a<243))
    setc('navy',np.isin(lab,[5,47,8,11,14,23,24,33,35,38,42,46,48,25,26,30,32]))
    setc('silver',np.isin(lab,[7,13,15,44,45]))
    setc('warm',lab==10)
    setc('silver',(lab==10)&(((x<0)&(h>=695))|((x>0)&(h>933))))
    setc('gold',np.isin(lab,[1,3,16,17,19,20,21,28,31,36,39,41,49,51,53,55]))
    setc('jewel',np.isin(lab,[2,4,6,22,27,29,40,43,52,54,56]))
    setc('boots',np.isin(lab,[12,18,34,37]))
    setc('silver',np.isin(lab,[12,34])&(h>1228)&(h<1261))
 return out
def block(m,c,ids,st,dep,n):
    pos=interp(m.v,m.tri,ids,st)
    b=ids>=0
    out=np.zeros(pos.shape,np.float32)
    out[b]=np.array(list(palette.values()))[tag(m.name,pos[b],m.sem[ids[b]])]
    return out
def build(name,sub,cams,cols,guide=True):
 m=Mesh(name)
 refs=[]
 for pal,key in [(None,'clay'),(block,'base')][:1+guide]:
    imgs=[clay(m,c,pal) for c in cams]
    sheet=np.vstack([np.hstack(imgs[i:i+cols]) for i in range(0,len(imgs),cols)])
    path=P/'input'/(sub+'-'+key+'.png')
    write(path,sheet);refs.append(path)
 report(P/'input'/(sub+'.json'),[c.dump() for c in cams])
 return refs
def plan(sub,N=1248):
 if sub=='locks':return [view('Hair',N,y) for y in [0,180,90,-90]],2
 if sub=='key':return [view('Body',N,y,0,1377,(0,535,0),8/9) for y in [0,180]],2
 if sub=='side':return [view('Body',N,y,0,1180,(0,530,-52),.5) for y in [90,-90]],2
 if sub=='crown':return [view('Hair',N,y,p,290,(0,1140,8)) for y,p in [(0,0),(-56,6),(154,53),(55,-20)]],2
 if sub=='detail':return [view('Body',N,y,0,span,tar) for y,span,tar in [(0,492,(0,831,0)),(180,492,(0,831,0)),(0,355,(0,154,0)),(0,670,(0,545,0))]],2
 if sub=='angles':return [view('Body',N,y,0,765,(0,714,-33)) for y in [51,-51,129,-129]],2
 if sub=='insides':return [view('Hair',N,y,p,767,(0,966,-67)) for y,p in [(-46,5),(44,0),(-136,-18),(132,16)]],2
if __name__=='__main__':
 for name in sys.argv[1:]:
    cams,cols=plan(name,1620 if name=='key' else 1120)
    build(cams[0].name,name,cams,cols,True)
