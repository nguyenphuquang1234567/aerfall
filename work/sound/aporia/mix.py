"""Cut the transients from the local SA3 renders. All cues are stereo one-shots."""
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfilt

root = Path(__file__).resolve().parent
# trim start and end, attack, tail, peak
windows = {
    'key': (0, .77, .001, .21, .62),
    'swish': (.106, .69, .016, .13, .76),
    'spark': (0, .51, .001, .17, .89),
    'rise': (1.27, 1.956, .044, .066, .75),
    'ray': (.012, .93, .002, .22, .83),
    'ratchet': (.155, 1.56, .004, .115, .72),
    'glass': (0, 1.19, .001, .3, .85),
    'binary': (.295, 1.94, .056, .27, .70),
    'nova': (0, 1.86, .002, .66, .83),
    'choir': (.02, 3.39, .13, .68, .69),
    'well': (0, 3.14, .17, .27, .68),
    'blink': (.028, 1.38, .004, .23, .86),
    'creation': (0, 3.35, .003, .99, .88),
    'dust': (.13, 3.14, .049, .74, .58),
}
for name,(start,end,attack,tail,peak) in windows.items():
    rate,raw = wavfile.read(root / (name+'.wav'))
    clip = raw[round(start*rate):round(end*rate)].astype(float)
    clean = sosfilt(butter(2, 31, 'highpass', fs=rate, output='sos'), clip, axis=0)
    audio = resample_poly(clean, 32000, rate, axis=0)
    n,m = round(32000*tail),round(32000*attack)
    audio[-n:] *= np.cos(np.linspace(0,np.pi/2,n))[:,None]**2
    audio[:m] *= np.linspace(0,1,m)[:,None]
    audio = np.tanh(audio * 1.3 / np.abs(audio).max())
    wavfile.write(root.parents[2] / 'public' / 'sfx' / ('ap_'+name+'.wav'), 32000,
                  np.int16(audio * (peak*32767 / np.abs(audio).max())))
