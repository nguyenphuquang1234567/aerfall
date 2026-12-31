"""Cut and mix the Stable Audio 3 takes from sound.py. All times in seconds."""

from fractions import Fraction
from functools import lru_cache
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.ndimage import uniform_filter1d
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

root = Path("work/record/zephyr/sound-v2/raw")
rate = 44100


@lru_cache(None)
def take(name):
    audio, sr = sf.read(root / (name + ".wav"))
    assert sr == rate and audio.shape[1] == 2
    return audio


def band(x, low, high):
    return sosfilt(butter(2, [low, high], fs=rate, btype="bandpass", output="sos"), x, axis=0)


def level(x):
    # The loudest 18 ms, shared by L and R. A single sharp sample should
    # not set the gain of an entire cut, or pull the image to one side.
    energy = np.mean(x * x, axis=1)
    return np.sqrt(uniform_filter1d(energy, round(0.018 * rate), mode="constant").max())


def layer(
    source,
    start,
    end,
    db,
    speed=1,
    at=0,
    low=36,
    high=14500,
    pan=0,
    attack=0.001,
    release=0.055,
):
    x = take(source)[round(start * rate) : round(end * rate)]
    k = Fraction(1 / abs(speed)).limit_denominator(140)
    x = resample_poly(x if speed > 0 else x[::-1], k.numerator, k.denominator, axis=0)
    x = band(x, low, high)
    x *= 10 ** (db / 20) / level(x)
    t = np.arange(len(x)) / rate
    fade = np.minimum(t / attack, 1) * np.minimum(t[::-1] / release, 1) ** 2
    return round(at * rate), x * fade[:, None] * np.sqrt([1 - pan, 1 + pan])


@lru_cache(None)
def courtyard(tail):
    t = np.arange(round(tail * rate)) / rate
    rng = np.random.default_rng(1308)
    ir = rng.normal(size=(len(t), 2)) * np.exp(-6 * t[:, None] / tail)
    ir[: round(0.022 * rate)] = 0
    ir /= np.linalg.norm(ir, axis=0)
    for dt, left, right in [(0.019, 0.38, 0.21), (0.043, 0.13, 0.34), (0.071, 0.24, 0.1)]:
        ir[round(dt * rate)] += [left, right]
    return ir


def mix(name, length, *layers, room=0.24, tail=0.72, peak=0.91, drive=0.57, contour=None):
    y = np.zeros((round(length * rate), 2))
    for offset, x in layers:
        section = y[offset : offset + len(x)]
        section += x[: len(section)]
    # Keep the low punch in the middle. Only the cut and spray excite the room.
    mid = y.mean(axis=1, keepdims=True)
    y = mid + band(y - mid, 145, 15800)
    wet = fftconvolve(band(y, 225, 9100), courtyard(tail), axes=0)
    y += room * wet[: len(y)]
    y = np.tanh(y * (drive / level(y)))
    if contour:
        # Shape the release before the next attack, including the room tail.
        times, gains = zip(*contour)
        y *= np.interp(np.arange(len(y)) / rate, times, gains)[:, None]
    y[-1323:] *= np.linspace(1, 0, 1323)[:, None] ** 2
    y = resample_poly(y, 320, 441, axis=0)
    y *= peak / np.max(abs(y))
    sf.write("public/sfx/zk_" + name + ".wav", y, 32000, subtype="PCM_16")
    print(
        name,
        "first 22% / peak (ms)",
        round(np.argmax(abs(y).max(axis=1) > peak * 0.22) / 32, 2),
        round(np.argmax(abs(y).max(axis=1)) / 32, 2),
        "rms dB",
        round(10 * np.log10(np.mean(y * y)), 2),
    )


