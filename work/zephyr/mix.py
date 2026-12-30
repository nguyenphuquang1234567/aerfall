"""Edit the close, body and room recordings from sound.py. Times in seconds."""

from fractions import Fraction
from functools import lru_cache
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, firwin, resample_poly, sosfilt

root = Path("work/record/zephyr/sessions")
rate = 44100


@lru_cache(None)
def take(name):
    audio, sr = sf.read(root / (name + ".wav"))
    assert sr == rate and audio.shape[1] == 2
    return audio


def band(x, low, high):
    return sosfilt(
        butter(2, [low, high], fs=rate, btype="bandpass", output="sos"), x, axis=0
    )


def layer(
    source,
    start,
    end,
    level,
    speed=1,
    at=0,
    low=38,
    high=13500,
    pan=0,
    attack=0.001,
    release=0.055,
):
    x = take(source)[round(start * rate) : round(end * rate)]
    k = Fraction(1 / abs(speed)).limit_denominator(140)
    x = resample_poly(x if speed > 0 else x[::-1], k.numerator, k.denominator, axis=0)
    x = band(x, low, high)
    # Normalize before the envelope so trimming a tail preserves its falloff.
    x /= max(0.00001, np.max(abs(x)))
    t = np.arange(len(x)) / rate
    x *= (np.minimum(t / attack, 1) * np.minimum(t[::-1] / release, 1) ** 2)[:, None]
    return round(at * rate), x * level * np.sqrt([1 - pan, 1 + pan])


@lru_cache(None)
def courtyard(tail):
    # Short wall reflections, then a diffuse stereo decay. No reverb on sub.
    t = np.arange(round(tail * rate)) / rate
    rng = np.random.default_rng(1308)
    ir = rng.normal(size=(len(t), 2)) * np.exp(-6 * t[:, None] / tail)
    ir[: int(0.028 * rate)] = 0
    ir /= np.linalg.norm(ir, axis=0)
    for dt, l, r in [(0.023, 0.46, 0.25), (0.038, 0.16, 0.41), (0.067, 0.3, 0.15)]:
        ir[round(dt * rate)] += [l, r]
    return ir


# Broad linear-phase shelves keep the upper air of a blade distinct
# from its midrange scrape. The mono body carries across stereo pans.
body = firwin(513, 153, fs=rate)[:, None]
air = firwin(65, 7770, fs=rate, pass_zero=False)[:, None]


def mix(name, length, *layers, room=0.16, tail=0.6, peak=0.87):
    y = np.zeros((round(length * rate), 2))
    for offset, x in layers:
        section = y[offset : offset + len(x)]
        section += x[: len(section)]
    if room:
        wet = fftconvolve(band(y, 230, 6200), courtyard(tail), axes=0)
        y += room * wet[: len(y)]
    # Keep low end in phase and the pressure transient centred on headphones.
    sub = band(y, 26, 130)
    y += sub.mean(axis=1, keepdims=True) - sub
    if name not in {"lace", "mirror", "guard", "toll", "pour", "undertone", "refract"}:
        y += 0.36 * fftconvolve(y, body, axes=0, mode="same")
        y += 0.49 * fftconvolve(y, air, axes=0, mode="same")
    y /= np.max(abs(y))
    y = np.tanh(1.55 * y)
    y[-1323:] *= np.linspace(1, 0, 1323)[:, None] ** 2
    y = resample_poly(y, 320, 441, axis=0)
    y *= peak / np.max(abs(y))
    sf.write("public/sfx/zk_" + name + ".wav", y, 32000, subtype="PCM_16")
    print(
        name,
        "attack ms",
        round(np.argmax(abs(y).max(axis=1) > peak * 0.22) / 32, 2),
        "peak ms",
        round(np.argmax(abs(y).max(axis=1)) / 32, 2),
        "rms dB",
        round(10 * np.log10(np.mean(y * y)), 2),
    )


