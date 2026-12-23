"""Edit all Stable Audio 3 sessions or named cues. Offsets and lengths are in seconds."""
from pathlib import Path
import sys
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt

here = Path(__file__).resolve().parent
dest = here.parents[3] / 'public' / 'sfx'
rate = 32000

def cue(name, seconds, *layers):
    if len(sys.argv) > 1 and name not in sys.argv[1:]:
        return
    mix = np.zeros((round(seconds * rate), 2))
    for source, start, length, speed, delay, gain, pan in layers:
        raw, hz = sf.read(here / (source + '.wav'), always_2d=True)
        s = raw[round(start * hz):round((start + length * abs(speed)) * hz)]
        if speed < 0:
            s = s[::-1]
        s = resample_poly(s, rate, round(hz * abs(speed)), axis=0)
        s = sosfilt(butter(2, 42, fs=rate, btype='highpass', output='sos'), s, axis=0)
        out = mix[round(delay * rate):][:len(s)]
        s = s[:len(out)]
        t = np.arange(len(s)) / rate
        s *= np.minimum(1, np.minimum(t / .002, (t[-1] - t) / min(.15, .32*length)))[:, None]
        out += s * gain * np.sqrt([1 - pan, 1 + pan]) / max(.001, abs(s).max())
    mix = np.tanh(mix * 1.24)
    mix *= .81 / abs(mix).max()
    path = 'at_spray' if name == 'spray' else 'kn_fw_' + name
    sf.write(dest / (path + '.wav'), mix, rate, subtype='PCM_16')
    print(path, round(np.sqrt((mix**2).mean()), 3), round(np.argmax(abs(mix).max(axis=1) > .06) * 1000 / rate))

cue('legs', 1.02, ('carapace', 1.29, 1.01, 1.61, 0, 1, -.2), ('carapace', 1.84, .69, 1.22, .22, .58, .6))
cue('pluck', .79, ('spool', .37, .73, 1.17, 0, 1, -.2), ('chime', .046, .67, 1.53, .12, .24, .24))
cue('hiss', 1.05, ('rasp', .59, 1.04, 1.44, 0, .75, 0), ('rush', .42, .62, 1.25, .21, .35, .31))
cue('swipe', .37, ('rush', .59, .35, 1.5, 0, .85, -.1), ('snap', 1.5, .14, -1.29, .10, .28, .31))
cue('snap', .42, ('snap', 1.538, .21, .89, 0, .83, 0), ('wood', .117, .38, 1.32, 0, .68, 0),
    ('carapace', 2.17, .3, 1.59, .087, .55, -.27))
cue('crack', .53, ('snap', 1.538, .2, .69, 0, .85, 0), ('lash', .044, .49, .92, .003, .57, -.23),
    ('wood', .117, .4, .84, .004, .82, 0), ('carapace', 2.17, .33, 1.63, .13, .46, .24))
cue('split', 1.03, ('snap', 1.538, .32, .54, 0, .97, .17), ('lash', .045, .83, .67, .007, .74, -.32),
    ('wood', .117, .66, .62, 0, 1, 0), ('rush', .877, .94, .97, .035, .52, .23))
cue('wake', 3.91, ('choir', .1, 3.88, .93, 0, .83, .1), ('choir', 1.41, 2.38, -.69, 1.42, .34, -.35))
cue('latch', .39, ('latch', 1.18, .38, 1.19, 0, 1, .21), ('latch', .081, .3, .98, .066, .56, -.42))
cue('bell', .91, ('chime', .048, .87, .81, 0, .83, 0), ('spool', .39, .67, 1.41, .068, .27, -.26))
cue('door', .57, ('wood', .118, .51, .84, 0, .93, -.05), ('latch', 1.19, .45, 1.27, .01, .56, .28),
    ('wood', .119, .47, .54, .041, .49, -.32))
cue('bury', 1.02, ('wood', .118, .83, .48, 0, 1, 0), ('latch', .086, .49, .64, .014, .66, .21),
    ('lash', .041, .71, .78, .045, .55, -.22), ('choir', 2.31, .87, 1.13, .125, .28, 0))
cue('contact', .39, ('wood', .116, .36, .78, 0, .85, 0), ('snap', 1.535, .26, .58, 0, .72, 0))
cue('spray', 1.42, ('drop', .022, .51, .79, 0, .81, -.18), ('drop', 2.277, .52, .73, .26, .46, .25),
    ('drop', .015, .48, .68, .622, .29, -.14), ('drop', 2.281, .39, .77, .919, .16, .18))