# These pass-bys crest just before the corresponding contact. Keep the
# movement narrow in time even when the blade travels across both ears.
mix(
    "foil",
    0.38,
    layer("lunge", 1.04, 2.11, 0, 3.19, low=108, attack=0.133, release=0.146),
    layer("razor", 0.018, 0.31, -5, 1.33, 0.066, 920),
    layer("tear", 1.225, 1.49, -11, -1.72, 0.088, 3600, attack=0.04),
    room=0.16,
    peak=0.48,
)
mix(
    "whisk",
    0.36,
    layer("cyclone", 0.042, 0.455, 0, 1.85, low=112, release=0.08),
    layer("sail", 1.04, 1.36, -7, 1.3, 0.092, 355),
    layer("wisp", 0.261, 0.682, -13, 1.59, low=3200, attack=0.14, release=0.12),
    room=0.17,
    peak=0.46,
)
mix(
    "spear",
    0.21,
    layer("razor", 0.031, 0.272, -3, 1.7, low=1480),
    layer("bullet", 1.778, 2.05, -8, 2.32, low=2460, attack=0.018),
    layer("lunge", 1.238, 1.972, 0, 4.21, low=145, attack=0.059, release=0.092),
    peak=0.42,
    room=0.15,
)
mix(
    "lift",
    0.61,
    layer("gale", 0.18, 1.36, 0, 2.2, low=90, release=0.25),
    layer("ray", 0.95, 2.61, -17, 2.25, low=1290, attack=0.1, release=0.25),
    layer("foam", 1.96, 3.98, -6, 3.2, low=560, release=0.24),
    peak=0.48,
)
mix(
    "dive",
    0.43,
    layer("lunge", 0.53, 2.39, 0, 4.93, low=77, release=0.14),
    layer("falling", 0.46, 1.36, -12, 2.27, low=320, attack=0.13, release=0.19),
    layer("line", 0.55, 1.33, -15, -1.69, low=2050, attack=0.16, release=0.22),
    peak=0.8,
)
mix(
    "fall",
    0.59,
    layer("gale", 0.12, 1.41, 0, 2.68, low=53, release=0.22),
    layer("draft", 0.82, 1.84, -6, 2.36, low=191, attack=0.16, release=0.13),
    layer("ray", 1.56, 2.55, -19, -2.51, low=910, attack=0.1, release=0.15),
    peak=0.81,
    room=0.13,
)

