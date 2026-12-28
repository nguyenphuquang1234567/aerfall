"""Re-cut Vesper Tempest from the two supplied files. Pass MP3 and MP4 paths in that order."""

from pathlib import Path
import subprocess
import sys
import numpy as np
import soundfile as sf
from scipy import signal
from scipy.ndimage import gaussian_filter

out = Path(__file__).resolve().parents[4] / "public/sfx"
rate = 48000
rng = np.random.default_rng(54117)


def decode(path):
    raw = subprocess.check_output(
        [
            "ffmpeg",
            "-loglevel",
            "error",
            "-i",
            path,
            "-vn",
            "-ac",
            "2",
            "-ar",
            str(rate),
            "-f",
            "f32le",
            "-",
        ]
    )
    return np.frombuffer(raw, "<f4").reshape(-1, 2)


music = decode(sys.argv[1])
clip = decode(sys.argv[2])[: 20 * rate]


def band(x, lo, hi):
    return signal.sosfilt(
        signal.butter(2, [lo, hi], fs=rate, btype="bandpass", output="sos"), x, axis=0
    )


# The guide track starts at the very same sample as the MP3. Subtract it
# before cutting out the effects. Suppress residual AAC energy in bins that
# still closely follow the guide. The same mask preserves the stereo field.
def separate(x, guide):
    def spectrum(a):
        return signal.stft(a.T, fs=rate, nperseg=2048, noverlap=1536)[2]

    ref = spectrum(guide)
    residual = spectrum(x) - 0.273 * ref
    energy = lambda y: gaussian_filter(np.mean(abs(y) ** 2, axis=0), (1.4, 1.4))
    mask = energy(residual) / (energy(residual) + 0.0036 * energy(ref) + 1e-12)
    return signal.istft(residual * mask, fs=rate, nperseg=2048, noverlap=1536)[1].T[
        : len(x)
    ]


fx = separate(clip, music[: len(clip)])


def take(start, end, speed=1.0, lo=38, hi=16000):
    raw = fx[round(start * rate) : round(end * rate)]
    return band(signal.resample_poly(raw, 100, round(100 * speed), axis=0), lo, hi)


def clock(length):
    return np.arange(round(rate * length)) / rate


def envelope(t, points):
    return np.interp(t, *zip(*points))[:, None]


def pressure(length, top, bottom, decay):
    # Single non-periodic shock transient, with a fast pitch drop.
    t = clock(length)
    phase = bottom * t + (top - bottom) * 0.037 * (1 - np.exp(-t / 0.037))
    return (np.sin(2 * np.pi * phase) * np.exp(-t * decay))[:, None]


def air(length, lo, hi, peak, fall):
    t = clock(length)
    x = band(rng.normal(size=(len(t), 2)), lo, hi)
    env = np.minimum(1.0, t / max(0.0001, peak)) ** 2 * np.exp(
        -fall * np.maximum(0.0, t - peak)
    )
    return x * env[:, None]


def layer(x, delay=0.0, weight=1.0, pan=0.0, fade=0.005, tail=0.11):
    return delay, x, weight, pan, fade, tail


def write(name, x):
    sf.write(out / ("v_vt_" + name + ".wav"), x, rate, subtype="PCM_16")


def cue(name, length, level, *layers):
    t = clock(length)
    mix = np.zeros((len(t), 2))
    for delay, sound, amount, pan, fade, tail in layers:
        start = round(rate * delay)
        sample = sound[: len(t) - start]
        age = t[: len(sample)]
        env = envelope(
            age, [(0, 0), (fade, 1), (max(fade, age[-1] - tail), 1), (age[-1], 0)]
        )
        sample = sample * env * np.sqrt([1 - pan, 1 + pan])
        mix[start : start + len(sample)] += (
            amount * sample / max(1e-7, np.max(abs(sample)))
        )
    # A soft knee leaves headroom for overlapping voices and the master compressor.
    x = np.tanh(1.31 * mix)
    write(name, x * (level / np.max(abs(x))))


