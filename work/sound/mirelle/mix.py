"""Slice the original stereo takes at their transients. Preserve release dynamics."""
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
from math import gcd
edits=dict(windup=(.092,1.06),zip=(.115,.98),pin=(.003,1.4),bud=(.84,1.52),briar=(.003,1.54),wings=(.76,1.89),flit=(.01,.84),chrysalis=(.003,1.62),imprint=(0,1.3),unspool=(.78,1.77),watch=(.624,.54),roundel=(0,4.16),carillon=(.016,1.3),diadem=(.12,4.79),glassfall=(0,3.51),midnight=(.058,4.3),butterfly=(0,4.68),conservatory=(0,18),curtsy=(0,4.4))
for k,(t,length) in edits.items():
 fs,x=wavfile.read(Path(__file__).with_name(k+'.wav'))
 x=x[round(fs*t):round(fs*(t+length))].astype(float)
 hz=32000
 g=gcd(hz,fs)
 x=resample_poly(x,hz//g,fs//g,axis=0)
 if k=='conservatory':
  a=np.linspace(0,np.pi/2,hz)[:,None]
  x[-hz:]=x[-hz:]*np.cos(a)+x[:hz]*np.sin(a)
  x=x[hz:]
 else:
  x[:48]*=np.linspace(0,1,48)[:,None]
  n=int(min(len(x)/4,0.24*hz))
  x[-n:]*=np.linspace(1,0,n)[:,None]**2
 x=x/max(abs(x).max()/0.9,np.sqrt((x*x).mean())/.2)
 wavfile.write('public/sfx/m_'+k+'.wav',hz,(x*32767).astype('int16'))
