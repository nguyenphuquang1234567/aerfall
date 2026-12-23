"""Transient cuts and a real tape reversal for the swan's return."""
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, resample_poly, sosfilt
from keepsake import out

cuts = {
    "wind": (0.187, 1.78),
    "comb": (0.017, 1.07),
    "ratchet": (0.015, 1.75),
    "lullaby": (0, 8.12),
    "unfurl": (0.253, 2.32),
    "wake": (0.013, 2.65),
    "plume": (0.008, 1.19),
    "reverse": (0.52, 1.53),
    "chime": (0, 1.85),
    "breakwater": (0.019, 3.56),
    "remember": (0.027, 4.38),
}
for name, (start, duration) in cuts.items():
    sr, raw = wavfile.read(out / (name + ".wav"))
    assert sr == 44100 and raw.shape[1] == 2
    x = raw[round(start * sr):round((start + duration) * sr)].astype(float)
    x = resample_poly(sosfilt(butter(2, 29, "highpass", fs=sr, output="sos"), x, axis=0),320,441,axis=0)
    if name == "lullaby":
        # From 8.12 the cylinder winds back. Leave space for the last downbeat.
        y = x[round(2.18*32000):][::-1].copy()
        n = 3200
        y[:n] *= np.linspace(0,1,n)[:,None]
        x[-n:] *= np.linspace(1,0,n)[:,None]
        x = np.concatenate((x,y*.78))
    x[:52] *= np.linspace(0,1,52)[:,None]
    n = min(len(x)//4, 1200 if name == "reverse" else 14400)
    x[-n:] *= np.linspace(1,0,n)[:,None]**2
    x /= max(np.max(np.abs(x))/.88, np.sqrt(np.mean(x*x))/.149)
    assert np.isfinite(x).all()
    wavfile.write("public/sfx/at_" + name + ".wav", 32000,(x*32767).astype('int16'))
