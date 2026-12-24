"""Replace the two internal end caps with skinned arms and a continuous folded sleeve lining."""
from model import ANIM, BASE, GAME, OUT, QA, TMP, Asset, labels, np
from scipy.spatial import Delaunay
import json

def smooth(a,b,x):
    u=np.clip((x-a)/(b-a),0,1)
    return u*u*(3-2*u)

def unit(v):
    return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-15)

def perimeter(p,tri):
    # glTF separates vertices on UV seams. Use exact positions to recover the topological boundary.
    _,weld=np.unique(p,axis=0,return_inverse=True)
    e=tri[:,[0,1,1,2,2,0]].reshape(-1,2)
    _,idx,c=np.unique(np.sort(weld.ravel()[e],axis=1),axis=0,return_index=True,return_counts=True)
    return e[idx[c==1]]

def weights(x,y):
    # Match work/veyra-rig.mjs. The floating lower fabric uses Cuff. Skin does not.
    a=smooth(.168,.267,x)
    f=np.minimum(a,smooth(.259,.424,x+.049*(1-smooth(1.23,1.4,y))))
    c=f*(1-smooth(1.101,1.407,y))
    return np.stack((1-a,a-f,f-c,c),axis=1)

# Distance from midline, center height/depth and two radii in mm in Veyra's bind pose.
# Shoulder under cape, biceps, elbow crease, forearm belly, then both old 13-vertex loops.
ARM=np.array([
 [98,1429,9,   32.2,25.8],
 [111,1428,7,  31.8,25.4],
 [128,1427,6,  30.1,24.6],
 [144,1424,5,  27.8,22.9],
 [158,1423,5,  27.8,22.9],
 [173,1424,5,  29.0,23.6],
 [190,1422,5,  30.5,24.7],
 [209,1421,5,  31.2,25.1],
 [227,1420,6,  30.8,25.0],
 [248,1421,7,  29.7,24.8],
 [269,1422,8,  28.7,24.4],
 [289,1423,9,  27.0,23.9],
 [305,1425,10, 25.1,22.9],
 [318,1427,10, 23.9,22.0],
 [327,1428,10, 23.4,21.1],
 [335,1429,10, 23.3,20.8],
 [344,1430,10, 23.6,21.4],
 [356,1431,10, 24.7,22.5],
 [373,1433,10, 25.8,23.8],
 [392,1436,10, 25.6,24.1],
 [411,1438,10, 24.4,23.7],
 [430,1440,10, 23.2,22.9],
 [447,1441,10, 22.3,22.4],
],float)
LINER=np.array([
 [94,1429,9,   34.1,27.7],
 [97,1429,9,   36.4,30.1],
 [111,1428,7,  36.3,29.8],
 [128,1427,6,  34.1,28.6],
 [144,1424,5,  31.6,26.7],
 [158,1423,5,  31.6,26.7],
 [171,1424,5,  33.0,27.7],
 [190,1422,5,  34.1,28.6],
 [209,1421,5,  35.5,29.3],
 [227,1420,6,  36.0,30.1],
 [248,1420,7,  36.3,31.0],
 [269,1420,8,  36.0,31.7],
 [289,1420,9,  35.1,31.4],
 [305,1420,10, 34.8,30.8],
 [320,1421,10, 34.0,30.5],
 [335,1423,10, 33.8,30.3],
 [351,1425,10, 33.7,30.7],
 [373,1428,10, 34.1,31.1],
 [392,1431,10, 34.2,31.0],
 [411,1433,10, 33.8,30.8],
 [434,1435,10, 33.5,30.3],
 [460,1437,11, 32.1,29.8],
 [486,1438,12, 30.1,29.3],
 [505,1440,13, 28.5,28.5],
 [526,1441,14, 26.6,27.4],
],float)

