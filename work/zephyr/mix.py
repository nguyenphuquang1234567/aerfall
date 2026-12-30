"""Build 18 stereo one-shots from the SA3 takes. Times in seconds."""

import numpy as np
import soundfile as sf
from pathlib import Path
from scipy.signal import butter, sosfilt, resample_poly, firwin, fftconvolve
from fractions import Fraction

root = Path("work/record/zephyr/raw")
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
    # The SA3 jet has a prominent whistle. Cut 2.7–6.2 kHz before
    # pitching and stacking it across the three airborne strikes.
    presence = {
        "dive": 0.63,
        "fall": 0.52,
        "lift": 0.59,
        "spear": 0.47,
        "mirror": 0.24,
        "toll": 0.29,
        "refract": 0.27,
    }.get(name, 0.14)
    for depth, band in [
        (presence, [2700, 6200]),
        (0.39 if name in {"lace", "mirror", "crack", "guard"} else 0.18, [6900, 15400]),
    ]:
        kernel = firwin(129, band, fs=rate, pass_zero=False)
        y -= depth * fftconvolve(y, kernel[:, None], axes=0, mode="same")
    y *= min(1, 0.91 / np.max(abs(y)))
    sf.write(
        "public/sfx/zk_" + name + ".wav",
        resample_poly(y, 320, 441, axis=0),
        32000,
        subtype="PCM_16",
    )
    print(
        name,
        round(np.argmax(abs(y).max(axis=1)) / rate, 3),
        round(20 * np.log10(np.sqrt(np.mean(y * y))), 2),
    )


# Source, start, stop, gain, rate (negative for reverse), onset, stereo pan.
mix(
    "foil",
    0.71,
    ("foil", 0, 0.92, 0.96, 1, 0, -0.15),
    ("rush", 0, 0.43, 0.6, 1.28, 0, 0.13),
    ("lace", 0.18, 0.8, 0.21, 1.05, 0.15, 0.48),
)
mix(
    "whisk",
    0.59,
    ("rush", 0.03, 0.63, 0.82, 0.91, 0, 0.17),
    ("cleave", 0.082, 0.53, 0.66, 0.94, 0.029, -0.24),
    ("grip", 0.05, 0.83, 0.24, 1.21, 0.145, 0.1),
)
mix(
    "lace",
    1.21,
    ("lace", 0.01, 1.6, 0.76, 1.13, 0, -0.36),
    ("lace", 0.13, 1.45, 0.42, 0.82, 0.091, 0.53),
)
mix(
    "lift",
    1.08,
    ("jet", 0.15, 1.69, 0.85, 1.51, 0, 0.14),
    ("pour", 0.23, 1.8, 0.42, 1.92, 0.028, -0.38),
    ("star", 0.42, 2.7, 0.29, 2, 0.018, 0.21),
)
mix(
    "spear",
    0.67,
    ("cleave", 0.967, 1.49, 1, 1.56, 0, -0.17),
    ("foil", 0.05, 0.71, 0.81, 1.36, 0.021, 0.28),
    ("jet", 0.58, 1.65, 0.51, 1.83, 0, 0),
)
mix(
    "touch",
    0.42,
    ("hit", 0, 0.34, 0.85, 1, 0.002, 0),
    ("cleave", 1.045, 1.4, 0.72, 1.41, 0, -0.22),
    ("grip", 0.016, 0.62, 0.3, 1.5, 0.009, 0.23),
)
mix(
    "guard",
    0.89,
    ("grip", 0.02, 1.11, 0.78, 1.17, 0, 0),
    ("fissure", 0, 0.32, 0.59, 1.51, 0, -0.17),
    ("chord", 0, 1, 0.4, 0.79, 0.014, 0.27),
)
mix(
    "mirror",
    1.18,
    ("chord", 0, 1.85, 0.65, 1.82, 0.01, -0.09),
    ("star", 0.81, 2.77, 0.52, 1.61, 0, 0.21),
    ("lace", 0, 1.32, 0.6, 1.37, 0, -0.37),
)
mix(
    "crack",
    1.05,
    ("fissure", 0.004, 1.6, 1, 1.45, 0, -0.12),
    ("hit", 0, 0.48, 0.8, 0.74, 0.006, 0.06),
    ("grip", 0.02, 1, 0.54, 0.87, 0, 0.27),
    ("lace", 0.04, 0.96, 0.41, 0.98, 0.03, -0.51),
)
mix(
    "dive",
    0.47,
    ("jet", 0.19, 0.91, 0.91, 1.76, 0, -0.08),
    ("rush", 0, 0.56, 0.45, 1.11, 0.051, 0.26),
    ("lace", 0.16, 0.45, 0.28, -1, 0, -0.31),
)
mix(
    "break",
    1.27,
    ("storm", 0.12, 1.3, 0.79, 1.21, 0, 0),
    ("hit", 0, 0.47, 0.81, 0.68, 0, -0.15),
    ("fissure", 0, 1.41, 0.91, 0.95, 0.019, 0.32),
    ("dawn", 1.14, 2.78, 0.6, 1.49, 0, -0.18),
)
mix(
    "swell",
    1.68,
    ("dawn", 0.82, 3.61, 0.83, 1.39, 0, -0.26),
    ("pour", 0.56, 2.6, 0.39, 1.23, 0.093, 0.39),
    ("lace", 0.12, 1.38, 0.43, 0.93, 0.32, -0.18),
)
mix(
    "undertone",
    2.44,
    ("pressure", 0.02, 2.9, 0.94, 0.86, 0, 0),
    ("chord", 0.061, 1.81, 0.24, -0.92, 0.13, -0.2),
)
mix(
    "pour",
    1.88,
    ("pour", 0, 2.97, 0.74, 1.34, 0, -0.07),
    ("star", 0.19, 2.51, 0.23, 0.87, 0.18, 0.25),
)
mix(
    "toll",
    1.78,
    ("chord", 0, 2.48, 0.92, 0.83, 0, 0.08),
    ("grip", 0.024, 1.1, 0.56, 0.72, 0.014, -0.28),
    ("lace", 0.068, 1.25, 0.29, 0.87, 0.073, 0.46),
)
mix(
    "refract",
    1.82,
    ("star", 0, 2.75, 0.71, 1.42, 0, 0.3),
    ("jet", 0.31, 1.7, 0.46, -1.12, 0.01, -0.29),
    ("pressure", 0, 1.5, 0.46, 1.01, 0.54, 0),
)
mix(
    "fall",
    0.51,
    ("jet", 0, 0.8, 0.71, 1.31, 0, 0.12),
    ("storm", 0.13, 0.87, 0.63, -1.62, 0, 0),
    ("foil", 0.11, 0.64, 0.49, -1.17, 0, -0.19),
)
mix(
    "thunder",
    2.07,
    ("storm", 0.128, 2.96, 0.91, 0.88, 0, 0.02),
    ("pressure", 0.123, 1.92, 0.76, 1.32, 0.042, 0),
    ("grip", 0.04, 0.92, 0.47, 0.53, 0, 0.18),
    ("hit", 0, 0.31, 0.89, 0.57, 0.005, 0),
)