# Contact. The very first frame carries the bite. The pressure crest just
# behind it gives the cut weight without burying the following reflection.
mix(
    "touch",
    0.65,
    layer("burst", 0.037, 0.31, -4, 1.08, low=135, high=4500, release=0.14),
    layer("wallop", 0.081, 0.41, 1.5, 1.06, 0.018, 36, 240, release=0.19),
    layer("ripcord", 2.193, 2.309, -8, 0.9, 0.001, 1030),
    layer("tear", 1.212, 1.45, -10, 1.21, 0.016, 1730, pan=-0.28),
    layer("wisp", 0.406, 0.932, -17, 1.01, 0.022, 6120, pan=0.22, attack=0.055, release=0.212),
    layer("piercer", 0.093, 0.392, -10, 1.19, 0.033, 245, 3180, release=0.156),
    layer("fist", 0.051, 0.271, -4, 1.08, 0.058, 72, 580, release=0.118),
    layer("line", 0.845, 1.682, -19, 1.24, 0.033, 4800, pan=0.22, attack=0.114, release=0.41),
    room=0.36,
    tail=1.05,
    contour=[(0.107, 1), (0.172, 0.8), (0.275, 0.52)],
)
mix(
    "cleave",
    0.56,
    layer("rake", 0.056, 0.295, -8, 0.86, low=853),
    layer("piercer", 0.079, 0.408, -6, 1.06, 0.008, 218, 15000, -0.24, release=0.173),
    layer("rend", 0.235, 0.6, -1, 0.87, low=38, high=2950, release=0.19),
    layer("breach", 0.012, 0.43, 0, 1.41, 0.036, 45, 810, release=0.21),
    layer("frost", 0.15, 0.57, -10, 1.15, 0.013, 480, pan=-0.26, release=0.2),
    layer("arc", 0.184, 0.426, -12, 0.76, 0.027, 2460, pan=0.26, attack=0.016, release=0.18),
    layer("foam", 2.43, 3.67, -13, 2.37, 0.009, 3400, pan=0.23, attack=0.049, release=0.37),
    room=0.33,
    tail=0.94,
)
mix(
    "back",
    0.62,
    layer("lash", 0.248, 0.397, -7, 0.97, low=645),
    layer("sunder", 0.017, 0.58, -4, 1.19, low=46, high=620, release=0.32),
    layer("wallop", 0.08, 0.365, -1, 1.16, 0.038, 40, 340, release=0.13),
    layer("burst", 0.04, 0.368, -5, 0.85, 0.048, 230, 5900, -0.24, release=0.24),
    layer("carve", 1.612, 1.864, -11, 0.87, 0.003, 510, pan=0.36),
    layer("line", 0.616, 1.299, -16, 1.22, 0.016, 4620, attack=0.056, release=0.31),
    layer("frost", 0.17, 0.554, -9, 1.18, 0.046, 1240, pan=0.22, release=0.17),
    layer("needle", 0.693, 1.479, -22, 1.25, 0.108, 2050, pan=0.29, attack=0.064, release=0.33),
    room=0.31,
    tail=1.08,
)
# Alternate the two sides of the glass. Leave room in the 100 ms volley.
mix(
    "pierce",
    0.35,
    layer("burst", 0.037, 0.228, -5, 1.37, low=186, high=5100, release=0.086),
    layer("piercer", 0.078, 0.327, -4, 1.29, 0.003, 55, 11800, release=0.11),
    layer("piston", 0.004, 0.418, 0, 1.85, 0.005, 49, 710, release=0.157),
    layer("ripcord", 0.832, 0.969, -9, 1.39, 0.018, 1770),
    layer("tear", 1.222, 1.428, -10, 1.57, 0.009, 3100, pan=0.16),
    room=0.26,
    tail=0.51,
)
mix(
    "stitch",
    0.33,
    layer("frost", 0.135, 0.488, -7, 1.84, low=783, release=0.088),
    layer("wallop", 0.083, 0.294, -3, 1.34, 0.009, 55, 320, release=0.102),
    layer("breach", 0.009, 0.376, 0, 1.72, 0.003, 45, 1950, release=0.143),
    layer("rain", 0.195, 0.298, -8, 0.99, low=247, high=7100),
    layer("bolt", 0.005, 0.131, -9, 1.14, 0.002, 2700, release=0.058),
    layer("wisp", 0.408, 0.827, -16, 1.49, 0.017, 4500, pan=-0.16, attack=0.033, release=0.17),
    room=0.21,
    tail=0.48,
)
mix(
    "crack",
    0.87,
    layer("burst", 0.037, 0.437, -5, 0.91, low=88),
    layer("piston", 0.004, 0.744, 0, 1.19, 0.007, 42, 2092, release=0.4),
    layer("breach", 0.012, 0.752, -1, 1.31, 0.062, 43, 1070, release=0.35),
    layer("frost", 0.136, 0.757, -8, 1.27, 0.003, 630, pan=0.24, release=0.212),
    layer("tear", 1.183, 1.464, -11, 1.34, 0.002, 2110, pan=-0.35),
    layer("line", 0.68, 1.636, -17, 1.07, 0.022, 4820, attack=0.033, release=0.62),
    layer("piercer", 0.076, 0.523, -7, 0.9, 0.079, 364, 14500, 0.23, 0.008, 0.36),
    layer("fist", 0.051, 0.262, -2, 0.87, 0.05, 61, 580),
    layer("frost", 0.214, 0.847, -10, 1.07, 0.116, 2350, pan=-0.24, attack=0.041),
    layer("arc", 0.46, 1.48, -17, 1.3, 0.047, 3080, pan=0.22, attack=0.16, release=0.26),
    room=0.38,
    tail=1.13,
    contour=[(0.13, 1), (0.24, 0.81), (0.43, 0.55), (0.64, 0.27)],
)