# Keep the phrase under the same gestures as the film. At the last downbeat
# splice to the MP3's own closing accent, letting its natural release ring out.
t = clock(17.4)
base = music[round(3.17 * rate) : round(3.17 * rate) + len(t)]
ending = music[round(15.94 * rate) : round(15.94 * rate) + len(t)]
cross = envelope(t, [(15.74, 0), (16.04, 1)])
bed = base * np.cos(cross * np.pi / 2) + ending * np.sin(cross * np.pi / 2)
gain = envelope(
    t,
    [
        (0, 0),
        (0.07, 0.89),
        (3.7, 0.89),
        (6.2, 0.79),
        (9.9, 0.84),
        (12.3, 0.73),
        (14.4, 0.84),
        (15.96, 0.73),
        (16.2, 0.86),
        (16.78, 0.77),
        (17.36, 0),
    ],
)
for hit in [2.44, 3.29, 5.26, 5.57, 5.99, 9.45, 12.8, 14.91, 16.06]:
    gain *= envelope(
        t, [(hit - 0.12, 1), (hit - 0.028, 0.57), (hit + 0.08, 0.57), (hit + 0.29, 1)]
    )
write("music", bed * gain * 0.86)

cue(
    "sleeve",
    0.79,
    0.36,
    layer(take(3.56, 4.22, 0.87, 110), fade=0.045),
    layer(air(0.62, 170, 1600, 0.33, 12), 0, 0.38, -0.3),
)


# Short, irregular contact sparks and hard-panned glass reflections.
def splinter_hits(n, duration, glass):
    pulses = []
    for i in range(n):
        u = rng.uniform()
        start = u * duration
        width = rng.uniform(0.009, 0.034)
        if glass:
            t = clock(0.24)
            freq = rng.uniform(2600, 8000)
            shard = sum(
                np.sin(t * 2 * np.pi * f) * np.exp(-t * decay)
                for f, decay in [(freq, 33), (freq * 1.451, 59), (freq * 1.987, 80)]
            )
            x = shard[:, None]
        else:
            x = air(0.082, 1030, 14000, 0.0007, 2.3 / width)
        pulses.append(
            layer(
                x,
                start,
                rng.uniform(0.04, 0.23) * (1 - u * 0.58),
                rng.uniform(-0.83, 0.83),
                0.0004,
                0.031,
            )
        )
    return pulses


cue(
    "arc",
    1.02,
    0.53,
    layer(take(4.03, 5.02), fade=0.053),
    layer(air(0.73, 2000, 12900, 0.32, 8), 0.01, 0.36, 0.28),
    *splinter_hits(35, 0.92, False),
)
for name, start, speed, pan in [
    ("thunder", 4.15, 1.05, -0.25),
    ("return", 5.37, 0.79, 0.27),
]:
    arcs = []
    for k in range(7):
        arcs.append(
            layer(
                air(0.18, 1200, 13400, 0.0015, 64),
                0.003 + k**1.7 * 0.006,
                0.5 / (1 + 0.52 * k),
                pan if k % 2 else -pan,
                0.001,
                0.04,
            )
        )
    cue(
        name,
        1.48,
        0.96,
        layer(take(start, start + 0.62, speed, 160), 0, 0.89, pan, 0.0007),
        layer(take(2.57, 3.6, 0.73 * speed, 31, 390), 0, 0.70, 0, 0.003, 0.35),
        layer(pressure(0.76, 209, 49 * speed, 7), 0, 0.64, 0, 0.0006),
        layer(air(1.3, 41, 215, 0.055, 3.8), 0.086, 0.59, -pan),
        *arcs,
    )

