"""Stable Audio 3 stem edits. Input offset, beat offset, speed, level, pan."""
from pathlib import Path
from scipy.signal import resample_poly, butter, sosfilt
from scipy.io import wavfile
import numpy as np
base=Path(__file__).parent
rate=32000
def mix(key,duration,peak,*clips):
    bus=np.zeros((round(duration*rate),2))
    for name,start,delay,speed,gain,pan in clips:
        sr,x=wavfile.read(base/(name+'.wav'))
        a=x[round(sr*start):].astype(float)
        if speed<0:a=a[::-1]
        a=sosfilt(butter(2,30,'highpass',fs=sr,output='sos'),a,axis=0)
        a=resample_poly(a,rate,round(sr*abs(speed)),axis=0)
        i=round(rate*delay)
        a=a[:len(bus)-i]
        a*=gain/np.max(abs(a))
        a[:48]*=np.linspace(0,1,48)[:,None]
        bus[i:i+len(a)] += a*np.sqrt([1-pan,1+pan])
    t=np.arange(len(bus))/rate
    if key=='fable':
        # Preserve the celesta answers, leave a breath before the covers meet.
        bus*=np.interp(t,[0,1,2.6,5,8,11,13.5,15.4,16.8,17.22,17.48,17.56,18.2,20.35],[0,.24,.74,.63,.74,.66,.92,.77,1,.25,0,1,.88,0])[:,None]
    else:
        n=round(rate*min(.46,.24*duration))
        bus[-n:]*=np.cos(np.linspace(0,np.pi/2,n))[:,None]**2
    a=np.tanh(bus*1.12)
    wavfile.write('public/sfx/n_'+key+'.wav',rate,np.int16(a*peak*32767/np.max(abs(a))))
# The generated choir is in B-flat. Bring it up to C over the A minor
# in the strings, then answer it with G-C-D-E-C from the music box.
tone=2**(2/12)
mix('fable',20.4,.92,('waltz',0,.52,1,.94,0),
    ('chord',0,17.58,tone,.51,0),('outro',0,18.04,1/tone,.26,-.08))
mix('inscribe',2.24,.71,('nib',.13,0,.93,.77,.19),('leaf',.42,.35,.88,.44,.12),('star',.004,.72,1.32,.25,-.22))
mix('flight',1.75,.79,('wing',.03,0,.89,.75,-.2),('flight',.52,.08,1.13,.29,.19),('leaf',.4,.001,.79,.47,.12))
mix('feather',1.55,.85,('stroke',.032,0,.91,.7,.1),('wing',.109,0,.68,.7,-.12),('star',.55,.02,1.53,.26,.1))
mix('constellation',1.45,.77,('star',0,0,1.2,.62,-.25),('bloom',.18,.16,1.22,.4,.27))
mix('stardrop',1.7,.83,('bloom',.53,.01,1.09,.62,.22),('close',.785,0,.54,.66,0),('sun',.1,.003,1.78,.41,0),('star',.27,.05,.92,.28,-.24))
mix('wingspan',2.26,.9,('wing',.07,0,.54,.74,.22),('stroke',.02,0,.62,.47,-.26),('sun',.09,.007,1.41,.66,0),('star',.02,0,.84,.27,0))
mix('drawin',1.74,.79,('fall',.24,0,1.19,.56,.12),('flight',.55,.6,1.09,.28,-.17),('leaf',.12,.58,1.3,.45,.26))
mix('sunrise',3.64,.97,('close',.772,0,.85,1,0),('sun',.094,.018,.94,.95,0),('bloom',.2,.02,.71,.36,.34),('leaf',.413,.05,.57,.52,-.14),('star',.4,.16,.77,.23,-.27))
mix('leafturn',1.73,.73,('leaf',.36,0,.99,.62,.09),('wing',.01,.09,1.07,.34,-.21))