# Cross, plunge, pin and riposte have distinct attacks and different
# amounts of space before the next beat.
mix(
    "cross",
    0.89,
    layer("bolt", 0.002, 0.174, -8, 0.77, low=900, release=0.119),
    layer("breach", 0.013, 0.628, 0, 1.26, 0.005, 39, 1320, release=0.273),
    layer("carve", 0.109, 0.414, -9, 0.8, 0.007, 580, pan=-0.17),
    layer("frost", 0.138, 0.61, -8, 0.86, 0.038, 960, pan=0.22, release=0.28),
    layer("wallop", 0.081, 0.554, -1, 0.93, 0.066, 41, 445, release=0.25),
    layer("ripcord", 1.193, 1.309, -8, 1.21, 0.087, 650, pan=0.26),
    layer("ray", 1.865, 2.67, -17, 1.54, 0.125, 1700, attack=0.041),
    room=0.28,
    tail=0.94,
)
mix(
    "break",
    1.05,
    layer("burst", 0.035, 0.473, -4, 0.83, low=182, high=7220, release=0.27),
    layer("fist", 0.054, 0.237, -3, 0.82, 0.01, 51, 912),
    layer("breach", 0.011, 1.06, 0, 0.98, 0.026, 36, 2410, release=0.73),
    layer("frost", 0.14, 0.942, -8, 1.18, 0.004, 1600, pan=0.23, release=0.4),
    layer("wallop", 0.081, 0.472, -2, 1.18, 0.076, 42, 280, release=0.16),
    layer("brine", 0.841, 1.7, -14, 1.24, 0.084, 1690, pan=-0.42, attack=0.03, release=0.5),
    layer("sunder", 0.023, 0.692, -10, 0.75, 0.093, 720, attack=0.012, release=0.46),
    layer("draw", 0.611, 1.41, -19, 1.56, 0.062, 2670, attack=0.064),
    layer("piston", 0, 0.724, -2, 1.14, 0.003, 44, 642, release=0.42),
    room=0.41,
    tail=1.15,
    peak=0.94,
)
# F. Dry blade contact, then just the low pressure under the reflection.
# Leave a hole in the high end for the second strike.
mix(
    "pin",
    0.64,
    layer("lash", 0.252, 0.41, -6, 0.87, low=880),
    layer("hilt", 0.221, 0.615, -10, 0.94, 0.005, 730, pan=-0.28, release=0.23),
    layer("piercer", 0.083, 0.382, -1, 1.14, low=158, high=4650, release=0.13),
    layer("wallop", 0.085, 0.401, 1, 1.41, 0.004, 68, 360, release=0.14),
    layer("fist", 0.054, 0.271, -3, 0.92, 0.012, 47, 760, release=0.107),
    layer("frost", 0.148, 0.603, -8, 1.12, 0.041, 1640, pan=0.64, release=0.16),
    layer("echo", 0.265, 0.901, -15, 1.33, 0.056, 1580, pan=-0.6, release=0.21),
    layer("surge", 0.813, 1.432, -7, 1.15, 0.094, 31, 108, attack=0.128, release=0.086),
    layer("depth", 0.145, 0.537, -9, 0.84, 0.079, 84, 358, attack=0.045, release=0.196),
    room=0.23,
    tail=0.52,
    peak=0.93,
    drive=0.73,
)
# Break the core first. The two banks of ice part with the camera's
# second impulse, 68 ms later. Leave their reflections wide as it settles.
mix(
    "rift",
    1.12,
    layer("breach", 0.008, 0.455, 2, 1.06, low=68, high=2480, release=0.28),
    layer("rake", 0.057, 0.345, -3, 0.96, low=450, high=9800, release=0.144),
    layer("piston", 0.005, 0.804, 1.5, 1.12, 0.003, 36, 365, release=0.35),
    layer("smite", 0.332, 0.741, 0, 1.07, 0.002, 89, 736, release=0.236),
    layer("wallop", 0.084, 0.436, 1, 1.21, 0.023, 53, 320, release=0.157),
    layer("carve", 0.112, 0.313, -5, 1.08, 0.006, 820, pan=0.27),
    layer("burst", 0.034, 0.592, -4, 0.83, 0.052, 195, 4700, -0.37, release=0.32),
    layer("frost", 0.149, 1.235, -3, 0.92, 0.058, 1020, pan=0.83, release=0.49),
    layer("tear", 1.28, 1.648, -5, 1.03, 0.04, 1210, pan=-0.85, release=0.12),
    layer("rain", 0.035, 0.649, -6, 0.86, 0.086, 470, 12400, -0.73, release=0.225),
    layer("echo", 0.267, 1.24, -10, 1.18, 0.145, 1350, pan=0.46, release=0.46),
    layer("arc", 0.251, 1.344, -11, 1.32, 0.131, 2700, pan=-0.68, attack=0.09, release=0.52),
    layer("sunder", 0.135, 1.05, -2, 1.21, 0.137, 37, 167, attack=0.075, release=0.31),
    room=0.46,
    tail=1.27,
    peak=0.94,
    drive=0.85,
    contour=[(0.15, 1), (0.34, 0.85), (0.64, 0.68), (1.08, 0)],
)

