from core import *
for label in sys.argv[1:]:
 sim=np.load(P/'cache'/(label+'-sim.npz'))
 names=sim['nm'].tolist()
 out=sim['out']*1000;v=out[-241:]
 print(label,'95% | step | accel | drift | travel (xyz),  mm')
 for k,j in enumerate(names):
  if not j.endswith('.5') and not j.endswith('.4') and not j.endswith('k3') and not j.endswith('e4'):continue
  z=v[:,k];print(j,' '.join(str(round(i,2))for i in (np.percentile(np.linalg.norm(z,axis=1),95),np.linalg.norm(np.diff(z,axis=0),axis=1).max(),np.linalg.norm(np.diff(z,n=2,axis=0),axis=1).max(),np.linalg.norm(z[-1]-z[0]))),np.ptp(z,axis=0).round(1))
