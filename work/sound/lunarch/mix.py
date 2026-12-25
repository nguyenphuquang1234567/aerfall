"""Edit the SA3 sources to the whistle, latch and impact transients. From project root."""
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfilt

edits = {
    'clutch':(.866,1.25,.1),'latch':(.148,.47,.08),'bearing':(0,1.69,.22),
    'throw':(.958,1.52,.1),'return':(.896,1.65,.13),'silk':(.064,.375,.08),
    'edge':(.462,.946,.12),'carve':(.115,.41,.08),'launch':(.027,1.12,.25),
    'gust':(.04,4.97,.32),'tension':(.13,2.82,.47),'drop':(.28,2.84,.25),
    'rift':(.047,2.64,.55),'grit':(.72,3.81,.45),'silver':(0,1.16,.26),
}
for name,(start,end,tail) in edits.items():
    sr, data = wavfile.read(Path('work/record/lunarch/source') / (name+'.wav'))
    raw = data[round(sr*start):round(sr*end)].astype(float)
    x = sosfilt(butter(2,32,fs=sr,btype='highpass',output='sos'),raw,axis=0)
    x = resample_poly(x,32000,sr,axis=0)
    n = round(32000*tail)
    x[-n:] *= np.cos(np.linspace(0,np.pi/2,n))[:,None]**2
    attack = 1600 if name in ['gust','drop'] else 38
    x[:attack] *= np.linspace(0,1,attack)[:,None]
    x = np.tanh(x*min(1.74/np.max(abs(x)), .19/np.mean(x*x)**.5))
    assert np.isfinite(x).all() and x.shape[1]==2
    wavfile.write('public/sfx/ln_'+name+'.wav',32000,np.int16(x*28300))
    print(name,round(np.argmax(abs(x).max(axis=1))/32),'ms')
