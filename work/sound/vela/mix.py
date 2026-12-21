"""Trim, de-click and headroom-match the stereo MLX takes to action cues."""
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfilt
folder=Path(__file__).resolve().parent
# Attack, end, release in seconds, measured against the raw takes.
windows={
    'draw':(.156,.60,.11), 'loose':(.015,.62,.14), 'barb':(.125,.459,.14),
    'winch':(.073,.94,.22), 'moor':(0,.82,.18), 'jibe':(.538,1.287,.13),
    'skim':(.429,1.596,.22), 'taut':(.023,1.35,.37), 'snap':(.015,.576,.17),
    'pass':(.18,1.127,.21), 'deep':(.018,3.3,.57), 'hull':(0,3.03,.62),
    'breach':(.224,2.93,.63), 'dive':(.365,1.545,.074), 'keel':(.099,3.33,.48),
    'glass':(0,3.88,.82),
}
# Second takes supply the low air, mallet, string and thunder transients.
# Keep just a touch of the original steel resonance on top.
layers={
    'pass': ('wind', .035, .084, 1.0),
    'taut': ('bell', .035, .119, 1.0),
    'loose': ('pluck', .006, .73, .51),
    'keel': ('thunder', .008, .83, 1.0),
}
for key,(start,end,tail) in windows.items():
    rate,x=wavfile.read(folder/(key+'.wav'))
    x=x[round(start*rate):round(end*rate)].astype(float)
    if key in layers:
        layer,offset,dry,wet=layers[key]
        hz,other=wavfile.read(folder/(layer+'.wav'))
        assert hz==rate
        y=other[round(offset*rate):][:len(x)].astype(float)
        x*=dry/np.abs(x).max()
        x[:len(y)]+=y*(wet/np.abs(y).max())
    x=sosfilt(butter(2,35,fs=rate,btype='highpass',output='sos'),x,axis=0)
    x=resample_poly(x,32000,rate,axis=0)
    n=round(tail*32000)
    x[-n:]*=np.cos(np.linspace(0,np.pi/2,n))[:,None]**2
    attack=48 if start==0 else 260
    x[:attack]*=np.linspace(0,1,attack)[:,None]
    peak=np.abs(x).max()
    x=np.tanh(x*min(1.47/peak,.168/np.mean(x*x)**.5))
    assert np.isfinite(x).all() and x.shape[1]==2
    wavfile.write(folder.parents[2]/'public'/'sfx'/('vl_'+key+'.wav'),32000,np.int16(x*27850))