# Swings lead the hit. Their pressure peak arrives a few frames before
# contact. A miss carries air and the edge of the blade, never the body.
mix(
    "foil",
    0.46,
    layer("swing", 1.84, 2.34, 0.94, 1.83, low=94),
    layer("flick", 0.15, 0.38, 0.65, 1.09, 0.032, 200),
    layer("edge", 0.57, 0.96, 0.22, 0.83, 0.012, 1900, 10600, -0.32, 0.013),
)
mix(
    "whisk",
    0.43,
    layer("flick", 0.405, 0.742, 0.8, 1.17, low=130),
    layer("swing", 1.87, 2.33, 1, 1.48, low=70),
    layer("rip", 0.11, 0.35, 0.28, -0.92, 0.014, 780, 11200, 0.32),
)
mix(
    "spear",
    0.31,
    layer("flick", 0.8, 1.03, 0.67, 1.36, low=165),
    layer("cutlass", 0.008, 0.26, 0.38, 1.02, 0.02, 1000, 10600),
    layer("snap", 0.027, 0.247, 0.65, 1.28, 0, 320, 9800),
)
mix(
    "lift",
    0.62,
    layer("swing", 1.68, 2.42, 0.75, 1.35, low=90),
    layer("sheet", 0.08, 0.65, 0.29, -0.99, low=760, high=11200, pan=-0.28),
    layer("gust", 0.65, 1.53, 0.64, 2.33, low=64),
)
mix(
    "dive",
    0.41,
    layer("drop", 0.72, 1.49, 0.68, 2.04, low=82),
    layer("swing", 1.77, 2.36, 0.81, 1.66, 0.027, 70),
    layer("shear", 1.41, 1.78, 0.19, -0.68, 0.012, 1760, 7800, 0.22),
)
mix(
    "fall",
    0.435,
    layer("rush", 1.03, 2.15, 0.83, 2.28, low=55),
    layer("drop", 0.55, 1.34, 0.64, 1.51, low=65),
    layer("duel", 0.145, 0.58, 0.24, -1.11, 0, 950, 9610, -0.21),
)
# Each contact has its own leading edge. Keep a couple of milliseconds
# before it so a hit on frame N speaks on frame N, even on a slow return.
mix(
    "touch",
    0.67,
    layer("cutlass", 0.021, 0.89, 0.81, 0.93, low=500, high=13200),
    layer("clout", 0.418, 0.89, 1.23, 1.04, low=39, high=2700),
    layer("rip", 0.135, 0.295, 0.62, 1.14, 0.004, 480, 10500, -0.18),
    layer("snap", 0.051, 0.33, 0.44, 0.81, 0, 260, 7800, 0.16),
)
mix(
    "cleave",
    0.56,
    layer("hack", 0.038, 0.54, 0.78, 0.88, low=85),
    layer("gut", 0.059, 0.51, 1.04, 1.36, low=44, high=1700),
    layer("crush", 0.605, 0.88, 0.53, 1.58, 0, 580, 10500, -0.23),
    layer("duel", 0.132, 0.71, 0.36, 0.76, 0.003, 820, 9500, 0.19),
)
mix(
    "pierce",
    0.38,
    layer("hack", 0.039, 0.34, 0.71, 1.26, low=65),
    layer("clout", 0.424, 0.81, 1, 1.52, low=62),
    layer("shards", 0.013, 0.181, 0.64, 1.41, 0.001, 820, 12900, 0.17),
    layer("anvil", 0, 0.44, 0.32, 0.71, 0.001, 1380, 9910, -0.14),
    room=0.107,
)
mix(
    "crack",
    0.91,
    layer("split", 0.009, 0.94, 0.71, 1.22, low=55),
    layer("gut", 0.056, 0.7, 1.34, 1.13, low=34),
    layer("cutlass", 1.46, 2.28, 0.88, 0.77, 0, 420, 10600, -0.17),
    layer("shards", 0.014, 0.75, 0.53, 0.86, 0.006, 1250, 12400, 0.31),
    room=0.23,
)
mix(
    "break",
    1.15,
    layer("clout", 0.42, 0.99, 1.31, 0.87, 0.002, 37),
    layer("snap", 0.053, 0.64, 0.84, 0.81, 0, 190, 7800),
    layer("split", 0.01, 0.92, 0.97, 0.96, 0.005, 69),
    layer("sheet", 0.077, 1.27, 0.5, 1.15, 0.032, 500, 10750, 0.26),
    layer("duel", 0.136, 1.19, 0.47, 0.67, 0.003, 470, 8600, -0.24),
    tail=0.89,
    room=0.22,
)
mix(
    "cross",
    1.14,
    layer("hack", 0.037, 0.51, 0.84, 0.63, low=86),
    layer("clout", 0.421, 0.9, 1.23, 0.86, 0.001, 36),
    layer("shards", 0.014, 1, 0.84, 0.74, 0, 469, 10900, -0.31),
    layer("anvil", 0, 0.32, 0.25, 0.49, 0.001, 700, 8500, 0.29),
    layer("rip", 1.492, 1.82, 0.67, 1.02, 0.007, 370, 12600, 0.32),
    layer("snap", 0.056, 0.5, 0.74, 0.71, 0.005, 242, 11600, -0.21),
    layer("split", 0.01, 0.51, 0.76, 1.54, 0.016, 75),
    room=0.22,
    tail=1,
)
mix(
    "fold",
    0.58,
    layer("duel", 0.132, 0.52, 0.47, 0.61, 0, 465, 8100),
    layer("crush", 0.643, 0.97, 0.86, 1.18, 0.006, 586, 12400, 0.29),
    layer("shards", 0.013, 0.65, 0.47, 0.78, 0.01, 961, 13800, -0.28),
    layer("snap", 0.053, 0.42, 0.92, 0.57, 0, 195),
    layer("gut", 0.057, 0.68, 1.01, 0.98, low=31),
    layer("blast", 0.017, 0.71, 0.86, 1.28, 0.012, 65, 4800, -0.25),
    room=0.24,
)
mix(
    "thunder",
    2.03,
    layer("split", 0.006, 1.42, 1.09, 0.68, low=43),
    layer("slam", 0.046, 2.12, 1.26, 1.03, 0.005, 33),
    layer("blast", 0.014, 2.24, 1.26, 0.95, 0.002, 42),
    layer("clout", 0.42, 0.97, 1.13, 0.88, 0.004, 33),
    layer("crush", 0.64, 1.21, 0.93, 1.18, 0.004, 260, 13600, 0.32),
    layer("snap", 0.051, 0.65, 0.94, 0.89, low=180),
    layer("shards", 0.014, 1.56, 1.07, 0.89, 0.011, 440, 14800, 0.28),
    layer("anvil", 0, 1.04, 0.85, 0.53, 0.002, 420, 7900, -0.32),
    tail=1.5,
    room=0.34,
    peak=0.94,
)
mix(
    "return",
    1.73,
    layer("cutlass", 0.02, 1.1, 0.99, 0.54, 0.002, 270),
    layer("clout", 0.421, 1.23, 1.38, 0.88, low=34),
    layer("split", 0.007, 1.87, 0.81, 1.14, 0.006, 90),
    layer("shards", 0.013, 1.54, 0.79, 0.92, 0, 520, 11700, -0.22),
    layer("duel", 0.13, 1.77, 0.6, 0.71, 0.004, 410, 10200, 0.27),
    tail=1.4,
    room=0.25,
)
# Metal, reflection and open water. Keep the long tails out of the J chain.
mix(
    "guard",
    1.01,
    layer("duel", 0.132, 1.51, 0.83, 0.93, low=417, high=10100),
    layer("clout", 0.421, 0.89, 0.89, 1.1),
    layer("snap", 0.052, 0.55, 0.48, low=230),
    layer("flurry", 0.011, 0.83, 0.18, 0.68, 0.053, 1780, 11200, -0.38),
    room=0.23,
)
mix(
    "mirror",
    0.72,
    layer("edge", 0.49, 1.13, 0.36, 0.75, low=1600, high=10500),
    layer("halo", 0.13, 1.25, 0.41, 1.62, 0, 250, 5100, -0.25),
    layer("swing", 1.68, 2.33, 0.7, 1.46, low=95, pan=0.31),
    layer("anvil", 0, 0.49, 0.28, 0.76, 0.005, 1200, 8900),
    room=0.23,
)
mix(
    "lace",
    1.22,
    layer("shards", 0.212, 1.69, 0.62, 1.07, low=1300, high=12200, pan=0.39),
    layer("flurry", 0.044, 1.61, 0.45, 0.61, 0.02, 4800, 10300, -0.48),
    layer("sheet", 0.44, 1.5, 0.44, 0.86, low=560, pan=-0.12),
    tail=0.96,
    room=0.31,
)
mix(
    "undertone",
    2.14,
    layer("abyss", 0.02, 2.51, 0.91, 0.84, low=28, high=1230),
    layer("ice", 0, 2.35, 0.21, 0.63, 0.011, 120, 2570, -0.19),
    layer("halo", 0.17, 2.56, 0.27, 0.72, 0, 250, 5600, 0.21, 0.21),
    room=0.2,
    tail=1.4,
)
mix(
    "pour",
    1.12,
    layer("sheet", 0.07, 1.66, 0.42, -0.86, low=470, high=9000, pan=0.32),
    layer("breaker", 1.1, 2.72, 0.4, 1.37, low=260, high=9700, pan=-0.38),
    layer("rush", 1.25, 2.22, 0.74, 1.41, low=81),
    room=0.18,
)
mix(
    "toll",
    1.58,
    layer("vault", 0.014, 1.32, 0.68, 0.73, low=85, high=2500),
    layer("duel", 0.134, 1.67, 0.53, 0.92, 0.002, 600, 10000, 0.18),
    layer("clout", 0.423, 0.91, 0.91, 0.9, low=48),
    layer("flurry", 0, 1.28, 0.21, 0.64, 0.035, 2500, 12600, -0.33),
    room=0.28,
    tail=1.12,
)
mix(
    "refract",
    1.07,
    layer("halo", 0.21, 1.81, 0.47, -1.63, low=280, high=6100, pan=0.19, attack=0.27),
    layer("shards", 0.013, 1.32, 0.35, -1.34, low=1060, high=11800, pan=-0.34),
    layer("rush", 0.79, 2.08, 0.84, 1.3, low=45, high=7200),
    room=0.12,
)
mix(
    "swell",
    1.62,
    layer("breaker", 1.62, 4.34, 0.93, 1.42, low=100, attack=0.031),
    layer("sheet", 0.068, 1.85, 0.47, 0.68, 0.021, 680, 9100, -0.22),
    layer("drop", 0.8, 2.76, 0.67, 0.83, 0.035, 31, 5600, 0.27, 0.12),
    room=0.22,
    tail=1,
)
