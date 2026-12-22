"""Transient-aligned edits from the local SA3 recording sessions."""

from pathlib import Path
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfilt
import numpy as np

edits = {
    "draw": (0.008, 1.39),
    "fleche": (0.323, 0.64),
    "riposte": (0.002, 1.09),
    "lace": (0.308, 1.06),
    "heel": (0, 0.56),
    "thorn": (0.116, 2.3),
    "bud": (0.78, 0.96),
    "briar": (0.002, 2.8),
    "void": (0, 4.26),
    "crush": (0.028, 2.24),
    "nova": (0.122, 2.69),
    "cry": (0.023, 1.96),
    "wing": (0.033, 1.84),
    "quill": (0.251, 0.78),
    "palace": (0, 15.07),
    "invert": (0.88, 3.84),
    "masonry": (0, 2.13),
    "prism": (0, 1.68),
    "choir": (0.013, 3.36),
    "fracture": (0.109, 1.98),
    "launch": (0.14, 0.87),
    "harp": (0.135, 2.93),
    "shatter": (0.01, 2.09),
    "coda": (0.05, 3.64),
    "decree": (0.16, 16.64),
    "iron": (1.045, 1.49),
    "anvil": (0.073, 1.75),
    "toll": (0.006, 4.75),
    "tear": (0.004, 4.64),
    "heart": (0.058, 0.75),
    "end": (0.01, 5.41),
    "dawn": (0.135, 5.8),
}
for name, (t, l) in edits.items():
    hz, x = wavfile.read(Path("work/record/athy/audio2") / (name + ".wav"))
    x = x[round(t * hz) : round((t + l) * hz)].astype(float)
    x = sosfilt(butter(2, 28, "highpass", fs=hz, output="sos"), x, axis=0)
    x = resample_poly(x, 320, 441, axis=0)
    x[:60] *= np.linspace(0, 1, 60)[:, None]
    n = min(len(x) // 4, 15400)
    x[-n:] *= np.linspace(1, 0, n)[:, None] ** 2
    x /= max(np.max(np.abs(x)) / 0.85, np.sqrt(np.mean(x * x)) / 0.154)
    assert np.isfinite(x).all()
    wavfile.write("public/sfx/at_" + name + ".wav", 32000, (x * 32767).astype("int16"))
