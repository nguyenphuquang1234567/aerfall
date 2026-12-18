"""Master the two sword voices separately. Time in seconds from the first cast frame."""

from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt


root = Path(__file__).parent
rate = 32000


def load(file):
    a, r = sf.read(file, always_2d=True)
    a = resample_poly(a, rate, r, axis=0)
    return sosfilt(butter(2, 32, fs=rate, btype="highpass", output="sos"), a, axis=0)


def fade(a, start, end):
    t = np.arange(len(a)) / rate
    return a * np.minimum(1, np.minimum(t / start, (t[-1] - t) / end))[:, None]


def gain(a, target):
    return a * (target / max(0.0001, np.sqrt((a * a).mean())))


def save(k, x):
    y = 0.94 * np.tanh(x / 0.94)
    print(k, len(y) / rate, round(np.max(abs(y)), 3), round(np.sqrt(np.mean(y * y)), 3))
    sf.write("public/sfx/kn_" + k + ".wav", y, rate)


def get(k):
    return load(root / (k + ".wav"))


for key, offset, target, tail in [
    ("carmine", 0.022, 0.119, 0.53),
    ("ivory", 0.354, 0.131, 0.43),
    ("spindle", 0, 0.082, 0.65),
    ("harrow", 0.04, 0.112, 0.78),
    ("coronet", 0, 0.154, 1.48),
]:
    x = gain(fade(get(key)[int(offset * rate) :], 0.002, tail), target)
    if key != "spindle":
        t = np.arange(len(x))[:, None] / rate
        x += (
            0.36
            * np.sin(
                2
                * np.pi
                * ((45 if key == "coronet" else 68) * t + 3 * (1 - np.exp(-26 * t)))
            )
            * np.exp(-(3 if key == "coronet" else 10) * t)
        )
    save(key, x)
mix = np.zeros((int(rate * 36.8), 2))


def place(s, w):
    i = round(s * rate)
    part = mix[i : i + len(w)]
    part += w[: len(part)]


def cue(s, k, l, d, attack, tail):
    place(s, fade(gain(get(k)[: int(rate * d)], l), attack, tail))


cue(0, "locket", 0.09, 8.6, 0.21, 3.7)
cue(4.71, "double", 0.108, 14, 2.25, 1.2)
cue(17.02, "double", 0.094, 9, 1.1, 2)
cue(20.86, "vault", 0.154, 10.85, 3, 0.69)
cue(32.34, "release", 0.079, 4.46, 0.92, 0.94)
for s in [5.69, 7.41, 9.48, 13.69, 15.49, 19.44, 21.17, 25.04, 28.59, 32.07]:
    w = gain(get("ivory")[16000:30000][::-1], 0.043)
    place(s - len(w) / rate, fade(w, 0.25, 0.018))
# Yuki / Eleven v4, take 1, recorded as one directed sequence.
voice = load(root / "kurome-ja.wav")
clock = np.arange(len(mix)) / rate
for s, l, h in [
    (0.56, 0, 2.04),
    (3.23, 3.01, 5.35),
    (10.05, 6.27, 8.47),
    (16.32, 9.32, 11.74),
    (25.72, 12.52, 14.77),
    (33.46, 15.60, 18),
]:
    w = fade(gain(voice[round(l * rate) : round(h * rate)], 0.171), 0.007, 0.086)
    end = s + len(w) / rate
    mix *= (
        1
        - 0.55
        * np.clip(np.minimum(clock - s + 0.31, end + 0.33 - clock) * 3.7, 0, 1)[:, None]
    )
    place(s, w)
    for j in range(5):
        place(
            s + 0.135 + 0.101 * j,
            w * 0.105 * 0.64**j * np.array([1, 0.43])[:: (-1) ** j],
        )
save("heirloom", fade(mix, 0.02, 0.51))
