"""Trim and layer only the local polar.py renders. Stereo PCM for Web Audio."""
from pathlib import Path
import numpy as np
from scipy import signal
import soundfile as sf

here = Path(__file__).resolve().parent
sr = 32000
def mix(name, duration, *layers):
    pair = np.zeros((round(sr*duration),2))
    for stem, start, rate, delay, db, pan in layers:
        wave, hz = sf.read(here/'source'/('polar_'+stem+'.wav'))
        t0 = round(delay*sr)
        cut = wave[round(hz*start):]
        res = signal.resample_poly(cut, sr//10, round(hz*rate/10), axis=0)[:len(pair)-t0]
        res = signal.sosfilt(signal.butter(2, 35, 'highpass',fs=sr,output='sos'),res,axis=0)
        res *= 10**(db/20) / np.max(np.abs(res))
        pair[t0:t0+len(res)] += res * np.array([1-pan,1+pan])
    # Reflections from the far shore, using only the generated layers.
    # Keep the direct signal centred. The first reflection comes from the
    # opposite side and the late taps lose their high frequencies.
    echo = signal.sosfilt(signal.butter(2, 4810, 'lowpass', fs=sr, output='sos'), pair, axis=0)
    for lag, level in [(.052, .15), (.097, .12), (.163, .1), (.239, .079), (.317, .047)]:
        n = round(lag*sr)
        pair[n:] += level*echo[:-n, ::-1]
        echo = signal.sosfilt(signal.butter(1, 3550, 'lowpass', fs=sr, output='sos'), echo, axis=0)
    t = np.arange(len(pair)) / sr
    env = np.minimum(1,t/.002) * np.minimum(1,(duration-t)/min(.45,duration*.31))**2
    pair *= env[:,None]
    y = np.tanh(pair * min(2/abs(pair).max(), .16/(pair**2).mean()**.5))
    quiet = dict(floe=.76, gallery=.82, train=.84, ricochet=.88, edge=.93)
    y *= quiet.get(name,1)*.88/abs(y).max()
    sf.write(here.parents[2]/'public'/'sfx'/('iq_'+name+'.wav'), y, sr)
    print(name,'onset ms',round(np.flatnonzero(abs(y).max(axis=1)>.13)[0]*1000/sr))

# Stem, trim, pitch, delay, relative level in dB, stereo balance.
mix('floe', 1.37, ('crystal',.026,.74,0,-2,0), ('flower',.12,.83,.032,-7,.18),
    ('seed',0,.85,.094,-14,-.27), ('skate',.12,1.36,0,-10,-.09))
mix('gallery', 2.35, ('avalanche',.072,.9,0,-4,0), ('split',0,1.18,0,0,-.12),
    ('skate',0,.48,.07,-4,.12), ('wind',0,.85,.09,-7,.25), ('scatter',.34,.88,.24,-7,.32))
mix('ricochet', .69, ('cloth',.069,1.5,0,-1,-.18), ('skip',.641,1.22,0,0,.28),
    ('seed',.002,1.76,.17,-11,.12), ('sweep',.71,1.9,0,-4,0))
mix('bevel', 1.09, ('pierce',0,1.18,0,-1,-.06), ('split',.999,1.67,0,-2,.25),
    ('carve',1.42,1.54,.018,-5,-.24), ('scatter',.42,1.32,.028,-7,.38))
mix('chaff', 1.53, ('scatter',.38,1,0,0,.14), ('pierce',.018,1.48,.045,-8,-.25),
    ('split',.056,1.39,0,-9,-.17), ('crystal',0,.95,.11,-13,-.11))
mix('edge', .88, ('carve',.913,1.28,0,0,-.16), ('sweep',.64,1.51,0,-2,.15),
    ('skate',.17,1.34,0,-6,.23), ('crystal',.008,.58,.18,-13,-.12))
mix('heel', 1.31, ('split',1.062,.92,0,0,0), ('pierce',.003,.69,0,-2,-.1),
    ('skip',.79,.79,0,-5,.28), ('avalanche',.135,1.39,.012,-2,-.21))
mix('train', .97, ('cloth',.845,.83,0,0,.1), ('sweep',.68,1.08,0,-3,-.12),
    ('carve',1.34,1.11,.061,-6,.31), ('wind',.33,1.8,0,-8,-.43))
mix('moonpull', 3.74, ('summon',.041,.58,0,-9,0), ('wind',.12,.59,0,-6,.11),
    ('avalanche',.013,.48,0,0,0), ('split',.16,.71,.18,-9,-.3))
mix('leviathan', 3.41, ('howl',.027,.82,0,-3,0), ('beast',.04,.91,.03,0,-.06),
    ('avalanche',.11,.79,.27,-5,-.23), ('wind',0,.73,.69,-10,.21))
mix('gale', 1.54, ('torrent',.345,.87,0,-3,.13), ('rush',.23,.83,0,-6,-.2),
    ('avalanche',.122,1.58,0,-1,0), ('carve',1.32,.63,0,-4,.18), ('split',1.07,1.4,0,-3,-.17))
mix('supernova', 3.17, ('nova',0,.9,0,0,0), ('avalanche',.077,.64,.03,-4,.06),
    ('pierce',.003,.75,0,-3,-.04), ('split',1.05,.77,0,-5,-.23), ('scatter',.38,.71,.26,-6,.39))
mix('corolla', 2.38, ('flower',.11,.81,0,0,0), ('seed',0,.73,.26,-9,-.25),
    ('scatter',1.1,.8,.15,-13,.26), ('wind',.29,.88,.045,-9,.08), ('crystal',0,.37,.17,-11,-.13))

# The two landings alternate steel and struck stone. The pitched debris
# arrives late, on the secondary blades of the same stroke.
mix('cleaver',1.04,('anvil',0,.64,0,-4,.06),('driver',.387,1.11,.004,0,-.18),
    ('fissure',.034,1.37,.017,-2,.22),('pierce',.004,.94,.068,-5,-.31),
    ('avalanche',.74,1.19,0,-4,.12))
mix('hammerfall',1.44,('splitrock',1.758,.86,0,0,.06),('anvil',0,.39,0,-6,-.11),
    ('pressure',.218,1.35,0,-1,0),('driver',.393,.69,.044,-3,.25),
    ('fissure',.046,.97,.143,-3,-.28),('scatter',.37,1.46,.29,-7,.31))
mix('whistle',.58,('passby',.679,.88,0,-6,.31),('sweep',.74,1.68,0,-2,-.19),
    ('cloth',.04,1.76,0,-4,.13),('skip',.64,1.57,.084,-7,-.23))
mix('whiteout',1.14,('pressure',.21,1.34,0,0,-.08),('jetcore',.506,1.44,0,1,0),
    ('beast',.147,.68,0,-4,.22),('rip',.7,.85,0,-6,-.18),('pierce',.008,.49,0,-3,0))
mix('permafrost',1.91,('pressure',.25,.69,0,0,0),('driver',.39,.73,0,-4,.05),
    ('splitrock',1.936,.64,0,0,.26),('fissure',.172,1.27,0,-2,-.25),
    ('split',1.042,.92,.02,-4,-.24),('scatter',.26,.64,.22,-9,.12),('nova',.016,.87,.019,-4,-.15))

# Knuckle against plate, then the wave travelling through the mirror.
mix('wallop', 1.12, ('fist',.039,.83,0,0,0), ('driver',.397,.6,.005,-2,0),
    ('crack',.004,.89,.009,-3,.04), ('pressure',.23,.91,.014,-4,.03),
    ('pierce',.003,.76,.065,-7,-.22), ('scatter',.38,1.19,.12,-10,.28))
mix('sickle',1.07,('shear',.145,1.25,0,0,0),('skip',.691,1.63,.033,-9,.1))
mix('stumble',.82,('slam',.082,.84,0,0,0),('carve',1.31,.69,.013,-13,.06),
    ('fist',.037,.65,0,-6,-.1),('cloth',.85,1.5,.032,-15,.14))
mix('spatter',1.73,('spurt',0,.83,0,-2,.11),('spurt',.058,1.31,.038,-4,-.22),
    ('spurt',0,1.09,.297,-6,.17),('spurt',.12,.73,.654,-9,-.09))
