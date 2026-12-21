"""Trim, de-click and headroom-match the stereo MLX takes to action cues."""
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfilt
folder=Path(__file__).resolve().parent
windows={
    'ivory':(.066,.382,.08), 'red':(.213,.445,.065), 'bite':(0,.306,.105),
    'reed':(.168,.675,.14), 'pluck':(0,.64,.19), 'fold':(.724,1.36,.104),
    'hinge':(0,.315,.13), 'shear':(.016,.341,.099), 'tear':(.441,1.409,.15),
    'breath':(.18,3.21,.66), 'wings':(.458,1.535,.234), 'drum':(0,1.439,.491),
    'part':(0,2.436,.755), 'gold':(0,2.44,.72),
}
for key,(start,end,tail) in windows.items():
    rate,x=wavfile.read(folder/(key+'.wav'))
    x=x[round(start*rate):round(end*rate)].astype(float)
    x=sosfilt(butter(2,35,fs=rate,btype='highpass',output='sos'),x,axis=0)
    x=resample_poly(x,32000,rate,axis=0)
    n=round(tail*32000)
    x[-n:]*=np.cos(np.linspace(0,np.pi/2,n))[:,None]**2
    attack=48 if start==0 else 260
    x[:attack]*=np.linspace(0,1,attack)[:,None]
    peak=np.abs(x).max()
    x=np.tanh(x*min(1.47/peak,.168/np.mean(x*x)**.5))
    assert np.isfinite(x).all() and x.shape[1]==2
    wavfile.write(folder.parents[2]/'public'/'sfx'/('ks_'+key+'.wav'),32000,np.int16(x*27850))
