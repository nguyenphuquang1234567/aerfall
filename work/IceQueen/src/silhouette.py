import sys
import numpy as np
from pathlib import Path
from PIL import Image
from scipy.ndimage import binary_fill_holes, binary_closing, label, find_objects
from metrics import ROOT
def clean(M):
    L,n=label(M);keep=np.bincount(L.ravel())>40;keep[0]=False
    return keep[L]
def compare(file):
    ref=np.asarray(Image.open(Path.home()/'Downloads/Ice queen.png').convert('RGB'),dtype=float)
    front=np.asarray(Image.open(file).convert('RGB'),dtype=float)
    R=clean(binary_fill_holes(binary_closing(ref.min(2)<245,iterations=2)))
    G=clean(np.sqrt(((front-front[0,0])**2).sum(2))>18)
    # Orthographic front, 1.82m at the full height of the camera frame.
    y,x=np.indices(R.shape)
    h,w=G.shape
    k=h/1.82*1.70/1255.
    ry=np.round(h/2+(y-654.5)*k).astype(int)
    rx=np.round(w/2+(x-605)*k).astype(int)
    proj=G[ry,rx]
    iou=(proj&R).sum()/(proj|R).sum()
    def intervals(A,y):
        a=np.where(np.diff(np.r_[False,A[y],False]))[0]
        return [(int(i),int(j)) for i,j in a.reshape(-1,2) if j-i>2]
    print('Mask IoU',iou)
    for y in [50,95,160,207,253,285,301,323,351,390,452,506,560,595,612,646,711,788,815,875,920,952,1018,1075,1155,1234,1277]:
        print(y,'src',intervals(R,y),'mesh',intervals(proj,y))
    return iou
if __name__=='__main__':compare(sys.argv[1])
