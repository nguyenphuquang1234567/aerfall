"""Fit the transient of each SA3 source to the action beat, stereo 32 kHz."""
from pathlib import Path
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, resample_poly
import numpy as np
base=Path(__file__).resolve().parent
rate=32000
for j,path in enumerate(sorted(base.glob('*.wav'))):
    sr,raw=wavfile.read(path)
    hit='_hit' in path.stem
    sound=resample_poly(raw.astype(float),rate,sr,axis=0)
    sound=sosfilt(butter(2,33,fs=rate,btype='highpass',output='sos'),sound,axis=0)
    envelope=np.sqrt(np.mean(sound[:len(sound)//160*160].reshape(-1,320)**2,axis=1))
    start=max(0,np.argmax(envelope>envelope.max()*(.30 if hit else .045))-2)*160
    long=len(sound)>2.5*rate
    n=int(rate*((2.18 if long else 1.08) if hit else (2.42 if long else 1.18)))
    a=sound[start:start+n].copy()
    a/=np.abs(a).max()
    t=np.arange(len(a))[:,None]/rate
    if hit:
        # Layer a tightly damped, descending resonator beneath the transient.
        a+=.39*np.sin(2*np.pi*((41+2*j)*t+3.2*(1-np.exp(-29*t))))*np.exp(-14*t)
    for lag,gain in [(0.043,.12),(.092,.08)]:
        shift=int(lag*rate)
        a[shift:]+=gain*a[:-shift,::-1]
    a=np.tanh(1.48*a)*np.minimum(1,t/(.001 if hit else .024))
    a*=np.sin(np.minimum(1,(t[-1]-t)/(.46 if long else .26))*np.pi/2)**2
    a*=.88/np.abs(a).max()
    print(path.stem,round(start/rate,3),len(a)/rate,round(20*np.log10(np.std(a)),2))
    wavfile.write(base.parents[2]/'public/sfx'/('h_'+path.name),rate,np.int16(a*32767))
