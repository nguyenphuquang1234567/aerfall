"""Offline processing for the Thiên Kính sound bank. All times are seconds."""

from fractions import Fraction
from functools import lru_cache
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.ndimage import uniform_filter1d
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt, sosfiltfilt

ROOT = Path(__file__).resolve().parent
RATE = 48000
OUTPUT = ROOT.parents[1] / "public/sfx"


def samples(seconds):
    return round(seconds * RATE)


@lru_cache(None)
def recording(name):
    x, sr = sf.read(ROOT / "foley" / (name + ".flac"))
    assert sr == RATE and x.shape[1] == 2
    # A few passes have opposing polarity in the two channels. Keep the
    # main rush of wind audible when a phone sums the channels.
    if np.corrcoef(x.T)[0, 1] < -0.2:
        x[:, 1] *= -1
    return x


def band(x, low, high):
    return sosfilt(butter(2, [low, high], fs=RATE, btype="bandpass", output="sos"), x, axis=0)


def level(x):
    energy = (x * x).mean(axis=1)
    return np.sqrt(uniform_filter1d(energy, samples(0.018), mode="constant").max())


def place(x, db, at, attack, release, pan=0):
    t = np.arange(len(x)) / RATE
    fade = np.minimum(t / attack, 1) * np.minimum(t[::-1] / release, 1) ** 2
    x = x * fade[:, None]
    gain = 10 ** (db / 20) / level(x)
    return samples(at), x * gain * np.sqrt([1 - pan, 1 + pan])


def cut(name, start, end, db, speed=1, at=0, low=33, high=14700, pan=0, attack=0.001, release=0.05):
    """Trim and pitch a recording. Negative speeds read the cut in reverse."""
    x = recording(name)[samples(start):samples(end)]
    ratio = Fraction(1 / abs(speed)).limit_denominator(160)
    x = resample_poly(x if speed > 0 else x[::-1], ratio.numerator, ratio.denominator, axis=0)
    return place(band(x, low, high), db, at, attack, release, pan)


def weight(hz, decay, db=0, at=0.006, rise=0.015):
    """A short pressure front followed by a lower, less coherent rumble."""
    t = np.arange(samples(decay * 5)) / RATE
    rng = np.random.default_rng(round(100 * hz))
    noise = band(rng.normal(size=len(t)), hz * 0.54, hz * 1.58)
    # Pressure settles quickly. Keep some harmonics above the subwoofer
    # range so the body of the hit survives laptop playback.
    freq = hz * (0.78 + 0.32 * np.exp(-t / 0.055) + 0.93 * np.exp(-t / 0.006))
    phase = 2 * np.pi * np.cumsum(freq) / RATE
    air = noise / noise.std()
    punch = np.sin(phase) + 0.29 * np.sin(phase * 2.09) + 0.15 * np.cos(phase * 3.43)
    y = np.tanh((0.92 * punch * np.exp(-t / (2 * decay)) + 0.72 * air) * np.exp(-t / (decay * 1.22)))
    return place(band(y[:, None], 29, 300), db + 3.5, at, rise, decay)


def steel(hz, decay, db, at=0.002, bend=0.04, pan=0, attack=0.002):
    """Excite paired, slightly detuned bending modes of the blade."""
    t = np.arange(samples(decay * 5)) / RATE
    y = np.zeros((len(t), 2))
    for i, (ratio, gain) in enumerate(((1, 0.52), (2.73, 1), (5.31, 0.64), (8.64, 0.45), (12.71, 0.29))):
        f = hz * ratio
        if f > 14500:
            break
        phase = 2 * np.pi * f * (t + bend * 0.036 * (1 - np.exp(-t / 0.036)))
        envelope = gain * np.exp(-t * (1 + 0.14 * i) / decay)
        for channel in range(2):
            y[:, channel] += envelope * (
                np.sin(phase + i) + 0.56 * np.cos(phase * (1.0023 - 0.0041 * channel) + i * 2)
            )
    return place(y, db, at, attack, decay, pan)


@lru_cache(None)
def reflections(length):
    # Short asymmetric reflections, followed by diffuse scatter. Leave
    # the direct attack in the centre and the very low end out of the room.
    t = np.arange(samples(length)) / RATE
    ir = np.random.default_rng(718).normal(size=(len(t), 2))
    ir *= (np.minimum(1, t / 0.064) ** 2 * np.exp(-6.9 * t / length))[:, None]
    ir /= np.linalg.norm(ir, axis=0)
    for dt, l, r in [(0.013, 0.46, 0.19), (0.031, 0.11, 0.37), (0.058, -0.18, 0.09)]:
        ir[samples(dt)] += [l, r]
    return ir


def mix(name, length, *layers, peak=0.91, drive=0.46, room=0.27, tail=0.91, contour=None):
    y = np.zeros((samples(length), 2))
    for start, x in layers:
        dst = y[start:start + len(x)]
        dst += x[:len(dst)]
    mid = y.mean(axis=1, keepdims=True)
    side = sosfiltfilt(butter(2, 153, btype="highpass", fs=RATE, output="sos"), y - mid, axis=0)
    y = mid + 0.62 * side
    y += room * fftconvolve(band(y, 185, 9700), reflections(tail), axes=0)[:len(y)]
    if contour:
        times, gains = zip(*contour)
        y *= np.interp(np.arange(len(y)) / RATE, times, gains)[:, None]
    # Saturate only the largest excursions, then leave room for the
    # independently triggered movement pass and the game's compressor.
    y = np.tanh(y * (drive / level(y)))
    y[-1440:] *= np.linspace(1, 0, 1440)[:, None] ** 2
    y = resample_poly(y, 2, 3, axis=0)
    y *= peak / np.max(abs(y))
    assert np.isfinite(y).all() and 0 < peak < 1
    sf.write(OUTPUT / ("zk_" + name + ".wav"), y, 32000, subtype="PCM_16")
