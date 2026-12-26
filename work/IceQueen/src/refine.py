from fair import *
def seat(p):
    v,q,L=load(p,'quad')
    x,z,d=v.T
    if p=='Hair':
        # Pin both ends of each curled wisp into its thicker parent lock.
        t=np.isin(L,[7,12])
        x[t]+=np.sign(x[t])*1.5*smooth(z[t],940,963)
        z[t]+=2.7*smooth(z[t],939,963)
        d[t]-=.9*smooth(z[t],940,963)
        t=np.isin(L,[0,14])
        d[t]+=3.3-2.1*smooth(z[t],795,843)
        x[t]-=np.sign(x[t])*2.6
        z[t]+=4.6*smooth(z[t],800,840)-4*smooth(z[t],803,781)
    if p=='Head':
        d[np.isin(L,[11,14])]+=.17
        d[L==12]-=.15
    if p=='Body':
        z[np.isin(L,[6,52])]+=4.
        d[L==21]-=3.2
        x[L==21]+=1.1
        t=L==10
        # Seat the upper edge of the legs inside the skirt.
        w=smooth(z[t],620,669)*smooth(z[t],750,700)
        x[t]+=np.sign(x[t])*4*w
        d[t]+=3.6*w
    print(p,quad_metrics(v,q))
    save(p,v,q,L,'seated')
if __name__=='__main__':
 for p in ['Head','Body','Hair']:seat(p)