# R. The six images fold in quick succession. The descent cuts to near
# silence before impact. The backwash has its own attack and a longer decay.
mix(
    "fold",
    0.64,
    layer("rake", 0.057, 0.26, -6, 0.96, low=900),
    layer("burst", 0.037, 0.322, -5, 0.92, low=209),
    layer("wallop", 0.08, 0.511, -1, 0.91, 0.011, 39, 380, release=0.223),
    layer("breach", 0.021, 0.602, -2, 0.96, 0.058, 42, 1905, release=0.28),
    layer("rain", 0.074, 0.487, -6, 1.07, 0.046, 176, 5740, -0.15, release=0.09),
    layer("drift", 0.49, 1.163, -8, 1.54, 0.08, 804, pan=0.22, release=0.158),
    layer("frost", 0.135, 0.649, -6, 1.09, 0.02, 1500, pan=0.3, release=0.26),
    layer("piercer", 0.078, 0.67, -3, 0.78, 0.004, 55, 12700, release=0.32),
    layer("piston", 0.002, 0.741, 0, 0.97, 0.003, 35, 690, release=0.32),
    layer("buffet", 0.37, 2.68, -8, 4.95, 0.086, 186, 7000, 0.25),
    layer("rapids", 0.372, 2.721, -8, 5.32, 0.091, 660, 11600, -0.23),
    room=0.29,
    tail=0.65,
    peak=0.95,
    drive=0.65,
    contour=[(0.26, 1), (0.36, 0.81), (0.48, 0.5), (0.57, 0)],
)
mix(
    "thunder",
    1.64,
    layer("burst", 0.037, 0.576, -3, 0.71, low=211, high=8390),
    layer("frost", 0.135, 1.265, -5, 0.96, 0.004, 760, pan=-0.21),
    layer("breach", 0.014, 1.894, 0, 0.94, 0.011, 35, 2710, release=1.53),
    layer("fist", 0.049, 0.278, -2, 0.85, 0.038, 45, 1840),
    layer("smite", 0.001, 1.69, -3, 0.86, 0.049, 38, 2160, release=1.44),
    layer("rend", 0.24, 0.69, -4, 0.82, 0.085, 50, 4630, 0.16),
    layer("tear", 1.143, 1.462, -9, 0.91, 0.021, 1400, pan=0.32),
    layer("current", 0.152, 1.23, -15, 0.74, 0.173, 3650, pan=0.21, attack=0.11, release=1.11),
    layer("piston", 0.001, 1.14, 1, 0.89, 0.001, 36, 700, release=0.81),
    layer("piercer", 0.079, 0.64, -6, 0.73, 0.013, 856, 12930, release=0.31),
    layer("needle", 0.623, 1.36, -15, 1.46, 0.046, 1700, pan=0.27, attack=0.014),
    layer("wisp", 0.379, 0.922, -11, 0.83, 0.025, 2700, pan=-0.21, attack=0.026),
    room=0.38,
    tail=1.41,
    peak=0.95,
    drive=0.72,
    contour=[(0.115, 1), (0.23, 0.78), (0.36, 0.5), (0.59, 0.12), (1.04, 0)],
)
mix(
    "return",
    1.96,
    layer("lash", 0.248, 0.67, -6, 0.82, low=722),
    layer("sunder", 0.023, 1.23, -1, 0.94, 0.011, 41, 4630),
    layer("breach", 0.013, 2.36, -2, 1.24, 0.028, 41, 2940, release=0.99),
    layer("burst", 0.04, 0.61, -6, 0.96, 0.045, 114, 9210, 0.22),
    layer("wallop", 0.081, 0.61, -1, 0.96, 0.075, 38, 430),
    layer("frost", 0.14, 1.793, -6, 1.07, 0.074, 1180, pan=-0.27, release=0.83),
    layer("line", 0.603, 1.946, -18, 0.93, 0.018, 3740, pan=0.23, attack=0.041, release=1.17),
    layer("current", 0.048, 0.651, -13, 1.22, 0.067, 3670, pan=-0.25, attack=0.031, release=0.266),
    layer("depth", 0.143, 2.59, -7, 1.1, 0.113, 38, 920, attack=0.14, release=1.54),
    layer("piston", 0.003, 1, 0, 1.51, 0.008, 35, 750, release=0.28),
    layer("piercer", 0.082, 0.57, -6, 0.94, 0.007, 240, 15600, 0.17),
    layer("rain", 0.17, 0.699, -9, 0.94, 0.096, 316, 4500, -0.19, release=0.23),
    layer("brine", 0.782, 1.788, -12, 1.16, 0.102, 1610, pan=0.28, attack=0.13, release=0.391),
    room=0.38,
    tail=1.52,
    peak=0.94,
    drive=0.65,
    contour=[(0.3, 1), (0.48, 0.84), (0.87, 0.52), (1.42, 0.18)],
)

