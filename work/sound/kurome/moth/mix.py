"""Stable Audio 3 sessions -> stereo runtime cues. All offsets in seconds."""
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt

root = Path(__file__).resolve().parents[4]
raw = Path(__file__).resolve().parent
dest = root / 'public/sfx'
rate = 32000

# Track, offset, rate (negative reverses), length, start, gain, panorama.
def mix(name, length, *layers):
    out = np.zeros((round(rate*length), 2))
    for file, offset, speed, size, delay, amp, pan in layers:
        x, hz = sf.read(raw / (file + '.wav'), always_2d=True)
        x = x[round(hz*offset):round(hz*(offset+abs(speed)*size))]
        if speed < 0:
            x = x[::-1]
        x = resample_poly(x, rate, round(hz*abs(speed)), axis=0)
        x = sosfilt(butter(2, 34, fs=rate, btype='highpass', output='sos'), x, axis=0)
        buf = out[round(rate*delay):][:len(x)]
        x = x[:len(buf)]
        t = np.arange(len(x))/rate
        fade = np.minimum(1, np.minimum(t/.002, (t[-1]-t)/min(.14,size*.31)))
        x *= fade[:,None]
        buf += x * (amp/np.max(abs(x))) * np.sqrt([1-pan, 1+pan])
    out = np.tanh(out*1.27)
    out *= .86/np.max(abs(out))
    sf.write(dest / ('kn_mh_' + name + '.wav'), out, rate, subtype='PCM_16')
    print(name, 'first ms', round(np.argmax(abs(out).max(axis=1)>.06)*1000/rate), 'rms', round(np.mean(out**2)**.5, 3))

mix('hatch', .71, ('chitin', .22, 1.31, .65, 0, .54, .17), ('wire', .022, 1.55, .69, .033, .42, -.17),
    ('brood', .08, .8, .46, .24, .28, -.33))
mix('sigh', 1.38, ('voice', .367, .94, 1.36, 0, .78, -.1), ('wire', .08, -.55, .78, 0, .21, .36))
mix('open', .74, ('silk', 1.255, 1.44, .53, 0, .82, .32), ('wing', .441, .84, .61, .08, .73, -.28),
    ('wire', .015, .61, .46, .248, .31, 0))
mix('string', .64, ('wire', .013, 1.0, .64, 0, .63, -.1), ('chitin', 1.392, 1.58, .39, 0, .48, .18))
mix('sweep', .42, ('wing', 1.35, .87, .42, 0, .93, -.14), ('brood', 1.308, -.72, .32, .056, .32, .36))
mix('beat', .55, ('hammer', .063, 1.08, .54, 0, 1, 0), ('silk', 1.605, .68, .46, 0, .72, -.21),
    ('wing', 1.053, .8, .41, .023, .47, .32))
mix('flock', .48, ('brood', .261, .84, .45, 0, .49, -.27), ('needle', .266, .93, .45, .015, .82, .32))
mix('stitch', .51, ('shear', .018, 1.08, .47, 0, .91, -.07), ('hammer', .071, 1.37, .43, 0, .67, 0),
    ('needle', .54, .78, .31, .07, .43, .36))
mix('snap', .61, ('chitin', 1.696, .76, .52, 0, .83, .16), ('shear', .018, .74, .6, 0, .69, -.28),
    ('hammer', .076, 1.24, .48, 0, .87, 0))
mix('dive', .65, ('wire', .027, -.67, .65, 0, .46, -.21), ('wing', 1.31, .65, .61, .04, .87, .16),
    ('fall', .454, -.45, .64, .01, .19, -.21), ('needle', .157, .76, .58, .064, .67, .26))
mix('pin', 1.08, ('shear', .018, .53, .95, 0, .94, .09), ('hammer', .068, .86, 1.06, .006, 1, 0),
    ('wing', 1.521, .61, .67, .048, .48, -.19), ('wire', .024, .502, .9, .047, .24, .13))
mix('shed', 1.04, ('dust', .052, 1.34, 1.01, .013, .38, -.34), ('brood', 2.12, 1.13, .77, 0, .37, .47),
    ('wire', .026, 1.51, .94, .053, .28, .14))
mix('wound', .32, ('hammer', .077, 1.39, .31, 0, .96, 0), ('silk', 1.669, .49, .26, 0, .6, .1))
