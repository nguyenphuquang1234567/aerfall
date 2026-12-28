"""Trim to the recorded attack transients. Preserve some space for footfalls."""
from pathlib import Path
from scipy.signal import resample_poly, butter, sosfilt
import soundfile as sf
import numpy as np
here = Path(__file__).resolve().parent
dest = here.parents[3]/'public/sfx'
sr = 32000

def cue(key, duration, peak, *layers):
    y = np.zeros((round(duration*sr),2))
    for name, cut, delay, speed, gain, pan in layers:
        take, rate = sf.read(here/'source'/(name+'.wav'))
        x = take[round(cut*rate):]
        if speed < 0:
            x = x[::-1]
        x = sosfilt(butter(2,38,fs=rate,btype='highpass',output='sos'), x, axis=0)
        start = round(sr*delay)
        x = resample_poly(x, sr, round(rate*abs(speed)),axis=0)[:len(y)-start]
        x *= gain/np.max(abs(x))
        x[:48] *= np.linspace(0,1,48)[:,None]
        n = min(len(x)//5, 4400)
        x[-n:] *= np.linspace(1,0,n)[:,None]
        y[start:start+len(x)] += x*np.sqrt([1-pan,1+pan])
    release = round(min(.65,duration*.28)*sr)
    y[-release:] *= np.cos(np.linspace(0,np.pi/2,release))[:,None]**2
    y = np.tanh(1.24*y)
    sf.write(dest/('v_orb_'+key+'.wav'), peak*y/np.max(abs(y)),sr)

# clip, trim, delay, rate, gain, pan
cue('silk',1,.41,('silk',.54,0,1.07,.69,.13),('dust',.41,.03,1.15,.37,-.26))
cue('snap',.81,.82,('snap',.004,0,1,.94,0),('pawl',.179,0,1.49,.28,0),('dust',1.0,.06,1,.29,.3))
cue('fault',2.85,.72,('fault',.53,0,.99,.74,-.19),('stone',.05,.13,1.09,.64,.19),('dust',.04,.08,.93,.51,.37))
cue('rush',1.36,.55,('arc',.026,0,.9,.68,-.35),('silk',.7,.05,1.13,.49,.42))
cue('rip',.86,.64,('rift',.66,0,1.23,.87,.19),('clash',.005,0,1.42,.43,-.26),('fault',.93,.025,1.52,.42,0))
cue('wind',2.17,.55,('train',.035,0,1.07,.76,-.25),('train',.53,.092,1.25,.34,.54),('pawl',.18,.65,.81,.86,0))
cue('tide',3.19,.51,('tide',.14,0,1.02,.71,0),('arc',0,.63,.71,.55,-.34),('dust',.98,.055,.71,.31,.4))
cue('pull',.974,.65,('vacuum',.92,0,1.06,.83,.09),('arc',.22,0,-1.85,.52,-.22),('dust',.96,0,.89,.24,.41))
cue('crush',2.24,.83,('snap',0,0,.78,.8,0),('nova',.41,0,.84,.92,0),('fault',.78,.047,1.16,.57,-.24),('dust',.88,.15,1.1,.32,.43))
cue('pawl',.27,.62,('pawl',.176,0,1.24,.9,.18),('train',.28,.006,1.51,.37,-.41))
cue('tick',.95,.65,('clash',.009,0,.94,.75,-.18),('arc',.13,0,.83,.61,.32),('nova',.42,0,1.43,.58,0))
cue('turn',1.15,.78,('clash',.012,0,.78,.89,-.2),('rift',.72,.045,.81,.52,.33),('train',.37,.1,-1.92,.55,0))
cue('break',2.51,.89,('nova',.42,0,.75,.91,0),('clash',.017,0,.69,.86,0),('rift',.75,.019,.74,.65,-.37),('dust',.96,.31,.85,.37,.5))
cue('land',1.26,.54,('step',.067,0,1,.92,0),('silk',.71,0,1.15,.57,-.28),('dust',.82,.08,1.16,.41,.32))
