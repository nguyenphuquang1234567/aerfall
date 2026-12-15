"""Trim the eleven SA3 takes at their first useful transient. Times in seconds."""
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfilt

root = Path(__file__).resolve().parent
out = root.parents[2] / 'public' / 'sfx'
# cue-in, tail, release length, peak
windows = {
    'puff': (1.085, 1.54, .12, .77), 'punch': (.082, .59, .14, .92),
    'drum': (.062, 1, .32, .94), 'clasp': (0, .58, .15, .70),
    'sizzle': (0, 1.27, .41, .66), 'rush': (.39, 1.42, .23, .83),
    'fault': (.009, 1.37, .4, .88), 'draw': (1.36, 2.93, .105, .72),
    'lion': (.106, 2.85, .64, .80), 'sun': (0, 2.35, .72, .92),
    'charm': (.018, 1.92, .56, .63),
}
for name,(start,end,fade,peak) in windows.items():
    sr,raw = wavfile.read(root / (name+'.wav'))
    data = raw[round(start*sr):round(end*sr)].astype(float)
    data = sosfilt(butter(2, 32, 'highpass', fs=sr, output='sos'), data, axis=0)
    audio = resample_poly(data, 32000, sr, axis=0)
    n = round(32000*fade)
    audio[-n:] *= np.cos(np.linspace(0,np.pi/2,n))[:,None]**2
    n = 1024 if name in ('draw','rush','lion') else 40
    audio[:n] *= np.linspace(0,1,n)[:,None]
    audio = np.tanh(audio * 1.4 / np.abs(audio).max())
    wavfile.write(out / ('c_'+name+'.wav'), 32000, np.int16(audio * (peak*32767 / np.abs(audio).max())))
