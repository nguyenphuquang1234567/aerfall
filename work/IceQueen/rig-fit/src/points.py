from core import *
for tag in sys.argv[1:]:
 a1=np.load(P/'cache'/(tag+'.npy'),mmap_mode='r')
 def sample(verts):
  return np.rint(verts/s*np.float32([1,1,-1])+[0,0,1282]).astype(int)
 for side in [-1,1]:
  ids=np.array([np.argmin(np.linalg.norm(B/s-[side*x,-dep,1282-hei],axis=1)) for x,dep,hei in [(274,-7,307),(345,-8,318),(343,-16,393),(362,-42,478),(375,-80,560),(375,-82,658),(454,2,321),(568,10,324)]])
  for f in [0,16,30,48,60,90]:
   print(tag,f,sample(a1[f,ids]).tolist())
 print('pouch',[(g, [np.around(z[L==g].min(),0).item() for z in (X,h,d)], [np.around(z[L==g].max(),0).item() for z in (X,h,d)]) for g in [8,46,48,49,51]])
