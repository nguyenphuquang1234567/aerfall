import numpy as np, collections as C, pathlib, sys
from scipy.sparse import coo_matrix,csgraph
ROOT=pathlib.Path(__file__).resolve().parents[1]
def readobj(f):
    lines=f.read_text().splitlines()
    V=np.array([l.split()[1:4] for l in lines if l.startswith('v ')],float)
    F=[tuple(int(i.split('/')[0])-1 for i in l.split()[1:]) for l in lines if l.startswith('f ')]
    return V,F
def comp(n,E):
    a,b=np.array(list(E)).T
    M=coo_matrix((np.ones(len(a)), (a,b)), shape=(n,n)).tocsr()
    return csgraph.connected_components(M,directed=False)[1]
def edges(F):
    return C.Counter(tuple(sorted((a,b))) for f in F for a,b in zip(f,f[1:]+f[:1]))
def analysis(V,F):
    E=edges(F)
    print(len(V),C.Counter(map(len,F)),'edges',C.Counter(E.values()),'duplicates',len(V)-len(np.unique(V,axis=0)), 'repeated faces',len(F)-len(set(tuple(sorted(f)) for f in F)))
    lab=comp(len(V),E)
    print('components',lab.max()+1)
    S=C.Counter(lab).most_common(25)
    for i,n in S:
        A=V[lab==i]
        print(i,n,'min',A.min(0).round(4),'max',A.max(0).round(4), 'bdry',sum(v==1 and lab[k[0]]==i for k,v in E.items()))
    B=[e for e in E if E[e]==1]
    if B:
        l=comp(len(V),B)
        print('boundary sizes',C.Counter(C.Counter(l[a] for a,b in B).values()).most_common(16))
    return lab
if __name__=='__main__':
    for fn in sorted(ROOT.glob(sys.argv[1] if len(sys.argv)>1 else 'meshy/*/*.obj')):
        print(fn);V,F=readobj(fn);analysis(V,F)
