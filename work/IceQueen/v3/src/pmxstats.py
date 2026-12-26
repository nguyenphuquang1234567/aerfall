from ref import *
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix,csgraph
v,g=reference()
for k in [8,15,16,22]:
    f=g[k][-1];idx=np.unique(f)
    vn,ii,reverse=np.unique(v[idx].round(6),axis=0,return_index=True,return_inverse=True)
    e=reverse[np.searchsorted(idx,f)]
    E=np.concatenate([e[:,[k,(k+1)%3]] for k in range(3)])
    cc,lab=csgraph.connected_components(coo_matrix((np.ones(len(E)),E.T),shape=(len(vn),)*2),directed=False)
    print(k,len(vn),cc)
    for tag in np.argsort(-np.bincount(lab))[:4]:
        w=vn[lab==tag]
        print(len(w),w.min(0).round(2),w.max(0).round(2))
    if k==8:
        h=vn;continue
    ds=cKDTree(vn).query(h)[0]
    print('match', np.count_nonzero(ds<.001),'frontier',np.round(np.percentile(ds[h[:,1]>15.5],[0,5,25,50,80]),3))
