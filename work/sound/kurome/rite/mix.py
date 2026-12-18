from pathlib import Path
import numpy as np,soundfile as sf
from scipy.signal import resample_poly
d=Path(__file__).parent
rate=32000
def read(name):
 x,r=sf.read(d/(name+'.wav') if (d/(name+'.wav')).exists() else d.parent/'nocturne'/(name+'.wav'))
 x=x[int(r*{'embrace':.18,'riven':.06,'apse':.04,'silver':.24,'palm':.095,'pluck':.041}.get(name,0)):]
 return resample_poly(x,rate,r,axis=0)/max(.01,abs(x).max())
for p in d.glob('*.wav'):
 n=p.stem
 x=read(n)
 for k,offset,amount in {'edict':[('palm',.01,.55),('silver',.07,.47)],'riven':[('glass',.056,.55),('pluck',0,.42)],'vespers':[('breath',.2,.29)],'embrace':[('pluck',0,.58)],'apse':[('loom',0,.32)]}.get(n,[]):
  start=int(rate*offset)
  other=read(k)[:len(x)-start]
  x[start:start+len(other)]+=amount*other
 x=np.tanh(x*1.65)
 x[:80]*=np.linspace(0,1,80)[:,None]
 x[-9600:]*=np.linspace(1,0,9600)[:,None]
 sf.write('public/sfx/kn_'+n+'.wav',x*.84,rate)
