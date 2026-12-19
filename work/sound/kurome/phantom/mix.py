"""Cut the local Stable Audio 3 Phantom Requiem sessions into short articulated attacks."""
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

source = Path(__file__).resolve().parent.parent
rate = 32000

def sample(name, start, length, speed=1, high=48):
    data, r = sf.read(source / "phantom" / f"{name}.wav", always_2d=True)
    data = data[round(start*r):round((start+length*abs(speed))*r)]
    if speed < 0:
        data = data[::-1]
    data = resample_poly(data, rate, round(r*abs(speed)), axis=0)
    data = sosfilt(butter(2, high, fs=rate, btype="highpass", output="sos"), data, axis=0)
    x = np.arange(len(data))/rate
    data *= np.minimum(1,np.minimum(x/.0016,(x[-1]-x)/min(.18,length*.32)))[:,None]
    return data/max(.0001,abs(data).max())

def cue(name, length, layers, bass=0):
    a = np.zeros((round(rate*length),2))
    for delay, key, start, duration, speed, volume, pan, high in layers:
        s = sample(key,start,duration,speed,high)
        sub = a[round(rate*delay):][:len(s)]
        sub += s[:len(sub)]*volume*np.sqrt([1-pan,1+pan])
    if bass:
        t = np.arange(len(a))[:,None]/rate
        a += .56*np.exp(-t*8.8)*np.sin(2*np.pi*(bass*t+2.57*(1-np.exp(-42*t))))
    a = np.tanh(a*1.47)
    a *= .86/abs(a).max()
    a[-600:] *= np.linspace(1,0,600)[:,None]
    print(name,round(np.sqrt((a*a).mean()),3),round(1000*np.where(abs(a).max(axis=1)>.06)[0][0]/rate))
    sf.write(source.parents[2]/"public"/"sfx"/f"kn_{name}.wav",a,rate)

cue("latch",.338,[(0,"guard",.262,.32,.92,.89,.18,200),(.01,"silk",.19,.29,.86,.34,-.1,235),(.165,"hilt",.955,.165,1.09,.47,0,440)])
# The first edge is a pressure drop. Heel plants on materialisation, steel leads contact.
cue("skip1",.331,[(0,"depart",.018,.19,1,.79,.07,60),(.08,"step",1.118,.19,1.09,.62,0,91),(.15,"whip",.53,.18,1.05,.72,-.17,306)])
cue("skip2",.265,[(0,"whip",.023,.19,1.37,.79,-.2,155),(.05,"step",1.144,.14,1.24,.42,0,134),(.115,"back",.56,.15,1.4,.64,.24,480)])
cue("skip3",.261,[(0,"silk",.25,.245,-1.51,.66,.08,144),(.05,"step",1.136,.205,.92,.64,0,90),(.025,"rush",.406,.23,1.27,.94,-.08,152)])
cue("skip4",.277,[(0,"depart",.042,.204,.82,.78,-.1,79),(.051,"step",1.146,.206,.76,.48,0,116),(.064,"lift",.383,.21,1.58,.85,.25,205)])
cue("evaporate",.108,[(0,"silk",.39,.106,-1.4,.62,.16,380),(0,"depart",.051,.1,1.52,.72,-.17,111)])
cue("skip5",.396,[(0,"step",1.143,.29,.75,.66,0,60),(.026,"guard",1.19,.35,.87,.58,.22,350),(.042,"rush",.317,.35,.98,.88,-.15,65),(.183,"judge",1.214,.192,.94,.52,0,417)])
cue("razor",.234,[(0,"whip",.055,.226,.96,.93,-.14,105),(0,"hilt",.986,.196,1.48,.63,0,560),(.011,"back",.652,.21,1.18,.42,.24,380)],86)
cue("returncut",.223,[(0,"back",.725,.214,.86,.97,.18,136),(.003,"guard",.461,.193,1.06,.64,-.23,530),(.008,"silk",.19,.21,-1.38,.38,0,122)])
cue("split",.285,[(0,"chop",.138,.28,.83,.9,.13,58),(.001,"whip",.66,.213,.74,.68,-.23,223),(.024,"guard",1.231,.246,.84,.47,.25,438)],67)
cue("upstroke",.228,[(0,"lift",.715,.224,1.08,.92,.21,122),(0,"hilt",.252,.178,1.19,.74,-.15,270),(.021,"judge",.065,.189,1.37,.68,0,201)],89)
cue("endstroke",.666,[(0,"chop",.14,.551,.64,.96,0,48),(.002,"back",.738,.32,1.2,.61,-.13,491),(.006,"judge",1.444,.641,.78,1.11,.14,87),(.042,"rush",.586,.58,.68,.48,-.33,68),(.09,"guard",.374,.54,.72,.35,.21,385)],49)
cue("settle",.319,[(0,"silk",.119,.318,.76,.59,.1,153),(.073,"hilt",.227,.236,.85,.8,-.17,197)])
