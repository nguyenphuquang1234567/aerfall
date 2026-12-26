from core import *
from collections import Counter,defaultdict
def ptype(a,b):
 k,l=pk((a,b))
 if k==l:
  return None
 if k in ('bootL','bootR','garterR','garterL') and l=='leg'+k[-1]:return None
 if (k,l) in [('chest','neck'),('bag','belts'),('belts','skirt'),('chest','belts')]:return None
 if k=='chest' and l[:3] in ['sle','pad']:return None
 if k.startswith('pad') and l=='sleeve'+k[-1]:return None
 return k+'-'+l
def analysis(tag,display=True):
 raw=np.load(P/'cache'/(tag+'-hits.npz'))
 series=defaultdict(dict)
 same=defaultdict(dict)
 ref=set(map(tuple,raw['0']))
 for f in raw:
  t=raw[f];count=Counter()
  diff=Counter()
  for a,b in t[tid[t[:,0]]!=tid[t[:,1]]]:
   k=ptype(a,b)
   if k:count[k]+=1
  for a,b in t:
   if tuple((a,b)) not in ref and not ptype(a,b):diff['-'.join(pk((a,b)))]+=1
  for k,n in count.items():series[k][int(f)]=n
  for k,n in diff.items():same[k][int(f)]=n
 if display:
  print(tag,len(set(f for v in series.values() for f in v)),'of',len(raw.files))
  for k,v in sorted(series.items()):print(k,len(v),max(v.values()),max(v,key=v.get),min(v),max(v))
  print('other',[(k,len(v),max(v.values())) for k,v in sorted(same.items()) if max(v.values())>5])
 return series,same
if __name__=='__main__':
 for tag in sys.argv[1:]:analysis(tag)
