"""Cut the SA3 takes around their attacks. All layers come from tempest.py."""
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
mix('fingers',1.61,[('fingers',.45,1.56,1.11,0,1,0),('splinter',.05,.87,.79,.32,.39,-.44),('hail',.29,.59,.88,.57,.46,.47)])
mix('inward',.76,[('inward',.143,1.22,1.,0,1,0),('squall',.96,1.27,1.83,.025,.25,-.29)])
mix('clasp',1.68,[('clasp',.013,1.67,1.,0,1,0),('splinter',0,1.21,.87,0,.95,.11),('impale',.017,1.2,.77,.015,.58,-.18),('hail',.27,.73,.84,.091,.31,.41)])
mix('splinter',1.21,[('splinter',0,1.16,1.,0,1,-.3),('hail',.24,.87,.82,.09,.48,.51),('splinter',.062,.83,1.14,.24,.39,.32)])
mix('snowseal',1.75,[('snowseal',1.16,1.67,1.02,0,1,0),('splinter',.11,.88,1.15,.51,.25,.22),('squall',.53,2.04,1.39,.03,.42,-.1)])
mix('salvo',.74,[('salvo',.016,.67,.95,0,.52,.47),('inward',.132,.91,1.36,0,1,-.13),('salvo',.031,.62,1.31,.13,.47,-.52)])
mix('hail',.88,[('hail',0,.97,1.05,0,1,-.31),('impale',.039,.7,1.4,.036,.59,.14),('splinter',0,.59,1.19,.12,.49,.47)])
mix('impale',1.28,[('impale',.014,1.32,1.,0,1,0),('hail',0,.73,1.11,.014,.53,-.24),('splinter',.054,.88,.97,.07,.4,.47)])
mix('squall',3.02,[('squall',.14,3.1,1,0,1,0),('snowseal',.63,1.29,.93,.13,.29,.45)])
