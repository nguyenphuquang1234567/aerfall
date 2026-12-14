"""Slice the original stereo takes at their transients. Preserve release dynamics."""
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
from math import gcd
edits=dict(battuta=(0,.9),cathedral=(.01,4.6),column=(.02,2),curtain=(0,4),drown=(0,4.7),finale=(0,5.5),fracture=(.077,2.85),hall=(0,18),organ=(.01,4.7),rainkey=(.18,1.34),reprise=(.22,1.05),rushline=(.24,1.28),shiver=(0,2.5),string=(0,2.25),sun=(.62,4.3),undertone=(.62,3),undertowBell=(1.88,2.09),unfold=(.85,.98))
for k,(t,length) in edits.items():
 fs,x=wavfile.read(Path(__file__).with_name(k+'.wav'))
 x=x[round(fs*t):round(fs*(t+length))].astype(float)
 hz=32000
 g=gcd(hz,fs)
 x=resample_poly(x,hz//g,fs//g,axis=0)
 if k=='hall':
  a=np.linspace(0,np.pi/2,hz)[:,None]
  x[-hz:]=x[-hz:]*np.cos(a)+x[:hz]*np.sin(a)
  x=x[hz:]
 else:
  x[:48]*=np.linspace(0,1,48)[:,None]
  n=int(min(len(x)/4,0.24*hz))
  x[-n:]*=np.linspace(1,0,n)[:,None]**2
 x=x/max(abs(x).max()/0.9,np.sqrt((x*x).mean())/.2)
 wavfile.write('public/sfx/'+k+'.wav',hz,(x*32767).astype('int16'))
