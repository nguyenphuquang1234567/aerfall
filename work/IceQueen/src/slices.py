from metrics import *
def raw(part):
 V,F=readobj(next((ROOT/'meshy'/part).glob('*.obj')))
 L=comp(len(V),edges(F))
 return V,F,L
def ranges(v,f,l,hs,window=None):
 E=np.array(list(edges(f))); A,B=v[E[:,0]],v[E[:,1]]
 for h in hs:
    sel=(A[:,1]>h)!=(B[:,1]>h)
    P,Q=A[sel],B[sel]
    X=P+(Q-P)*((h-P[:,1])/(Q[:,1]-P[:,1]))[:,None]
    lab=l[E[:,0][sel]]
    if window is not None:
        sub=window(X)
        X=X[sub];lab=lab[sub]
    print('%6.3f '%h,end='')
    for i,ct in C.Counter(lab).most_common(8):
        x,_,z=(X[lab==i]*1000).T
        print(' %d: x%d/%d d%d/%d'%(i,x.min(),x.max(),z.min(),z.max()),end='')
    print()
if __name__=='__main__':
 for p in ['Body','Head','Hair']:
    V,F,L=raw(p)
    print(p)
    hh=np.arange(.48,.27,-.015) if p=='Body' else np.arange(.47,-.51,-.04)
    ranges(V,F,L,hh,lambda x:abs(x[:,0])<(.115 if p=='Body' else .25))
    if p=='Hair':
        print('Side front inside:')
        ranges(V,F,L,hh,lambda x:(abs(x[:,0])<.085)&(L[0]==0))
        print('Side front outside:')
        ranges(V,F,L,hh,lambda x:(abs(x[:,0])>.085)&(abs(x[:,0])<.155)&(x[:,2]>.075))
