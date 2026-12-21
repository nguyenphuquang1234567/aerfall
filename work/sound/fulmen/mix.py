"""Edit the 20 SA3 sources at measured onsets. Times in seconds, relative gains."""
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfilt
from pathlib import Path

src = Path(__file__).resolve().parent
dest = src.parents[2] / 'public/sfx'
hz = 32000
# Each layer is source, trim, relative mix level, pitch ratio, offset.
cues = {
 'sweep':(.39,.109,[('swing',.135,1,1,0),('gust',.437,.38,1.51,0)]),
 'iron':(.56,.26,[('thump',.223,1,1,0),('clang',.075,.43,.82,.004),('fork',.014,.21,1.51,.021),('breach',0,.54,1.28,0)]),
 'cast':(.65,.23,[('rotor',.37,1,1,0),('spring',.02,.52,.76,.012)]),
 'snap':(.39,.13,[('fork',.01,.87,1.17,0),('thump',.225,.68,1.48,.005)]),
 'catch':(.37,.15,[('clamp',.487,1,1,0),('thump',.222,.8,1.19,.012),('clang',.077,.26,1.56,.014)]),
 'glint':(1.16,.45,[('sing',0,1,.93,0),('bell',0,.23,1.16,.021)]),
 'pull':(.435,.072,[('return',.724,1,1,0),('rotor',.391,.35,1.27,.01)]),
 'launch':(.8,.24,[('drag',.68,1,1.77,0),('spring',.016,.8,.69,.04),('swing',.14,.53,1.1,.12)]),
 'whip':(.51,.2,[('spring',.01,1,1.23,0),('rip',0,.45,1.82,0)]),
 'wings':(1.43,.35,[('feather',.3,.92,1.29,0),('drag',.66,.46,1,.09)]),
 'bell':(3.21,.7,[('bell',0,1,.57,0),('bell',0,.65,.284,.009),('thump',.231,.63,.79,0)]),
 'stone':(2.19,.57,[('vault',.065,1,.88,0)]),
 'organ':(3.55,.63,[('choir',.046,1,1.24,0)]),
 'void':(1.163,.042,[('vacuum',1.39,1,1.26,0),('return',.17,.65,.79,0)]),
 'shards':(2.3,.68,[('shatter',0,1,1.08,0),('rip',.014,.69,.75,0)]),
 'bolt':(2.87,.69,[('bolt',.126,1,1,0),('breach',0,.51,.79,.018),('rip',0,.35,1.21,0)]),
 'fall':(3.4,.97,[('breach',0,1,.93,0),('bolt',.126,.81,.89,.012),('clang',.075,.26,.43,0),('thump',.224,.71,.69,.02)]),
}
for key,(length,tail,layers) in cues.items():
    x=np.zeros((round(hz*length),2))
    for name,trim,level,pitch,offset in layers:
        r,a=wavfile.read(src/(name+'.wav'))
        y=resample_poly(a[round(trim*r):].astype(float),hz,round(r*pitch/100)*100,axis=0)
        segment=x[round(offset*hz):][:len(y)]
        y=y[:len(segment)]
        segment+=y*(level/np.max(np.abs(y)))
    x=sosfilt(butter(2,31,fs=hz,btype='highpass',output='sos'),x,axis=0)
    x[:65]*=np.linspace(0,1,65)[:,None]
    n=round(tail*hz)
    x[-n:]*=np.cos(np.linspace(0,np.pi/2,n))[:,None]**2
    x=np.tanh(x*min(1.49/np.abs(x).max(),.171/np.mean(x*x)**.5))
    assert np.isfinite(x).all()
    wavfile.write(dest/('fu_'+key+'.wav'),hz,np.int16(x*28250))
