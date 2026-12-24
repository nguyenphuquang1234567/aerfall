"""Check every source keyframe for sleeve penetrations and unintended deformation."""
import numpy as np
import sys, json
from pathlib import Path

def bake():
    from model import ANIM,OUT,QA,TMP,Asset,skin,labels
    src=Asset(ANIM)
    a=Asset(OUT/'Veyra-Animated.glb')
    groups=np.load(TMP/'Veyra-Animated.npz')
    clips=list(a.clips())
    matrices=np.vstack([m for _,m in clips])
    for (name,m),(name2,ref) in zip(clips,src.clips(),strict=True):
        assert name==name2 and np.array_equal(m,ref)
    names=[name for name,m in clips for _ in range(len(m))]
    label=labels(src.p,src.tri)[groups['original']]
    body=np.bincount(label).argmax()
    files=[]
    for side,s in [('Left',1),('Right',-1)]:
        start,arm,inside,end=groups[side]
        base=a.tri[:groups['Left'][0]]
        p=a.p
        hand=label[np.argmax(s*p[:len(label),0])]
        sleeve=base[(label[base[:,0]]==body)&(np.min(p[base,1],axis=1)>1.03)&(np.max(p[base,0]*s,axis=1)>.078)]
        wrist=base[(label[base[:,0]]==hand)&(np.min(p[base,0]*s,axis=1)<.66)]
        parts={'outer':sleeve,'wrist':wrist,'skin':a.tri[start:arm],'lining':a.tri[arm:inside],'bell':a.tri[inside:end]}
        allids=np.unique(np.vstack(list(parts.values())))
        unique,idx,inv=np.unique(a.p[allids],axis=0,return_index=True,return_inverse=True)
        ids=allids[idx]
        lookup=np.zeros(len(p),int); lookup[allids]=inv.ravel()
        for k in parts: parts[k]=lookup[parts[k]]
        # Confirm all stitched seams retain identical skin weights, including at UV splits.
        for k in ['WEIGHTS_0','JOINTS_0']:
            assert np.array_equal(a.attrs[k][ids][inv.ravel()],a.attrs[k][allids]),k
        pts=np.empty((len(matrices)+1,len(ids),3),dtype='f')
        pts[0]=a.p[ids]
        for k in range(0,len(matrices),200):
            pts[k+1:k+201]=skin(a.attrs,matrices[k:k+200],ids)
        np.save(TMP/(side+'.npy'),pts)
        np.savez(TMP/(side+'.npz'),ids=ids,**parts)
        print(side,len(ids),{k:len(v) for k,v in parts.items()})
    (TMP/'clips.json').write_text(json.dumps(['Rest']+names))

def collide(step):
    from mathutils.bvhtree import BVHTree
    import time
    root=Path(__file__).resolve().parents[2]/'record/veyra-repair'
    names=json.loads((root/'clips.json').read_text())
    results={}
    for key in ['Left','Right']:
        pts=np.load(root/(key+'.npy'),mmap_mode='r')
        d=np.load(root/(key+'.npz'))
        parts={k:d[k].tolist() for k in d.files if k!='ids'}
        pairs=[('skin','outer'),('skin','lining'),('lining','outer'),('wrist','lining'),('wrist','bell'),('wrist','outer'),('bell','outer'),('skin','skin'),('lining','lining'),('bell','bell'),('bell','lining')]
        counts={a+'_'+b:[] for a,b in pairs}
        tic=time.time()
        sets={k:list(map(set,part)) for k,part in parts.items()}
        for f in range(0,len(pts),step):
            v=pts[f].tolist()
            tree={k:BVHTree.FromPolygons(v,part,all_triangles=True) for k,part in parts.items()}
            for a,b in pairs:
                hits=tree[a].overlap(tree[b])
                real=[(i,j) for i,j in hits if sets[a][i].isdisjoint(sets[b][j]) and (a!=b or i<j)]
                if real:counts[a+'_'+b].append([f,len(real),real])
        print(key,'seconds',round(time.time()-tic,2))
        for item,hit in counts.items():
            if not hit: continue
            f,num,real=max(hit,key=lambda x:x[1])
            a,b=item.split('_')
            q=pts[0,[parts[a][i] for i,j in real]].reshape(-1,3)
            print(key,item,'frames',len(hit),'worst',num,'at',f,names[f],'extent mm',np.round(1000*q.min(0)),np.round(1000*q.max(0)),flush=True)
        results[key]=counts
    (root/'collisions.json').write_text(json.dumps(results))
    report={s:{k:dict(frames=len(v),peak=max([r[1] for r in v],default=0)) for k,v in items.items()} for s,items in results.items()}
    report.update(stride=step,frames=len(names)-1,clips={s:names.count(s) for s in dict.fromkeys(names[1:])})
    if step==1:(Path(__file__).resolve().parents[1]/'qa/motion.json').write_text(json.dumps(report,indent=2))

if __name__=='__main__':
    if '--' in sys.argv:collide(int(sys.argv[-1]))
    else:bake()
