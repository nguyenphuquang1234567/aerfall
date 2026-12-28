"""Cut the SA3 transients to the release and hit clocks in veil/duel.js."""
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt

here = Path(__file__).resolve().parent
out = here.parents[3] / 'public/sfx'
rate = 32000

def cue(key, duration, peak, *layers):
    data = np.zeros((round(duration*rate), 2))
    for name, cut, delay, speed, gain, pan in layers:
        take, sr = sf.read(here/'source'/(name+'.wav'))
        x = take[round(cut*sr):]
        x = sosfilt(butter(2, 36, fs=sr, btype='highpass', output='sos'), x, axis=0)
        start = round(rate*delay)
        x = resample_poly(x, rate, round(sr*speed), axis=0)[:len(data)-start]
        x *= gain / np.max(abs(x))
        x[:44] *= np.linspace(0, 1, 44)[:,None]
        n = min(len(x)//6, 3900)
        x[-n:] *= np.linspace(1,0,n)[:,None]
        data[start:start+len(x)] += x*np.sqrt([1-pan, 1+pan])
    data = np.tanh(data*1.12)
    sf.write(out/('v_wf_'+key+'.wav'), data*peak/np.max(abs(data)), rate)

# source, offset, delay, rate, weight, pan
cue('silk', .74, .37, ('silk',.21,0,.85,.78,-.22),('silk',.30,.14,1.12,.43,.31))
cue('wisps', 1.02, .40, ('wisp',.47,.02,1.08,.54,-.26),('burn',0,0,1.23,.29,-.31),('burn',.05,.2,1.58,.3,.46))
cue('seal', .81, .38, ('seal',.03,0,1.11,.79,.22),('wisp',.56,.06,1.35,.24,-.31))
cue('draw', .35, .49, ('siphon',1.22,0,1.13,.81,0),('silk',.27,.025,1,.53,.28))
cue('cast', 1.01, .72, ('launch',.057,0,1.11,.89,0),('clinker',.01,.002,1.82,.34,-.06),('shower',.48,.025,.94,.72,.32))
cue('fly', .66, .51, ('pass',.94,0,1.26,.68,.52),('shower',.55,.028,1.5,.75,-.44),('burn',.09,.05,1.52,.33,0))
cue('pass', .53, .50, ('pass',.9,0,1,.91,-.25),('shower',.4,.093,.82,.35,.54))
cue('burst', .85, .73, ('burst',0,0,1.29,.84,0),('clinker',.012,.01,1.17,.56,.38),('burn',.04,.09,.81,.37,-.3))
cue('crush', 1.23, .84, ('burst',.003,0,.92,.82,.03),('brimstone',.451,0,1.07,.58,-.26),('clinker',.015,.035,.78,.62,.29))
cue('ash', 1.14, .34, ('burn',0,0,.83,.76,.23),('clinker',.21,.14,1.3,.34,-.47),('silk',.34,.35,.91,.28,-.2))
