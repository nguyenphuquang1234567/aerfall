"""Slice the original stereo takes at their transients. Preserve release dynamics."""
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
from math import gcd
edits=dict(eaves=(1,16),vow=(.05,3.9),step=(.025,.94),twill=(.421,.76),cut=(.008,.65),feint=(0,1.14),wing=(.062,1.72),flock=(.195,2.96),call=(.019,1.56),shard=(.002,1.1),line=(.55,1.73),snap=(1.166,.76),vault=(.72,1.41),roof=(.005,1.36),ink=(.042,3.4),storm=(.6,3.54),gong=(0,1.82),heart=(.044,1.52),moon=(.35,3.55),breath=(0,1.93),dawn=(.04,3.73))
for k,(t,length) in edits.items():
 fs,x=wavfile.read(Path(__file__).with_name(k+'.wav'))
 x=x[round(fs*t):round(fs*(t+length))].astype(float)
 hz=32000
 g=gcd(hz,fs)
 x=resample_poly(x,hz//g,fs//g,axis=0)
 if k=='eaves':
  a=np.linspace(0,np.pi/2,hz)[:,None]
  x[-hz:]=x[-hz:]*np.cos(a)+x[:hz]*np.sin(a)
  x=x[hz:]
 else:
  x[:48]*=np.linspace(0,1,48)[:,None]
  n=int(min(len(x)/4,0.24*hz))
  x[-n:]*=np.linspace(1,0,n)[:,None]**2
 x=x/max(abs(x).max()/0.9,np.sqrt((x*x).mean())/.2)
 wavfile.write('public/sfx/s_'+k+'.wav',hz,(x*32767).astype('int16'))
