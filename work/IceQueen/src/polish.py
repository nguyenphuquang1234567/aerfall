from sections import *
from fair import *
from contour import gentle
from scipy.interpolate import CubicSpline
def polish():
    v,q,L=load('Hair','aligned')
    E=edges(list(map(tuple,q.tolist())))
    A=comp(len(v),[e for e in E if v[list(e),1].max()<1282-230])
    w=np.argmin(norm(v-np.array([-105,1282-540,-290.])))
    strand=A==A[w]
    print(strand.sum(),v[strand].min(0),v[strand].max(0))
    # Smooth the isolated back lock across its sweep, preserving the secondary flyaway.
    centres=[]
    for h in range(234,600,4):
        T=[(x,d,w,t,pts) for (x,_,d),(w,_,t),k,pts in contours(v,q,L,h) if strand[next(iter(k))[0]]]
        if T:
            x,d,width,depth,pts=max(T,key=lambda t:t[2]+t[3])
            centres.append((h,(pts[:,0].max()+pts[:,0].min())*.5,(pts[:,2].max()+pts[:,2].min())*.5,width))
    y,x,d,width=np.asarray(centres).T
    j=np.where(strand)[0]
    h=1282-v[j,1]
    mask=smooth(h,233,272)*smooth(h,570,491)
    dx=v[j,0]-np.interp(h,y,x)
    dd=v[j,2]-np.interp(h,y,d)
    spline=CubicSpline([228,252,286,330,375,426,483,544,600],np.array([[-8,-101],[-10,-117],[-23,-144],[-48,-180],[-77,-215],[-96,-248],[-113,-273],[-116,-291],[-100,-275]]))
    mid=spline(h)
    w0=gentle(h,[(210,14),(251,16),(294,17),(337,21),(377,28),(420,32),(490,30),(530,23),(590,6)],18)
    scale=np.clip(w0/np.maximum(2,np.interp(h,y,width)),.85,1.46)
    v[j,0]+=mask*(mid[:,0]+dx*scale-v[j,0])
    v[j,2]+=mask*(mid[:,1]+dd*(1+.38*smooth(h,412,311))-v[j,2])
    # Fair adjacent silhouette vertices along their shared lock.
    M,D,sa,N,sc,bd=edgegeom(v,q)
    y=1282-v[:,1]
    k=smooth(y,210,296)*smooth(y,602,439)
    for i in range(5):
        delta=M@v-v;delta[bd]=(D@v-v)[bd]
        v+=k[:,None]*strand[:,None]*delta*.235
    # Ring-wise, keep the small branch of this lock tangent through the fork.
    rings=[[4570,4641,4671,4699],[4229,4301,4326,4409],[3732,3910,3947,4137],[3360,3484,3520,3696],
           [2968,3092,3139,3323],[2723,2802,2839,2989],[2579,2659,2652,2769],
           [2424,2525,2485,2578],[2423,2315,2349,2422]]
    t=np.linspace(0,1,len(rings))
    pts=CubicSpline([0,.34,.69,1.],np.array([[-77.55,355.69,-203.18],[-98.32,374.3,-214.0],[-114.64,393.9,-222.2],[-119.61,407.9,-225.5]]))(t)
    for r,c in zip(rings,pts):
        assert strand[r].all()
        v[r]+=np.array([c[0],1282-c[1],c[2]])-v[r].mean(0)
    v=optimize(v,q,L,'Hair')
    print(quad_metrics(v,q))
    save('Hair',v,q,L,'polished')
    for p in ['Head','Body']:save(p,*load(p,'aligned'),'polished')
if __name__=='__main__':polish()