cue("glass", 1.27, 0.54, layer(take(6.29, 7.57, 1.02, 145), fade=0.069))
cue(
    "chime",
    0.95,
    0.40,
    layer(take(13.04, 13.88, 0.81, 850), fade=0.032),
    layer(take(6.42, 7.4, 0.79, 2400), 0.054, 0.45, -0.38, 0.12),
)
# The flanks peel away first. Each pass has its own high-frequency air cut.
cuts = [
    layer(
        air(0.39, 1600 + 210 * i, 8700, 0.27, 17),
        0.055 * i + 0.27,
        0.41,
        (-1) ** i * 0.67,
        0.06,
        0.056,
    )
    for i in range(9)
]
cue(
    "hail",
    1.11,
    0.71,
    layer(take(7.31, 8.16, 0.79, 83), fade=0.11),
    layer(air(0.95, 110, 920, 0.85, 7), 0.056, 0.76, 0.13, 0.11, 0.048),
    *cuts,
)
cue(
    "freeze",
    1.37,
    0.95,
    layer(take(8.132, 8.94, 0.9), fade=0.001),
    layer(take(8.17, 8.86, 0.66, 1550), 0.118, 0.54, 0.51, 0.001, 0.23),
    layer(take(8.18, 8.79, 1.19, 870), 0.053, 0.47, -0.54, 0.002),
    layer(pressure(0.61, 282, 69, 10), 0, 0.62, 0, 0.001),
    layer(air(1.08, 3000, 13600, 0.045, 4.1), 0.098, 0.21, -0.29),
    *splinter_hits(38, 1.07, True),
)
cue(
    "gale",
    3.36,
    0.73,
    layer(take(9.29, 12.76, 1.04, 38), fade=0.16, tail=0.18),
    layer(air(3.17, 38, 151, 2.61, 1.6), 0.027, 0.64),
)
cue(
    "splinter",
    1.23,
    0.54,
    layer(take(11.02, 12.51, 1.26, 130), fade=0.11),
    layer(take(16.32, 16.87, 1.13, 560), 0.34, 0.27, -0.19, 0.08),
)
cue(
    "break",
    1.02,
    0.82,
    layer(take(10.59, 11.42, 0.72, 27, 1130), fade=0.006, tail=0.32),
    layer(air(0.83, 130, 3890, 0.018, 5.1), 0, 0.64),
    layer(pressure(0.8, 122, 43, 6), 0, 0.74),
    layer(take(8.27, 8.82, 1.27, 2700), 0.083, 0.23, 0.32),
)
cue("draw", 0.79, 0.62, layer(take(13.02, 13.8), fade=0.05))
cue(
    "fall",
    2.04,
    0.89,
    layer(take(13.71, 15.91, 1.09), fade=0.16, tail=0.069),
    layer(air(1.87, 63, 420, 1.8, 9), 0.104, 0.6, 0.22, tail=0.05),
)
cue(
    "quake",
    2.38,
    0.97,
    layer(take(15.906, 17.36, 0.88), 0, 1, 0, 0.001, 0.42),
    layer(pressure(1.9, 157, 34, 3.6), 0, 0.74, 0, 0.0009),
    layer(air(1.34, 77, 770, 0.023, 3.7), 0.032, 0.55, 0.1),
    layer(take(2.64, 3.62, 0.49, 36, 271), 0.13, 0.62, -0.18, 0.021, 0.42),
)
cue(
    "stone",
    1.35,
    0.61,
    layer(take(16.1, 17.19, 0.78, 100), fade=0.09, tail=0.36),
    layer(take(11.8, 12.75, 1.06, 220), 0.125, 0.72, 0.51, 0.055),
)
cue(
    "wake",
    1.11,
    0.86,
    layer(take(17.88, 18.97, 1, 75), fade=0.03),
    layer(air(0.83, 221, 3800, 0.21, 4.7), 0.018, 0.56),
    layer(pressure(0.67, 292, 61, 7), 0.176, 0.47),
)
cue(
    "burst",
    1.66,
    0.96,
    layer(take(18.27, 19.94, 0.88), 0, 0.87, 0, 0.003, 0.32),
    layer(take(15.91, 16.91, 1.26, 50, 630), 0, 0.45, 0.09, 0.001),
    layer(pressure(1.6, 240, 44, 5), 0, 0.88, 0, 0.001),
    layer(air(1.29, 1360, 8000, 0.019, 3.68), 0.03, 0.38, 0.31),
)

# Three distinct attacks. The first two must decay far enough to let the
# player pick out the accelerating swish before the final, heavier impact.
cue(
    "shear",
    0.51,
    0.83,
    layer(take(8.128, 8.58, 1.28, 480), 0, 0.69, -0.32, 0.001),
    layer(air(0.37, 104, 1300, 0.009, 15), 0, 0.67),
    layer(pressure(0.4, 290, 64, 15), 0, 0.75, 0, 0.001),
    *splinter_hits(9, 0.26, True),
)
cue(
    "crush",
    0.65,
    0.93,
    layer(take(8.145, 8.73, 1.04, 112), 0, 0.84, 0.29, 0.001),
    layer(air(0.35, 4000, 12000, 0.013, 16), 0, 0.5),
    layer(pressure(0.57, 212, 49, 10), 0, 0.81, 0, 0.001),
    layer(take(15.91, 16.33, 1.25, 61, 408), 0.027, 0.45),
    *splinter_hits(14, 0.29, True),
)
cue(
    "grind",
    0.79,
    0.94,
    layer(take(11.04, 11.91, 1.16, 78), 0, 0.74, 0.09, 0.002),
    layer(pressure(0.6, 157, 47, 8), 0, 0.76),
    layer(take(16.33, 16.92, 1.12, 470), 0, 0.41),
)