def bridge(cap,hem,side):
    # Match the spacing of the original cut at the wrist, gradually returning to even spacing.
    angle=np.arctan2(cap[:,2]-10,cap[:,1]-1442)
    order=np.argsort(angle)
    cap=cap[order]
    angle=angle[order]
    flat=np.arange(len(cap))*2*np.pi/len(cap)
    flat+=np.mean(angle-flat)
    def section(row):
        x,y,z,h,w=row
        a=flat+(angle-flat)*smooth(390,466,x)
        return np.column_stack((np.full(len(a),side*x), y+h*np.cos(a), z+w*np.sin(a)))
    rings=[cap]+[section(r) for r in ARM[::-1]]+[section(r) for r in LINER]
    pts=np.vstack(rings)
    # Stitch skin to the return fold at the shoulder and run the lining back down to the cuff.
    rows,n=len(rings),len(cap)
    ij=np.arange((rows-1)*n)
    nxt=ij-ij%n+(ij+1)%n
    faces=np.stack((np.c_[ij,nxt+n,nxt],np.c_[ij,ij+n,nxt+n]),axis=1).reshape(-1,3)
    skin_end=(len(ARM)+1)*n
    # Finish the teardrop-shaped bell with a real opening around the forearm.
    # Delaunay works in the sleeve cross-section. The annulus shares both border rings.
    top=pts[-n:]
    support=[]
    for y in [1080,1098,1127,1160,1195,1231,1269,1308,1346,1382,1405]:
        y0=hem[hem[:,2]<8];y1=hem[hem[:,2]>11]
        def at(q,i):
            q=q[q[:,1].argsort()]
            return np.interp(y,q[:,1],q[:,i])
        low,high=at(y0,2),at(y1,2)
        for u in ([.5] if y<1100 else [.25,.5,.75]):
            z=low+(high-low)*u
            x=at(y0,0)*(1-u)+at(y1,0)*u
            inset=(high-low)*(.19+.19*smooth(1350,1410,y))*4*u*(1-u)
            support.append([side*(abs(x)-inset),y,z])
    plane=np.vstack((top,support,hem))
    yz=plane[:,1:]
    capfaces=Delaunay(yz).simplices.copy()
    capfaces=capfaces[~(capfaces<n).all(1)]
    # Require the very same perimeter, including the tiny end segments.
    boundary=perimeter(plane,capfaces)
    assert len(boundary)==len(hem)+n, (len(boundary),len(hem),n)
    capfaces+=len(pts)-n
    pts=np.vstack((pts,plane[n:]))
    # Separate UV seam at the underside. Both copies have identical positions and skinning.
    grid=np.arange(n*rows).reshape(rows,n)
    ids=np.c_[grid,grid[:,0]].ravel()
    quads=faces.reshape(rows-1,n,2,3)
    def unwrap(tri):
        r=tri//n; col=tri%n
        col[:,-1]=np.where(col[:,-1]==0,n,col[:,-1])
        return (r*(n+1)+col).reshape(-1,3)
    tube=unwrap(quads)
    panel=capfaces-(rows-1)*n+len(ids)
    allfaces=np.vstack((tube,panel))
    if side<0: allfaces=allfaces[:,::-1]
    index=np.r_[ids,np.arange((rows-1)*n,len(pts))]
    allp=pts[index]
    normals=np.zeros_like(pts)
    a,b,c=pts[index[allfaces]].transpose(1,0,2)
    vec=unit(np.cross(b-a,c-a))
    for k in range(3):
        np.add.at(normals,index[allfaces[:,k]],vec)
    normals=unit(normals)
    # Reuse the vacated skin texels for the unseen upper arm. Keep the existing texture unchanged.
    # Liner samples a dark, unadorned area of the coat, separate from the arm.
    tex=np.zeros((len(index),2))
    u=np.linspace(0,1,n+1)
    for i in range(rows):
        if i<=len(ARM):
            tex[i*(n+1):(i+1)*(n+1)] = np.column_stack((.075+.008*u,np.full(n+1,.872+.008*i/len(ARM))))
        else:
            tex[i*(n+1):(i+1)*(n+1)] = np.column_stack((.986+.013*u,np.full(n+1,.493+.014*(i-len(ARM))/len(LINER))))
    tex[len(ids):]=[.986,.49]+(plane[:,1:]-[1065,-40])*[.000031,.00020]
    # Avoid an interpolated material stripe between the two unrelated UV regions at the fold.
    dup=np.arange(len(ARM)*(n+1),(len(ARM)+1)*(n+1))
    seam=len(index)
    mask=(allfaces>=dup[0])&(allfaces<=dup[-1])&(np.arange(len(allfaces))[:,None]>=2*n*len(ARM))
    allfaces[mask]=allfaces[mask]-dup[0]+seam
    index=np.r_[index,index[dup]]
    tex=np.vstack((tex,np.c_[.986+.013*u,np.full(n+1,.493)]))
    return pts[index],normals[index],tex,allfaces,order,2*n*len(ARM),len(tube),len(ids)+len(plane)-len(hem)

