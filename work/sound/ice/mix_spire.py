"""Cut and layer local Stable Audio 3 renders from spire.py and tempest.py."""
from pathlib import Path
import numpy as np
from scipy import signal
import soundfile as sf

here = Path(__file__).resolve().parent
rate = 32000
def mix(name, duration, layers):
    stereo = np.zeros((round(rate*duration), 2))
    for key, start, length, speed, offset, gain, pan in layers:
        x, sr = sf.read(here/'source'/(key+'.wav'))
        x = x[round(sr*start):round(sr*(start+length))]
        x = signal.resample_poly(x, rate//10, round(sr*speed/10), axis=0)
        n = round(offset*rate)
        x = x[:len(stereo)-n]
        x = signal.sosfilt(signal.butter(2, 38, 'highpass', fs=rate, output='sos'), x, axis=0)
        t = np.arange(len(x)) / rate
        env = np.minimum(1, t/.002) * np.minimum(1, (len(x)/rate-t)/min(.23,length*.21))**2
        x *= env[:, None] * gain / np.abs(x).max()
        stereo[n:n+len(x)] += x * np.array([1-pan, 1+pan])
    y = np.tanh(stereo * min(2.12/abs(stereo).max(), .162/np.mean(stereo**2)**.5))
    y *= .855/abs(y).max()
    sf.write(here.parents[2]/'public'/'sfx'/('iq_'+name+'.wav'), y, rate)
    print(name, 'attack ms',round(np.flatnonzero(abs(y).max(axis=1)>.13)[0]*1000/rate))

# Source, in, duration, speed, timeline, gain, pan.
mix('ascend',1.11,[('spire_ascend',.32,1.16,1.2,0,1,-.15),('salvo',.08,.52,.88,.21,.31,.46)])
mix('icevault',2.96,[('spire_vault',.145,2.88,.84,0,1,0),('squall',.76,2.04,.95,.22,.39,.25),('spire_chime',.011,1.3,.62,.81,.23,-.33)])
mix('toll',1.36,[('spire_chime',0,1.4,.89,0,1,-.12),('splinter',.11,1.22,1.23,.039,.29,.31)])
mix('casement',1.29,[('spire_casement',.003,1.29,1.,0,1,-.13),('spire_casement',.006,1.21,.84,.031,.65,.44),('hail',.25,.81,1.3,.122,.38,-.48)])
mix('judgment',3.34,[('spire_judgment',.018,3.1,.89,0,1,0),('impale',.014,.93,.75,0,.9,.07),('spire_chime',0,1.39,.45,.07,.35,-.3),('spire_sunder',.02,1.92,1.25,.17,.47,.36)])
mix('sunder',1.93,[('spire_sunder',.004,2.21,1.,0,1,0),('splinter',.04,1.3,1.21,.037,.36,.51),('spire_casement',.012,.99,.81,.044,.36,-.51)])
