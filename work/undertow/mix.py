"""Build 15 stereo one-shots from the SA3 takes. Times in seconds."""

import numpy as np
import soundfile as sf
from pathlib import Path
from scipy.signal import butter, sosfilt, resample_poly
from fractions import Fraction

root = Path("work/record/undertow/raw")
rate = 44100


def mix(name, length, *layers):
    y = np.zeros((round(length * rate), 2))
    for source, start, end, level, pitch, at, pan in layers:
        x, sr = sf.read(root / (source + ".wav"))
        assert sr == rate
        x = x[round(start * rate) : round(end * rate)]
        if pitch < 0:
            x = x[::-1]
        k = Fraction(1 / abs(pitch)).limit_denominator(100)
        x = resample_poly(x, k.numerator, k.denominator, axis=0)
        x = sosfilt(butter(2, 34, fs=rate, btype="highpass", output="sos"), x, axis=0)
        x /= max(0.00001, np.max(abs(x)))
        z = round(at * rate)
        x = x[: len(y) - z]
        f = np.arange(len(x))
        x *= (
            np.minimum(f / 65, 1)
            * np.minimum(
                (len(x) - 1 - f) / (rate * min(0.085, len(x) / rate * 0.29)), 1
            )
            ** 2
        )[:, None]
        y[z : z + len(x)] += level * x * np.sqrt([1 - pan, 1 + pan])
    y = np.tanh(y * 1.52)
    y *= 0.87 / np.max(abs(y))
    sf.write("public/sfx/ut_" + name + ".wav", y, rate, subtype="PCM_16")
    print(
        name,
        round(np.argmax(abs(y).max(axis=1)) / rate, 3),
        round(20 * np.log10(np.sqrt(np.mean(y * y))), 2),
    )


mix(
    "cut",
    0.54,
    ("cut", 0.008, 0.257, 0.72, 0.87, 0, -0.27),
    ("cut", 0.419, 0.953, 0.69, 1.03, 0.064, 0.14),
    ("glass", 0.01, 0.42, 0.14, 1.13, 0.135, 0.32),
)
mix(
    "rip",
    0.63,
    ("air", 1.287, 1.96, 0.6, 1.46, 0, 0.22),
    ("rip", 0.981, 1.73, 0.91, 0.89, 0.065, -0.24),
    ("cut", 0.435, 0.86, 0.43, 0.74, 0.034, 0),
)
mix(
    "air",
    0.64,
    ("air", 1.153, 2.138, 1, 1.54, 0, 0),
    ("surf", 1.43, 2.4, 0.17, 1.6, 0, 0.25),
)
mix(
    "fall",
    0.38,
    ("air", 1.053, 1.57, 0.84, 1.36, 0, 0),
    ("swell", 0.45, 1.24, 0.4, -1.97, 0, -0.3),
    ("chain", 0.43, 1.06, 0.24, 1.7, 0.009, 0.22),
)
mix(
    "reel",
    0.62,
    ("reel", 2, 2.48, 0.85, 1, 0, 0.23),
    ("reel", 0.35, 1.7, 0.53, 2.39, 0.01, -0.37),
    ("cut", 0.1, 0.65, 0.55, -1.16, 0, 0.14),
)
mix(
    "pistol",
    0.58,
    ("pistol", 0.515, 1.25, 0.94, 1.06, 0, 0),
    ("broadside", 0, 0.68, 0.52, 1.6, 0.021, 0.13),
    ("lock", 1.78, 2.44, 0.47, 1.6, 0.076, -0.24),
)
mix(
    "hit",
    0.44,
    ("hit", 0.066, 0.77, 0.93, 1.13, 0, 0),
    ("rip", 1.049, 1.62, 0.43, 1.14, 0, 0.09),
    ("iron", 0.08, 0.71, 0.29, 1.72, 0, -0.31),
)
mix(
    "lock",
    0.41,
    ("lock", 1.201, 1.61, 0.98, 0.92, 0, 0),
    ("lock", 1.749, 2.396, 0.77, 2.18, 0.045, 0.21),
)
mix(
    "chain",
    0.93,
    ("chain", 0.32, 1.58, 0.87, 1.27, 0, -0.3),
    ("chain", 1.74, 2.52, 0.85, 0.87, 0.057, 0.35),
    ("air", 1.35, 2.68, 0.2, 1.28, 0.008, 0),
)
mix(
    "iron",
    1.04,
    ("iron", 0.065, 1.33, 1, 1.15, 0, 0),
    ("chain", 0.467, 1.51, 0.41, 1.13, 0, -0.46),
    ("glass", 0, 1.25, 0.26, 1.17, 0.017, 0.36),
)
mix(
    "crash",
    1.52,
    ("crash", 0, 1.93, 0.85, 1.12, 0, 0),
    ("hit", 0.073, 0.72, 0.67, 0.94, 0, 0.11),
    ("rip", 1, 1.68, 0.31, 0.68, 0, -0.25),
)
mix(
    "surf",
    1.68,
    ("surf", 1.435, 3.53, 0.91, 1.15, 0, 0.25),
    ("surf", 1.78, 3.5, 0.62, 0.97, 0.046, -0.47),
)
mix(
    "swell",
    1.82,
    ("swell", 0.18, 3.18, 1, 1.52, 0, -0.19),
    ("swell", 0.366, 2.385, 0.49, 1.03, 0, 0.26),
    ("air", 0.9, 2.82, 0.35, 1.13, 0, 0),
)
mix(
    "glass",
    1.36,
    ("glass", 0, 1.48, 1, 1.07, 0, 0.32),
    ("glass", 0.08, 1.3, 0.48, 0.71, 0.069, -0.66),
)
mix(
    "broadside",
    1.54,
    ("broadside", 0, 1.85, 1, 1.15, 0, 0),
    ("pistol", 0.523, 1.05, 0.85, 0.82, 0, -0.13),
    ("crash", 0.16, 1.85, 0.35, 1.1, 0.09, 0.38),
)
