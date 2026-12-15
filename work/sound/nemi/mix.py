"""Trim the twenty SA3 takes at their first useful transient. Times in seconds."""
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfilt

root = Path(__file__).resolve().parent
out = root.parents[2] / 'public' / 'sfx'
# cue-in, tail, release length, peak
windows = {
    'bell': (.012,1.85,.43,.68),'crank': (.002,.87,.15,.6),'glide': (.61,1.26,.17,.7),
    'hop': (.031,.93,.25,.66),'library': (0,8.94,1,.56),'nova': (.074,3.24,.9,.92),
    'open': (1.22,2.23,.26,.82),'pagefall': (.41,4.03,.55,.71),
    'quill': (.067,1.12,.24,.67),'shimmer': (.12,1.63,.42,.72),'slam': (.052,.68,.168,.94),
    'song': (.23,3.73,.86,.83),'splash': (.008,.69,.19,.87),'stamp': (.128,.53,.13,.93),
    'surf': (.734,3.56,.83,.86),'surge': (.089,2.28,.46,.68),'tower': (.021,1.08,.28,.9),
    'turn': (.754,1.224,.09,.74),'unfold': (.41,1.51,.28,.76),'ward': (0,1.47,.4,.64),
}
for name,(start,end,fade,peak) in windows.items():
    sr,raw = wavfile.read(root / (name+'.wav'))
    data = raw[round(start*sr):round(end*sr)].astype(float)
    data = sosfilt(butter(2, 32, 'highpass', fs=sr, output='sos'), data, axis=0)
    audio = resample_poly(data, 32000, sr, axis=0)
    n = round(32000*fade)
    audio[-n:] *= np.cos(np.linspace(0,np.pi/2,n))[:,None]**2
    n = 1024 if name in ('unfold','surge','song','surf','pagefall') else 40
    if name=='library': n=32000
    audio[:n] *= np.linspace(0,1,n)[:,None]
    audio = np.tanh(audio * 1.4 / np.abs(audio).max())
    wavfile.write(out / ('n_'+name+'.wav'), 32000, np.int16(audio * (peak*32767 / np.abs(audio).max())))
