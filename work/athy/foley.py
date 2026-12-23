"""Render the two short effects for the last page at the court's 32 kHz mix rate."""
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

rate = 32000
random = np.random.default_rng(2491)
out = Path('public/sfx')


def hit(length, low, high):
    wave = random.normal(size=length)
    band = butter(2, [low, high], 'bandpass', fs=rate, output='sos')
    x = sosfilt(band, wave)
    return x / np.std(x)


def write(name, mix):
    # Short, asymmetric early reflections off the marble.
    for i, delay in enumerate([.014, .032, .051, .083, .116, .165]):
        n = round(rate * delay)
        mix[n:] += mix[:-n, ::-1] * (.18 * .74**i)
    mix[-2600:] *= np.linspace(1, 0, 2600)[:, None] ** 2
    mix *= .93 / np.max(np.abs(mix))
    wavfile.write(out / ('at_' + name + '.wav'), rate, (mix * 32767).astype('int16'))


def render():
    t = np.arange(round(.86 * rate)) / rate
    # A short hard contact followed by a much slower, muffled resonance.
    pitch = 64 * t + 2.1 * (1 - np.exp(-63*t))
    low = .83 * np.sin(2*np.pi*pitch) * np.exp(-21*t)
    knock = hit(len(t), 93, 480) * np.exp(-42*t)
    impact = np.stack([low + .58*knock + .24*hit(len(t), 800, 4100)*np.exp(-111*t)
                       + .12*hit(len(t), 130, 870)*np.exp(-16*t) for _ in range(2)], axis=1)
    impact *= (1 - np.exp(-1100*t))[:, None]
    write('impact', impact)

    t = np.arange(round(2.03*rate)) / rate
    mix = np.zeros((len(t), 2))
    for start, gain, decay, pan in [(0, 1., .25, -.2), (.36, .71, .18, -.32), (.75, .46, .19, .28)]:
        k = round(start*rate)
        u = t[:len(t)-k]
        hiss = hit(len(u), 830, 7400)
        wet = hit(len(u), 160, 1550) * (.3 + abs(hit(len(u), 15, 84)))
        spray = gain * (wet + .53*hiss) * np.exp(-u/decay) * (1 - np.exp(-370*u))
        mix[k:] += spray[:, None] * np.array([1-pan, 1+pan])
    # Small bubbles have a rising pitch and a shorter life than large drops.
    for i in range(520):
        k = round(rate * (random.exponential(.39) if i < 350 else .62+random.random()**1.5))
        if k >= len(t):
            continue
        u = t[:min(2900, len(t)-k)]
        f = random.uniform(380, 2100)
        phase = f * (u + 8*u**2)
        drop = np.sin(2*np.pi*phase)*np.exp(-(.06*f+40)*u)*(1-np.exp(-1300*u))
        pan = random.uniform(-.63, .63)
        mix[k:k+len(u)] += drop[:, None] * random.uniform(.13, .95) * np.array([1-pan, 1+pan])
    write('spray', mix)


if __name__ == '__main__':
    render()