# An edge of light for the parry and the sword fan. The moving water is
# audible on a miss, unlike the hit layers above.
mix(
    "guard",
    0.86,
    layer("sunder", 0.024, 0.64, -2, 1.36, low=98, high=4540, release=0.3),
    layer("lash", 0.248, 0.43, -7, 0.84, low=860),
    layer("wisp", 0.482, 1.35, -12, 0.72, 0.004, 2030, attack=0.016, release=0.57),
    layer("ray", 1.955, 2.84, -16, 1.28, 0.04, 1400, attack=0.024, release=0.23),
    layer("fist", 0.052, 0.279, 0, 1.06, low=59, high=830),
    layer("piston", 0.004, 0.787, -1, 1.06, low=43, high=568, release=0.4),
    room=0.38,
    tail=1.02,
)
mix(
    "mirror",
    0.68,
    layer("lunge", 0.885, 2.233, 0, 2.55, low=113, attack=0.214),
    layer("arc", 0.085, 0.76, -20, -0.97, low=2650, pan=0.21, attack=0.35, release=0.28),
    layer("wisp", 0.138, 0.931, -14, 1.14, low=2370, pan=-0.22, attack=0.19),
    layer("ray", 1.789, 2.79, -13, 1.47, 0.022, 1760, pan=0.12, attack=0.114, release=0.33),
    room=0.26,
    peak=0.71,
)
mix(
    "lace",
    0.98,
    layer("foam", 2.68, 4.54, -3, 1.87, low=480, pan=-0.23, attack=0.015, release=0.5),
    layer("brine", 0.58, 1.94, -6, 1.47, low=1700, pan=0.43, attack=0.075, release=0.61),
    layer("ray", 2.026, 2.98, -7, 0.95, low=970, pan=-0.23, attack=0.033, release=0.33),
    tail=1.06,
    room=0.33,
    peak=0.59,
)
mix(
    "undertone",
    2.88,
    layer("cavern", 0, 2.4, 0, 1.62, low=32, high=603, release=0.81),
    layer("piston", 0.001, 1.16, -3, 0.92, 0.017, 37, 360, release=0.57),
    layer("depth", 0.123, 2.7, -7, 0.78, low=48, high=354, attack=0.09, release=1.8),
    layer("veil", 0.095, 3.39, -5, 0.93, low=166, high=2960, attack=0.12, release=1.78),
    layer("aura", 0.12, 3.1, -8, 0.921, low=300, high=3500, attack=0.21, release=1.16),
    layer("gale", 0.39, 2.71, -5, 0.94, 0.31, 41, 660, attack=0.65, release=1.16),
    tail=1.34,
    room=0.29,
    peak=0.94,
    drive=0.46,
    contour=[(0.28, 1), (0.66, 0.82), (1.5, 0.76), (2.26, 0.55), (2.65, 0.08)],
)
mix(
    "pour",
    1.46,
    layer("foam", 0.653, 3.854, 0, 2.39, low=320, attack=0.33, release=0.55),
    layer("deep", 0.613, 2.773, -10, 1.85, 0.05, 420, 3550, -0.16, 0.153, 0.434),
    layer("ray", 1.032, 2.75, -13, 1.02, low=1940, pan=0.24, attack=0.35, release=0.27),
    peak=0.62,
)
mix(
    "toll",
    0.93,
    layer("sunder", 0.026, 0.639, -6, 1.19, low=140, high=2900, release=0.32),
    layer("cavern", 0.002, 0.792, 0, 2.32, 0.003, 43, 700),
    layer("draw", 0.544, 1.344, -10, 1.04, low=1540, attack=0.01, release=0.4),
    layer("piercer", 0.083, 0.342, -9, 0.94, 0.002, 930, 9800, -0.11, 0.003, 0.16),
    layer("ray", 1.965, 2.91, -18, 1.21, 0.018, 1530, pan=0.27, attack=0.029),
    layer("line", 0.686, 1.455, -14, 0.83, 0.019, 2470, pan=-0.21, attack=0.025, release=0.5),
    room=0.46,
    tail=1.19,
    peak=0.9,
    drive=0.57,
)
mix(
    "refract",
    0.82,
    layer("gale", 0.13, 0.83, 0, 0.96, low=43, high=2150, attack=0.14, release=0.18),
    layer("piercer", 0.091, 0.607, -9, -0.81, 0.083, 351, 5420, attack=0.34, release=0.073),
    layer("wisp", 0.128, 0.699, -16, 0.793, low=2250, attack=0.12, release=0.19),
    layer("brine", 0.722, 1.723, -19, -1.49, 0.096, 1660, pan=0.29, attack=0.245, release=0.221),
    room=0.27,
    peak=0.85,
)
mix(
    "swell",
    1.89,
    layer("foam", 2.425, 4.995, -4, 1.34, low=168, attack=0.13, release=1.03),
    layer("gale", 0.678, 2.868, -3, 0.98, low=39, high=450, attack=0.163, release=1.51),
    layer("deep", 0.473, 2.452, -15, 1.37, 0.11, 270, 4450, 0.26, 0.33, 0.85),
    layer("brine", 0.905, 2.473, -17, 1.09, 0.04, 1890, pan=-0.35, attack=0.19, release=1),
    room=0.34,
    tail=1.16,
    peak=0.87,
)
