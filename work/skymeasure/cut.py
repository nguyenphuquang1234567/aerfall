"""Edit and master the SA3 stems, keeping the starts tied to physical contact."""

from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

raw = Path("work/record/skymeasure/raw")
files = {
    "reed": (0.081, 0.77),
    "fly": (1.12, 0.976),
    "snap": (0.826, 0.39),
    "strike": (0.433, 0.552),
    "pin": (0.008, 0.74),
    "hand": (0.045, 0.302),
    "spring": (2.25, 0.64),
    "clash": (0.014, 1.12),
    "sting": (0, 1.33),
    "hoist": (3.034, 1.61),
    "palace": (0.054, 3.24),
    "wind": (0.643, 2.9),
    "dive": (0.021, 1.651),
    "thunder": (0.028, 3.33),
    "porcelain": (0.885, 2.36),
}
out = Path("public/sfx")
for name, (start, duration) in files.items():
    x, s = sf.read(raw / (name + ".wav"))
    x = x[int(start * s) : int((start + duration) * s)]
    x = sosfilt(butter(2, 31, fs=s, btype="high", output="sos"), x, axis=0)
    x *= 0.92 / abs(x).max()
    t = np.arange(len(x)) / s
    x = (
        np.tanh(x * 1.52)
        * np.minimum(1, t / (0.08 if name == "wind" else 0.002))[:, None]
        * np.clip((t[-1] - t) / min(0.49, 0.31 * duration), 0, 1)[:, None] ** 1.3
    )
    sf.write(out / ("tx_" + name + ".wav"), x, s, subtype="PCM_16")
