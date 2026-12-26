from pathlib import Path
import numpy as np,sys,json,os
P=Path(__file__).resolve().parents[1]
src=P.parent/'v2-color/cache'
s=1.7/1255
objects=['Body','Hair','Head']
def load(name):
 d=np.load(src/(name+'.npz'))
 v=d['v'].astype('f');v=v[:,[0,2,1]]*np.float32([s,-s,s])
 q=d['q'];t=d['t'];tri=q.ravel()[t]
 return v,tri,d['l'],q
data={k:load(k) for k in objects}
B,T,L,Q=data['Body']
V=np.vstack([v for v,*_ in data.values()])
X,Y,Z=B.T/s
h=1282-Z;d=-Y;a=abs(X)
reg=np.full(len(B),'chest',dtype='<U16')
reg[(L==0)&(h<257)&(a<42)]='neck'
reg[(L==0)&(h>366)&(h<=444)|np.isin(L,[8,14,21,23,24,28,31,38,42,46])]='belts'
reg[(L==0)&(h>444)|np.isin(L,[4,7,13,15,44,45,54])]='skirt'
reg[np.isin(L,[48,49,51])]='bag'
reg[np.isin(L,[5,47,6,52])]='pad'
reg[(L==0)&((a>105)&(h<365)|(a>207)&(h<560))|np.isin(L,[1,2,3,53,55,56])]='sleeve'
reg[(L==0)&(a>439)&(h<365)]='hand'
reg[L==10]='leg'
reg[np.isin(L,[11,17,19,22,33,35,39,40,43])]='garter'
reg[np.isin(L,[12,16,18,20,34,36,37,41])]='boot'
for k in ['pad','sleeve','hand','leg','garter','boot']:
 for side,sel in [('L',X>=0),('R',X<0)]:reg[(reg==k)&sel]=k+side
labels=np.unique(reg).tolist()+['Hair','Head']
offset=np.cumsum([0]+[len(d[0]) for d in data.values()])
tri=np.vstack([data[k][1]+offset[i] for i,k in enumerate(objects)])
vid=np.r_[[labels.index(n) for n in reg],np.full(len(data['Hair'][0]),len(labels)-2),np.full(len(data['Head'][0]),len(labels)-1)].astype('i')
tid=vid[tri[:,0]]
for j in [1,2]:
 u=vid[tri[:,j]]
 tid[u==vid[tri[:,3-j]]]=u[u==vid[tri[:,3-j]]]
def pk(pair):return tuple(sorted([labels[tid[i]] for i in pair]))
