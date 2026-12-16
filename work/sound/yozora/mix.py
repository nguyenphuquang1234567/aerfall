"""Trim the SA3 takes at their first useful transient. Times in seconds."""
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfilt

root = Path(__file__).resolve().parent
out = root.parents[2] / 'public' / 'sfx'
# cue-in, tail, release length, peak
windows = {
 'suzu': (0,1.22,.23,.75), 'swish': (.328,.78,.083,.41),
 'flit': (.49,1.53,.24,.59),'snap':(.009,.46,.124,.91),
 'seal':(.081,.621,.15,.9),'bolt':(.376,1.505,.33,.82),
 'sprint':(.482,1.19,.156,.78),'fox':(.115,1.37,.24,.64),
 'howl':(.023,3.12,.54,.78),'summon':(.91,2.93,.21,.78),
 'heaven':(0,2.72,.71,.92),'rain':(.678,2.97,.39,.71),
 'arc':(.267,.686,.023,.66),'spark':(0,.58,.154,.78),
 'discharge':(.176,.87,.25,.9)
}
for name,(start,end,fade,peak) in windows.items():
    sr,raw = wavfile.read(root / (name+'.wav'))
    data = raw[round(start*sr):round(end*sr)].astype(float)
    data = sosfilt(butter(2, 32, 'highpass', fs=sr, output='sos'), data, axis=0)
    if name == 'arc':
        data *= np.linspace(.27,1,len(data))[:,None]
    if name == 'swish':
        # Round off the crackle of paper, leaving the high register for the bell.
        data = sosfilt(butter(3, 3800, 'lowpass', fs=sr, output='sos'), data, axis=0)
    audio = resample_poly(data, 32000, sr, axis=0)
    n = round(32000*fade)
    audio[-n:] *= np.cos(np.linspace(0,np.pi/2,n))[:,None]**2
    n = 1024 if name in ('summon','flit','sprint','rain') else 40
    audio[:n] *= np.linspace(0,1,n)[:,None]
    audio = np.tanh(audio * 1.4 / np.abs(audio).max())
    wavfile.write(out / ('y_'+name+'.wav'), 32000, np.int16(audio * (peak*32767 / np.abs(audio).max())))