def repair(source,name):
    a=Asset(source)
    has_rig='JOINTS_0' in a.attrs
    rest=Asset(ANIM).p
    scale=np.ones(3) if has_rig else np.ptp(rest,axis=0)/np.ptp(a.p,axis=0)
    offset=np.zeros(3) if has_rig else rest.min(0)-a.p.min(0)*scale
    mm=(a.p.astype(float)*scale+offset)*1000
    label=labels(a.p,a.tri)
    torso=int(np.bincount(label).argmax())
    hem_edges=perimeter(a.p,a.tri[label[a.tri[:,0]]==torso])
    keep=np.ones(len(a.tri),bool)
    result=[]
    report={}
    groups={}
    # Remove the disconnected fabric disks added for the old viewer. These pass through the wrists.
    for k in np.unique(label):
        mask=label[a.tri[:,0]]==k
        q=mm[label==k]
        if mask.sum()==176 and np.min(abs(q[:,0]))>525 and np.max(abs(q[:,0]))<575:
            keep[mask]=False
    for sign,side in [(1,'Left'),(-1,'Right')]:
        hand=label[np.argmax(sign*mm[:,0])]
        own=(label[a.tri[:,0]]==hand)
        iscap=own&(np.abs(mm[a.tri,0])<470).all(1)
        cut=perimeter(a.p,a.tri[iscap])[:,0]
        hem=hem_edges[(sign*mm[hem_edges,0]>535).all(1),0]
        assert len(cut)==13 and len(hem)==34
        keep[iscap]=False
        pos,normal,uv,faces,order,arm_end,lining_end,rim=bridge(mm[cut],mm[hem],sign)
        attrs={k:np.zeros((len(pos),ar.shape[1]),ar.dtype) for k,ar in a.attrs.items()}
        attrs['POSITION'][:]=(pos/1000-offset)/scale
        attrs['TEXCOORD_0'][:]=uv
        attrs['NORMAL'][:]=normal
        if has_rig:
            J,W=attrs['JOINTS_0'],attrs['WEIGHTS_0']
            W[:]=weights(abs(pos[:,0])*.001,pos[:,1]*.001)
            J[:]=[a.bones.index(n) for n in ('Spine',side+'Arm',side+'ForeArm',side+'Cuff')]
            # The anatomical arm is entirely independent of the loose fabric.
            arm=np.unique(faces[:arm_end])
            W[arm,2]+=W[arm,3];W[arm,3]=0
            J[W==0]=0
        for start,ref in [(0,np.r_[cut[order],cut[order[:1]]]),(rim,hem)]:
            for key in ('POSITION','NORMAL','JOINTS_0','WEIGHTS_0'):
                if key in attrs:attrs[key][start:start+len(ref)]=a.attrs[key][ref]
        assert np.max(abs((attrs['POSITION']*scale+offset)*1000-pos))<.001
        if has_rig:
            assert np.allclose(attrs['WEIGHTS_0'].sum(1),1)
        report[side]=dict(removedCapTriangles=int(iscap.sum()),armTriangles=arm_end,liningTriangles=len(faces)-arm_end)
        result.append((side,attrs,faces,arm_end,lining_end))
    # Only delete vertices which no longer have faces (cap centers and old floating linings).
    ids,tri=np.unique(a.tri[keep],return_inverse=True)
    tri=tri.reshape(-1,3)
    attrs={k:v[ids] for k,v in a.attrs.items()}
    for side,new,faces,arm_end,lining_end in result:
        groups[side]=[len(tri),len(tri)+arm_end,len(tri)+lining_end,len(tri)+len(faces)]
        tri=np.vstack((tri,faces+len(attrs['POSITION'])))
        for k in attrs: attrs[k]=np.vstack((attrs[k],new[k]))
    dest=OUT/(name+'.glb')
    a.write(dest,attrs,tri)
    np.savez(TMP/(name+'.npz'),original=ids,keep=keep,**groups)
    test=Asset(dest)
    for k in attrs:
        assert np.array_equal(test.attrs[k][:len(ids)],a.attrs[k][ids])
    L=labels(test.p,test.tri)
    assert L[test.p[:,0].argmin()]==L[test.p[:,0].argmax()]==np.bincount(L).argmax()
    # Every new edge must be shared exactly twice and in opposite directions.
    _,w=np.unique(test.p,axis=0,return_inverse=True)
    e=w.ravel()[test.tri][:,[0,1,1,2,2,0]].reshape(-1,2)
    _,edge,total=np.unique(np.sort(e,axis=1),axis=0,return_inverse=True,return_counts=True)
    newedges=np.unique(edge.ravel()[keep.sum()*3:])
    assert np.all(total[newedges]==2),np.unique(total[newedges],return_counts=True)
    assert not np.bincount(edge.ravel(),weights=np.sign(e[:,0]-e[:,1]))[newedges].any()
    report.update(originalTriangles=len(a.tri),triangles=len(test.tri),vertices=len(test.p),
                  retainedVertices=len(ids),removedTriangles=int((~keep).sum()),newManifoldEdges=len(newedges),
                  clips=len(a.j.get('animations',[])),joints=len(getattr(a,'bones',[])))
    print(name,report)
    return report

if __name__=='__main__':
    reports={name:repair(src,name) for src,name in [(ANIM,'Veyra-Animated'),(BASE,'Veyra-Base'),(GAME,'Veyra-Game')]}
    (QA/'mesh.json').write_text(json.dumps(reports,indent=2))
