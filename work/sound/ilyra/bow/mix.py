"""Offline edits of Stable Audio 3 stereo takes. Run from the project root."""
from pathlib import Path
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfilt
from fractions import Fraction
import numpy as np

here = Path(__file__).resolve().parent
hz = 32000
def layer(track, source, at, gain, length, start=0., speed=1., attack=.005, release=.15,
          cutoff=12500, reverse=False, pan=0):
    fs, x = wavfile.read(here / (source+'.wav'))
    x = x[int(start*fs):].astype(float)
    ratio = Fraction(hz / (speed*fs)).limit_denominator(500)
    x = resample_poly(x, ratio.numerator, ratio.denominator, axis=0)
    x = sosfilt(butter(2,[32,cutoff],btype='bandpass',output='sos',fs=hz),x,axis=0)
    n = round(at*hz)
    x = x[:min(len(track)-n, round(length*hz))]
    if reverse:
        x = x[::-1]
    x *= gain / max(abs(x).max(),1e-6)
    t = np.arange(len(x))/hz
    x *= (np.clip(t/attack,0,1)*np.clip((t[-1]-t)/release,0,1)**1.4)[:,None]
    track[n:n+len(x)] += x * [min(1,1-pan),min(1,1+pan)]

def cue(name, duration, layers, peak=.91):
    track = np.zeros((round(hz*duration),2))
    for args in layers:
        layer(track, *args)
    track *= peak / max(abs(track).max(),1e-6)
    print(name, len(track)/hz, 's, rms', round(np.sqrt(np.mean(track**2)),3))
    wavfile.write('public/sfx/il_'+name+'.wav', hz, (track*32767).astype(np.int16))

# The second swell inhales, then cuts out 110 ms before the collective attack.
cue("section",7.39,[
    ("pressure",.07,.29,2.54,.09,.84,.25,.88,1000),
    ("page",.47,.19,1.65,.02,.88,.05,.59,6000),
    ("players",.83,.49,5.48,0,1.,.46,1.29),
    ("pressure",1.02,.48,2.65,.44,1.,.09,1.,3600),
    ("players",3.83,.43,3.56,.42,1.,1.12,.12,9800,True),
    ("breath",5.42,.87,1.97,.04,.83,.65,.07,8400),
    ("page",6.43,.29,.94,0,.76,.19,.1,5900,True),
])
cue("tap",.59,[("baton",0,1,.59,0,1,.001,.19)])
cue("snap",.46,[("pin",0,1,.46,.822,.91,.002,.11),("page",0,.26,.39,.74,1.15)])
cue("draw",.64,[("drag",0,1,.64,.807,1.04,.015,.25,10200)])
for k, start, speed, pan in [('left',.031,1.,-.33),('right',1.296,1.122,.33)]:
    cue(k,1.28,[("rosin",0,1,1.26,start,speed,.003,.25),
                ("keel",0,.42,.67,.073,1.38,.003,.41,3800),
                ("rain",.08,.27,1.1,.12,1.3,.05,.6,7300,False,pan)])
cue("tutti",3.16,[
    ("tutti",0,1,3.16,.023,1.015,.002,.62),
    ("pin",0,.56,.29,.832,.76,.001,.13),
    ("keel",.018,.89,2.31,.058,.88,.003,.72,6900),
    ("rain",.137,.41,2.65,0,.84,.13,.73,9600,False,-.36),
    ("page",.43,.16,2.35,.37,.69,.12,.89,6900,False,.51),
],.98)
cue("solo",2.95,[("farewell",0,.68,2.95,0,1,.17,1.26,6800),
                 ("rain",.19,.29,2.13,.77,1.3,.22,.59,7200)],.72)
